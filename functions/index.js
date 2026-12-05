"use strict";

const { logger } = require("firebase-functions/logger");
const { HttpsError, onCall } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const {
  FieldValue,
  getFirestore,
} = require("firebase-admin/firestore");
const {
  requiredText,
  validEmail,
  validateAccessRequest,
  validateContactRequest,
} = require("./request-validation");
const {
  OWNER_EMAIL,
  OWNER_UID,
  isVerifiedOwner,
  isVerifiedOwnerEmail,
} = require("./auth-authorization");
const { createCreativeServiceFunctions } = require("./creative-services");

const requestCounts = new Map();
const RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 20;
const MAX_SUBMISSIONS_PER_WINDOW = 5;

initializeApp();
const firestore = getFirestore();
const auth = getAuth();
Object.assign(
  exports,
  createCreativeServiceFunctions({
    onCall,
    HttpsError,
    firestore,
  }),
);

function isRateLimited(key, maxRequests = MAX_REQUESTS_PER_WINDOW) {
  const now = Date.now();
  const record = requestCounts.get(key);

  if (!record || now >= record.resetAt) {
    if (!record && requestCounts.size >= 5_000) {
      for (const [entryKey, entry] of requestCounts) {
        if (now >= entry.resetAt) requestCounts.delete(entryKey);
      }
      if (requestCounts.size >= 5_000) return true;
    }

    requestCounts.set(key, {
      count: 1,
      resetAt: now + RATE_LIMIT_WINDOW_MS,
    });
    return false;
  }

  record.count += 1;
  return record.count > maxRequests;
}

function submissionRateLimited(request, kind) {
  const ipAddress = request.rawRequest.ip || "unknown";
  return isRateLimited(`${kind}:${ipAddress}`, MAX_SUBMISSIONS_PER_WINDOW);
}

exports.submitContactRequest = onCall(
  {
    region: "us-central1",
    maxInstances: 5,
    enforceAppCheck: true,
  },
  async (request) => {
    if (submissionRateLimited(request, "contact")) {
      throw new HttpsError("resource-exhausted", "Too many submissions. Try again later.");
    }

    const data = validateContactRequest(request.data);
    if (!data) {
      throw new HttpsError("invalid-argument", "Please check the message fields.");
    }

    const document = await firestore.collection("contactRequests").add({
      ...data,
      status: "new",
      createdAt: FieldValue.serverTimestamp(),
    });

    logger.info("A contact request was received.", { requestId: document.id });
    return { requestId: document.id };
  },
);

exports.submitAccessRequest = onCall(
  {
    region: "us-central1",
    maxInstances: 5,
    enforceAppCheck: true,
  },
  async (request) => {
    if (submissionRateLimited(request, "access")) {
      throw new HttpsError("resource-exhausted", "Too many submissions. Try again later.");
    }

    const data = validateAccessRequest(request.data);
    if (!data) {
      throw new HttpsError("invalid-argument", "Please check the request fields.");
    }

    const document = await firestore.collection("accessRequests").add({
      ...data,
      status: "pending",
      createdAt: FieldValue.serverTimestamp(),
    });

    logger.info("A staff access request was received.", {
      requestId: document.id,
    });
    return { requestId: document.id };
  },
);

exports.bootstrapOwner = onCall(
  {
    region: "us-central1",
    maxInstances: 2,
    enforceAppCheck: true,
  },
  async (request) => {
    if (!isVerifiedOwnerEmail(request.auth)) {
      throw new HttpsError(
        "permission-denied",
        "Only the verified portfolio owner can initialize owner access.",
      );
    }

    const user = await auth.getUser(request.auth.uid);
    if (
      user.emailVerified !== true ||
      user.uid !== OWNER_UID ||
      typeof user.email !== "string" ||
      user.email.toLowerCase() !== OWNER_EMAIL
    ) {
      throw new HttpsError(
        "permission-denied",
        "The Firebase account must be verified as the portfolio owner.",
      );
    }

    if (user.customClaims?.owner !== true) {
      await auth.setCustomUserClaims(user.uid, {
        ...(user.customClaims || {}),
        owner: true,
      });
    }

    logger.info("Verified owner access was initialized.", { uid: user.uid });
    return { owner: true };
  },
);

exports.setStaffAccess = onCall(
  {
    region: "us-central1",
    maxInstances: 2,
    enforceAppCheck: true,
  },
  async (request) => {
    if (!isVerifiedOwner(request.auth)) {
      throw new HttpsError("permission-denied", "Only the verified owner can manage staff access.");
    }

    const email = requiredText(request.data?.email, 254)?.toLowerCase();
    const enabled = request.data?.enabled;
    if (!email || !validEmail(email) || typeof enabled !== "boolean") {
      throw new HttpsError("invalid-argument", "Provide a valid email and access state.");
    }
    if (email === OWNER_EMAIL) {
      throw new HttpsError("invalid-argument", "The owner account cannot be changed here.");
    }

    let user;
    try {
      user = await auth.getUserByEmail(email);
    } catch (error) {
      if (error.code === "auth/user-not-found") {
        throw new HttpsError(
          "failed-precondition",
          "The Firebase account must exist before staff access can be granted.",
        );
      }
      throw error;
    }

    if (user.uid === OWNER_UID) {
      throw new HttpsError("invalid-argument", "The owner account cannot be changed here.");
    }
    if (enabled && !user.emailVerified) {
      throw new HttpsError(
        "failed-precondition",
        "The Firebase account must verify its email before receiving staff access.",
      );
    }

    const claims = { ...(user.customClaims || {}) };
    if (enabled) {
      claims.staff = true;
    } else {
      delete claims.staff;
    }
    await auth.setCustomUserClaims(user.uid, claims);
    logger.info("Staff access was updated.", { uid: user.uid, enabled });
    return { enabled };
  },
);

