
"use strict";

const crypto = require("node:crypto");
const {
  FieldValue,
  Timestamp,
} = require("firebase-admin/firestore");

/* =========================================
   CENTRALIZED ACCOUNT AUTHORIZATION
========================================= */

const {
  OWNER_EMAIL,
  PARTNER_EMAIL,
  isVerifiedOwnerEmail,
  isVerifiedPartnerEmail,
} = require("./auth-authorization");

/* =========================================
   CREATIVE STUDIO SERVICE CATEGORIES
========================================= */

const SERVICE_CATEGORIES = new Set([
  "photography",
  "animation",
  "illustration",
  "design",
  "video",
]);

const {
  AVAILABILITY,
  COMMISSION_STATUSES,
  BOOKING_STATUSES,
  asPlainText,
  validateCommissionRequest,
  validatePhotographyBooking,
} = require("./request-validation");

/* =========================================
   OWNER AND PARTNER AUTHORIZATION
========================================= */

function isAuthorizedTeam(authContext) {
  return (
    isVerifiedOwnerEmail(authContext) ||
    isVerifiedPartnerEmail(authContext)
  );
}

function isOwner(authContext) {
  return isVerifiedOwnerEmail(authContext);
}

/* =========================================
   CREATIVE SERVICE CLOUD FUNCTIONS
========================================= */

function createCreativeServiceFunctions({
  onCall,
  HttpsError,
  firestore,
  maxInstances = 5,
}) {
  const rateLimits =
    firestore.collection("creativeRateLimits");

  /* =========================================
     FIRESTORE RATE LIMITING
  ========================================= */

  async function enforceRateLimit(
    request,
    action,
    limit
  ) {
    const ip = request.rawRequest?.ip;

    if (typeof ip !== "string" || !ip) {
      throw new HttpsError(
        "resource-exhausted",
        "Please wait before trying again."
      );
    }

    const key = crypto
      .createHash("sha256")
      .update(`${action}:${ip}`)
      .digest("hex");

    const ref = rateLimits.doc(key);
    const now = Date.now();
    const windowMs = 60_000;

    await firestore.runTransaction(
      async (transaction) => {
        const snapshot = await transaction.get(ref);

        const record = snapshot.exists
          ? snapshot.data()
          : null;

        const sameWindow =
          record &&
          Number.isFinite(record.windowStartedAt) &&
          now - record.windowStartedAt < windowMs;

        const count = sameWindow
          ? record.count + 1
          : 1;

        if (count > limit) {
          throw new HttpsError(
            "resource-exhausted",
            "Too many requests. Wait a minute and try again."
          );
        }

        transaction.set(ref, {
          count,

          windowStartedAt: sameWindow
            ? record.windowStartedAt
            : now,

          expiresAt: Timestamp.fromMillis(
            now + windowMs * 2
          ),
        });
      }
    );
  }

  /* =========================================
     CLOUD FUNCTIONS CONFIGURATION
  ========================================= */

  const callableOptions = {
    region: "us-central1",
    maxInstances,
    enforceAppCheck: true,
  };

  /* =========================================
     SERVICE AVAILABILITY CHECK
  ========================================= */

  async function requireAvailableService(
    serviceId,
    expectedCategory
  ) {
    const snapshot = await firestore
      .collection("services")
      .doc(serviceId)
      .get();

    const service = snapshot.exists
      ? snapshot.data()
      : null;

    if (
      !service ||
      service.published !== true ||
      ![
        "Commissions Open",
        "Limited Slots",
      ].includes(service.availability) ||
      (
        expectedCategory &&
        service.category !== expectedCategory
      )
    ) {
      throw new HttpsError(
        "failed-precondition",
        "This service is not currently accepting requests."
      );
    }
  }

  /* =========================================
     SUBMIT ART AND ANIMATION COMMISSIONS
  ========================================= */

  const submitCommissionRequest = onCall(
    callableOptions,
    async (request) => {
      await enforceRateLimit(
        request,
        "commission",
        5
      );

      const data =
        validateCommissionRequest(request.data);

      if (!data) {
        throw new HttpsError(
          "invalid-argument",
          "Please check the commission request fields."
        );
      }

      await requireAvailableService(data.serviceId);

      const trackingToken = crypto
        .randomBytes(32)
        .toString("base64url");

      const trackingTokenHash = crypto
        .createHash("sha256")
        .update(trackingToken)
        .digest("hex");

      const ref = firestore
        .collection("commissionRequests")
        .doc();

      await ref.create({
        ...data,

        status: "Request Submitted",

        publicUpdate:
          "Your request has been received and is awaiting review.",

        trackingTokenHash,

        trackingTokenExpiresAt:
          Timestamp.fromMillis(
            Date.now() +
            90 * 24 * 60 * 60 * 1_000
          ),

        submittedAt:
          FieldValue.serverTimestamp(),

        updatedAt:
          FieldValue.serverTimestamp(),
      });

      return {
        requestId: ref.id,
        trackingToken,
      };
    }
  );

  /* =========================================
     PHOTOGRAPHY BOOKING REQUESTS
  ========================================= */

  const submitPhotographyBooking = onCall(
    callableOptions,
    async (request) => {
      await enforceRateLimit(
        request,
        "booking",
        5
      );

      const data =
        validatePhotographyBooking(request.data);

      if (!data) {
        throw new HttpsError(
          "invalid-argument",
          "Please check the booking request fields."
        );
      }

      await requireAvailableService(
        data.serviceId,
        "photography"
      );

      const ref = firestore
        .collection("photographyBookings")
        .doc();

      await ref.create({
        ...data,

        status: "Request Submitted",

        submittedAt:
          FieldValue.serverTimestamp(),

        updatedAt:
          FieldValue.serverTimestamp(),
      });

      return {
        requestId: ref.id,
      };
    }
  );

  /* =========================================
     CUSTOMER COMMISSION TRACKING
  ========================================= */

  const getCommissionStatus = onCall(
    callableOptions,
    async (request) => {
      await enforceRateLimit(
        request,
        "tracking",
        20
      );

      const token = asPlainText(
        request.data?.trackingToken,
        128
      );

      if (!token) {
        throw new HttpsError(
          "invalid-argument",
          "A valid tracking link is required."
        );
      }

      const tokenHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");

      const matches = await firestore
        .collection("commissionRequests")
        .where(
          "trackingTokenHash",
          "==",
          tokenHash
        )
        .limit(1)
        .get();

      const doc = matches.docs[0];

      if (
        !doc ||
        !(
          doc.get("trackingTokenExpiresAt")
          instanceof Timestamp
        ) ||
        doc
          .get("trackingTokenExpiresAt")
          .toMillis() <= Date.now()
      ) {
        throw new HttpsError(
          "not-found",
          "This tracking link is invalid or expired."
        );
      }

      return {
        status: doc.get("status"),

        publicUpdate:
          doc.get("publicUpdate") || "",

        updatedAt:
          doc
            .get("updatedAt")
            ?.toDate?.()
            .toISOString() || null,
      };
    }
  );

  /* =========================================
     OWNER AND PARTNER REQUEST MANAGEMENT
  ========================================= */

  const updateCreativeRequest = onCall(
    callableOptions,
    async (request) => {
      if (!isAuthorizedTeam(request.auth)) {
        throw new HttpsError(
          "permission-denied",
          "Only authorized team accounts can manage requests."
        );
      }

      const type = request.data?.type;

      const id = asPlainText(
        request.data?.id,
        128
      );

      const status = asPlainText(
        request.data?.status,
        64
      );

      const quotePhp =
        request.data?.quotePhp;

      const assignedToInput =
        request.data?.assignedTo;

      const assignedTo =
        assignedToInput === ""
          ? null
          : assignedToInput;

      const publicUpdate = asPlainText(
        request.data?.publicUpdate,
        500,
        true
      );

      const internalNote = asPlainText(
        request.data?.internalNote,
        2_000,
        true
      );

      const isBooking = type === "booking";

      if (
        (type !== "commission" && !isBooking) ||

        !id ||

        !/^[A-Za-z0-9_-]{10,128}$/.test(id) ||

        !status ||

        !(
          isBooking
            ? BOOKING_STATUSES
            : COMMISSION_STATUSES
        ).has(status) ||

        (
          quotePhp !== undefined &&
          (
            !Number.isInteger(quotePhp) ||
            quotePhp < 0 ||
            quotePhp > 5_000_000
          )
        ) ||

        (
          assignedTo !== undefined &&
          assignedTo !== null &&
          assignedTo !== OWNER_EMAIL &&
          assignedTo !== PARTNER_EMAIL
        ) ||

        publicUpdate === null ||

        internalNote === null
      ) {
        throw new HttpsError(
          "invalid-argument",
          "The request update is invalid."
        );
      }

      const collection = isBooking
        ? "photographyBookings"
        : "commissionRequests";

      const ref = firestore
        .collection(collection)
        .doc(id);

      const update = {
        status,

        updatedAt:
          FieldValue.serverTimestamp(),

        updatedBy:
          request.auth.uid,
      };

      if (quotePhp !== undefined) {
        update.quotePhp = quotePhp;
      }

      if (assignedTo !== undefined) {
        update.assignedTo = assignedTo;
      }

      if (publicUpdate) {
        update.publicUpdate = publicUpdate;
      }

      if (internalNote) {
        update.internalNote = internalNote;
      }

      /* COMMISSION UPDATE */

      if (!isBooking) {
        await ref.update(update);

        return {
          updated: true,
        };
      }

      /* PHOTOGRAPHY BOOKING UPDATE */

      await firestore.runTransaction(
        async (transaction) => {
          const snapshot =
            await transaction.get(ref);

          if (!snapshot.exists) {
            throw new HttpsError(
              "not-found",
              "The booking request was not found."
            );
          }

          const data = snapshot.data();

          const oldSlotId =
            data.confirmedSlotId || null;

          const nextSlotId =
            status === "Booking Approved"
              ? `${data.date}_${data.time.replace(":", "")}`
              : null;

          const oldSlotRef = oldSlotId
            ? firestore
                .collection("bookingSlots")
                .doc(oldSlotId)
            : null;

          const nextSlotRef = nextSlotId
            ? firestore
                .collection("bookingSlots")
                .doc(nextSlotId)
            : null;

          let nextSlot = null;

          if (
            nextSlotRef &&
            nextSlotId !== oldSlotId
          ) {
            nextSlot =
              await transaction.get(nextSlotRef);
          }

          if (
            nextSlot?.exists &&
            nextSlot.get("bookingId") !== ref.id
          ) {
            throw new HttpsError(
              "failed-precondition",
              "That photography time has already been approved for another booking."
            );
          }

          if (
            oldSlotRef &&
            oldSlotId !== nextSlotId
          ) {
            transaction.delete(oldSlotRef);
          }

          if (nextSlotRef) {
            transaction.set(nextSlotRef, {
              bookingId: ref.id,

              date: data.date,

              time: data.time,

              assignedBy: request.auth.uid,

              confirmedAt:
                FieldValue.serverTimestamp(),
            });
          }

          transaction.update(ref, {
            ...update,
            confirmedSlotId: nextSlotId,
          });
        }
      );

      return {
        updated: true,
      };
    }
  );

  /* =========================================
     MANAGE CREATIVE SERVICES AND PRICING
  ========================================= */

  const saveCreativeService = onCall(
    callableOptions,
    async (request) => {
      if (!isAuthorizedTeam(request.auth)) {
        throw new HttpsError(
          "permission-denied",
          "Only authorized team accounts can manage services."
        );
      }

      const data = request.data || {};

      const id = asPlainText(
        data.id,
        64
      );

      const category = asPlainText(
        data.category,
        80
      );

      const title = asPlainText(
        data.title,
        120
      );

      const description = asPlainText(
        data.description,
        1_000
      );

      const turnaround = asPlainText(
        data.turnaround,
        120,
        true
      );

      const image = asPlainText(
        data.image,
        300,
        true
      );

      const price =
        data.startingPricePhp;

      const availability =
        data.availability;

      const published =
        data.published;

      if (
        !id ||

        !/^[a-z0-9][a-z0-9-]{1,63}$/.test(id) ||

        !SERVICE_CATEGORIES.has(category) ||

        !title ||

        !description ||

        turnaround === null ||

        image === null ||

        (
          image &&
          !/^assets\/[A-Za-z0-9_.\/-]+$/.test(image)
        ) ||

        (
          price !== null &&
          price !== undefined &&
          (
            !Number.isInteger(price) ||
            price < 0 ||
            price > 5_000_000
          )
        ) ||

        !AVAILABILITY.has(availability) ||

        typeof published !== "boolean"
      ) {
        throw new HttpsError(
          "invalid-argument",
          "The service details are invalid."
        );
      }

      await firestore
        .collection("services")
        .doc(id)
        .set(
          {
            category,

            title,

            description,

            image,

            startingPricePhp:
              price === undefined
                ? null
                : price,

            turnaround,

            availability,

            published,

            updatedAt:
              FieldValue.serverTimestamp(),
          },
          {
            merge: true,
          }
        );

      return {
        saved: true,
      };
    }
  );

  /* =========================================
     OWNER-ONLY COMMISSION TERMS
  ========================================= */

  const saveCreativeTerms = onCall(
    callableOptions,
    async (request) => {
      if (!isOwner(request.auth)) {
        throw new HttpsError(
          "permission-denied",
          "Only the owner can publish commission terms."
        );
      }

      const content = asPlainText(
        request.data?.content,
        10_000
      );

      const published =
        request.data?.published;

      if (
        !content ||
        typeof published !== "boolean"
      ) {
        throw new HttpsError(
          "invalid-argument",
          "Provide terms and a publication state."
        );
      }

      await firestore
        .collection("creativeSettings")
        .doc("terms")
        .set({
          content,

          published,

          updatedAt:
            FieldValue.serverTimestamp(),
        });

      return {
        saved: true,
      };
    }
  );

  /* =========================================
     EXPORT CLOUD FUNCTIONS
  ========================================= */

  return {
    submitCommissionRequest,
    submitPhotographyBooking,
    getCommissionStatus,
    updateCreativeRequest,
    saveCreativeService,
    saveCreativeTerms,
  };
}

/* =========================================
   MODULE EXPORTS
========================================= */

module.exports = {
  COMMISSION_STATUSES,
  BOOKING_STATUSES,
  AVAILABILITY,
  SERVICE_CATEGORIES,
  validateCommissionRequest,
  validatePhotographyBooking,
  createCreativeServiceFunctions,
};
