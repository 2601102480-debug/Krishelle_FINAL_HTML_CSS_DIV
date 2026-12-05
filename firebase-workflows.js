(() => {
"use strict";

const $ = (selector) => document.querySelector(selector);
const services = window.portfolioFirebase;
const ownerEmail = (window.PORTFOLIO_OWNER_EMAIL || "").toLowerCase();
const dashboardAccounts = window.PORTFOLIO_DASHBOARD_ACCOUNTS || [];

function getDashboardAccount(user) {
  if (!user || typeof user.email !== "string") return null;
  const email = user.email.toLowerCase();
  return (
    dashboardAccounts.find(
      (account) =>
        account.uid === user.uid &&
        typeof account.email === "string" &&
        account.email.toLowerCase() === email,
    ) || null
  );
}

function getDashboardRole(user) {
  const account = getDashboardAccount(user);
  return user?.emailVerified && account ? account.role : null;
}

function setStatus(element, message, isError = false) {
  if (!element) return;
  element.textContent = message;
  element.setAttribute("role", "status");
  element.setAttribute("aria-live", "polite");
  element.classList.toggle("error", isError);
}

function setSubmitting(form, submitting) {
  const button = form.querySelector('button[type="submit"]');
  if (!button) return;
  button.disabled = submitting;
  button.setAttribute("aria-busy", String(submitting));
}

function mailDraft(subject, body) {
  return (
    "mailto:gayumanekrishelle@gmail.com?subject=" +
    encodeURIComponent(subject) +
    "&body=" +
    encodeURIComponent(body)
  );
}

async function callFunction(name, data) {
  if (!services?.functions) {
    throw new Error("Firebase Functions is not available on this page.");
  }
  const callable = services.functions.httpsCallable(name);
  return callable(data);
}

function handleContactForm() {
  const form = $("#contactForm");
  if (!form) return;

  const status = $("#contactStatus");
  const fallback = $("#contactFallback a");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const payload = {
      name: String(data.get("name") || "").trim(),
      email: String(data.get("email") || "").trim(),
      subject: String(data.get("subject") || "").trim(),
      message: String(data.get("message") || "").trim(),
    };

    setSubmitting(form, true);
    setStatus(status, "Sending your message…");
    $("#contactFallback").hidden = true;

    try {
      await callFunction("submitContactRequest", payload);
      form.reset();
      setStatus(status, "Your message was submitted successfully.");
    } catch (error) {
      console.error("Could not submit the contact request.", error);
      fallback.href = mailDraft(
        "Portfolio inquiry: " + payload.subject,
        `Name: ${payload.name}\nEmail: ${payload.email}\n\n${payload.message}`,
      );
      $("#contactFallback").hidden = false;
      setStatus(
        status,
        "Your message was not saved. Use the email draft option below instead.",
        true,
      );
    } finally {
      setSubmitting(form, false);
    }
  });
}

function setVerificationControls(visible) {
  $("#resendVerification").hidden = !visible;
  $("#checkVerification").hidden = !visible;
}

async function continueVerifiedSignIn(user, status) {
  await user.reload();
  const activeUser = services.auth.currentUser || user;
  if (!activeUser.emailVerified) {
    setVerificationControls(true);
    setStatus(
      status,
      "Verify your email using the link we sent, then choose “I've verified my email”.",
      true,
    );
    return;
  }

  setVerificationControls(false);
  await activeUser.getIdToken(true);
  if (!getDashboardRole(activeUser)) {
    await services.auth.signOut();
    setStatus(
      status,
      "This verified account is not authorized to view the dashboard.",
      true,
    );
    return;
  }
  location.href = "dashboard.html";
}

function handleLogin() {
  const form = $("#loginForm");
  if (!form) return;
  const status = $("#authStatus");
  const auth = services?.auth;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!auth) {
      setStatus(status, "Firebase Authentication is unavailable.", true);
      return;
    }

    const email = $("#loginEmail").value.trim().toLowerCase();
    const password = $("#loginPassword").value;
    setSubmitting(form, true);
    setStatus(status, "Signing in…");

    try {
      const credential = await auth.signInWithEmailAndPassword(email, password);
      await continueVerifiedSignIn(credential.user, status);
    } catch (error) {
      console.error("Staff sign-in or authorization failed.", error);
      const errorCode = typeof error?.code === "string" ? error.code : "";
      const message =
        errorCode === "auth/invalid-credential" ||
        errorCode === "auth/user-not-found" ||
        errorCode === "auth/wrong-password"
          ? "The email or password was not recognized."
          : errorCode === "auth/too-many-requests"
            ? "Too many attempts. Please wait before trying again."
            : errorCode === "auth/unauthorized-domain"
              ? "This website domain is not authorized for Firebase Authentication."
              : errorCode === "auth/operation-not-allowed"
                ? "Email/password sign-in is disabled for this Firebase project."
                : errorCode === "auth/network-request-failed"
                  ? "Network request failed. Check your connection and try again."
                  : errorCode
                    ? `Sign-in failed (${errorCode}).`
                    : "Sign-in failed. Check your account and try again.";
      setStatus(status, message, true);
    } finally {
      setSubmitting(form, false);
    }
  });

  $("#createOwnerAccount")?.addEventListener("click", async () => {
    if (!auth) {
      setStatus(status, "Firebase Authentication is unavailable.", true);
      return;
    }

    const email = $("#loginEmail").value.trim().toLowerCase();
    const password = $("#loginPassword").value;
    if (email !== ownerEmail) {
      setStatus(
        status,
        "Owner account creation is limited to the configured portfolio email.",
        true,
      );
      return;
    }
    if (password.length < 12) {
      setStatus(status, "Choose a password with at least 12 characters.", true);
      $("#loginPassword").focus();
      return;
    }

    const button = $("#createOwnerAccount");
    button.disabled = true;
    setStatus(status, "Creating the owner account…");
    try {
      const credential = await auth.createUserWithEmailAndPassword(email, password);
      setVerificationControls(true);
      try {
        await credential.user.sendEmailVerification();
        setStatus(
          status,
          "Owner account created. Check your email, verify the address, then continue here.",
        );
      } catch (error) {
        console.error("Could not send the owner verification email.", error);
        setStatus(
          status,
          "The account was created, but the verification email was not sent. Use Resend verification email.",
          true,
        );
      }
    } catch (error) {
      console.error("Could not create the owner account.", error);
      const message =
        error.code === "auth/email-already-in-use"
          ? "An account already uses this email. Sign in or use Forgot password?"
          : error.code === "auth/weak-password"
            ? "Choose a stronger password and try again."
            : "The owner account could not be created. Check the email and try again.";
      setStatus(status, message, true);
    } finally {
      button.disabled = false;
    }
  });

  $("#resendVerification")?.addEventListener("click", async () => {
    const user = auth?.currentUser;
    if (!user) {
      setStatus(status, "Sign in to an authorized account before resending verification.", true);
      return;
    }
    if (user.emailVerified) {
      setStatus(status, "This email is already verified. You can sign in.");
      return;
    }

    try {
      await user.sendEmailVerification();
      setStatus(status, "A new verification email was sent. Check your inbox.");
    } catch (error) {
      console.error("Could not resend the verification email.", error);
      setStatus(status, "Could not resend the verification email. Wait a moment and try again.", true);
    }
  });

  $("#checkVerification")?.addEventListener("click", async () => {
    const user = auth?.currentUser;
    if (!user) {
      setStatus(status, "Sign in again after verifying your email.", true);
      setVerificationControls(false);
      return;
    }

    setSubmitting(form, true);
    setStatus(status, "Checking email verification…");
    try {
      await continueVerifiedSignIn(user, status);
    } catch (error) {
      console.error("Could not complete verified sign-in.", error);
      setStatus(status, "Could not confirm verification. Please try again.", true);
    } finally {
      setSubmitting(form, false);
    }
  });

  $("#resetPassword")?.addEventListener("click", async () => {
    const email = $("#loginEmail").value.trim();
    if (!email) {
      setStatus(status, "Enter your account email first.", true);
      $("#loginEmail").focus();
      return;
    }
    if (!auth) {
      setStatus(status, "Firebase Authentication is unavailable.", true);
      return;
    }

    try {
      await auth.sendPasswordResetEmail(email);
      setStatus(status, "If the account exists, a reset email has been sent.");
    } catch (error) {
      console.error("Password reset request failed.", error);
      const errorCode = typeof error?.code === "string" ? error.code : "";
      setStatus(
        status,
        errorCode
          ? `Could not request a password reset (${errorCode}). Try again later.`
          : "Could not request a password reset. Try again later.",
        true,
      );
    }
  });

  auth?.onAuthStateChanged((user) => {
    if (user && !user.emailVerified) {
      setVerificationControls(true);
      setStatus(status, "Verify your Firebase email before accessing the dashboard.");
    }
  });
}

function handleAccessRequest() {
  const form = $("#requestForm");
  if (!form) return;
  const status = $("#authStatus");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const payload = {
      name: String(data.get("name") || "").trim(),
      email: String(data.get("email") || "").trim(),
      phone: String(data.get("phone") || "").trim(),
      reason: String(data.get("reason") || "").trim(),
      message: String(data.get("message") || "").trim(),
    };

    setSubmitting(form, true);
    setStatus(status, "Submitting your request…");
    try {
      await callFunction("submitAccessRequest", payload);
      form.reset();
      setStatus(status, "Your request was submitted for owner review.");
    } catch (error) {
      console.error("Could not submit the access request.", error);
      const fallback = $("#accessRequestFallback");
      fallback.replaceChildren();
      const link = document.createElement("a");
      link.href = mailDraft(
        "Request for coworker access",
        `Name: ${payload.name}\nEmail: ${payload.email}\nPhone: ${payload.phone}\nReason: ${payload.reason}\nMessage: ${payload.message}`,
      );
      link.textContent = "Open an email draft instead ↗";
      fallback.append(link);
      fallback.hidden = false;
      setStatus(
        status,
        "Your request was not saved. Please email the portfolio owner directly.",
        true,
      );
    } finally {
      setSubmitting(form, false);
    }
  });
}

function createText(tag, className, value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = value;
  return element;
}

function createStatusControl(doc, collection, statusValues, timestampField) {
  const controls = document.createElement("div");
  controls.className = "request-controls";

  const select = document.createElement("select");
  select.setAttribute("aria-label", "Request status");
  for (const value of statusValues) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value.replace("-", " ");
    select.append(option);
  }
  select.value = doc.data().status;

  const save = document.createElement("button");
  save.type = "button";
  save.className = "textbtn";
  save.textContent = "Save status";
  save.addEventListener("click", async () => {
    save.disabled = true;
    try {
      await services.db
        .collection(collection)
        .doc(doc.id)
        .update({
          status: select.value,
          [timestampField]: firebase.firestore.FieldValue.serverTimestamp(),
        });
      save.textContent = "Saved";
    } catch (error) {
      console.error("Could not update request status.", error);
      save.textContent = "Save failed";
      save.disabled = false;
    }
  });

  controls.append(select, save);
  return controls;
}

function renderContactRequests(snapshot) {
  const root = $("#requestsList");
  if (!root) return;
  root.replaceChildren();
  const docs = snapshot.docs;
  const openCount = docs.filter((doc) => doc.data().status !== "resolved").length;
  $("#statRequests").textContent = String(docs.length);
  $("#statOpenRequests").textContent = String(openCount);

  if (!docs.length) {
    root.append(createText("p", "muted", "There are no contact requests yet."));
    return;
  }

  for (const doc of docs) {
    const data = doc.data();
    const card = document.createElement("article");
    card.className = "request-card";
    card.append(
      createText("h4", "", data.name || "Unnamed visitor"),
      createText("p", "", `${data.subject || "No subject"} · ${data.status || "new"}`),
      createText("p", "", `${data.email || ""}`),
      createText("p", "request-message", data.message || ""),
    );
    if (data.email) {
      const reply = document.createElement("a");
      reply.href = `mailto:${encodeURIComponent(data.email)}`;
      reply.textContent = "Reply by email";
      card.append(reply);
    }
    card.append(
      createStatusControl(
        doc,
        "contactRequests",
        ["new", "in-progress", "resolved"],
        "updatedAt",
      ),
    );
    root.append(card);
  }
}

function renderAccessRequests(snapshot) {
  const root = $("#accessRequestsList");
  if (!root) return;
  root.replaceChildren();
  const docs = snapshot.docs;
  $("#statAccessRequests").textContent = String(
    docs.filter((doc) => doc.data().status === "pending").length,
  );

  if (!docs.length) {
    root.append(createText("p", "muted", "There are no access requests yet."));
    return;
  }

  for (const doc of docs) {
    const data = doc.data();
    const card = document.createElement("article");
    card.className = "request-card";
    card.append(
      createText("h4", "", data.name || "Unnamed applicant"),
      createText("p", "", `${data.email || ""} · ${data.status || "pending"}`),
      createText("p", "", `Phone: ${data.phone || "Not provided"}`),
      createText("p", "", `Reason: ${data.reason || "Not provided"}`),
      createText("p", "request-message", data.message || ""),
    );
    card.append(
      createStatusControl(
        doc,
        "accessRequests",
        ["pending", "approved", "rejected"],
        "reviewedAt",
      ),
    );
    root.append(card);
  }
}

function handleDashboard() {
  const dashboard = $("#dashboard");
  if (!dashboard) return;

  const gate = $("#dashboardGate");
  const status = $("#dashboardStatus");
  const auth = services?.auth;
  const db = services?.db;
  if (!auth || !db) {
    setStatus(status, "Firebase services are unavailable. Please try again later.", true);
    return;
  }

  dashboard.hidden = true;
  gate.hidden = false;
  $("#dashAccessRequests").hidden = true;
  auth.onAuthStateChanged(async (user) => {
    if (!user) {
      setStatus(status, "Sign in with an authorized team account to continue.");
      return;
    }

    try {
      await user.getIdTokenResult(true);
      const role = getDashboardRole(user);
      const isOwner = role === "owner";
      if (!role) {
        await auth.signOut();
        setStatus(status, "This account is not authorized to view the dashboard.", true);
        return;
      }

      dashboard.hidden = false;
      gate.hidden = true;
      if (isOwner) {
        $("#dashAccessRequests").hidden = false;
      } else {
        $("#statAccessRequests").closest("article").hidden = true;
      }

      const requestSnapshot = await db
        .collection("contactRequests")
        .orderBy("createdAt", "desc")
        .limit(50)
        .get();
      renderContactRequests(requestSnapshot);

      if (isOwner) {
        const accessSnapshot = await db
          .collection("accessRequests")
          .orderBy("createdAt", "desc")
          .limit(50)
          .get();
        renderAccessRequests(accessSnapshot);
      }
    } catch (error) {
      console.error("Could not load the staff dashboard.", error);
      dashboard.hidden = true;
      gate.hidden = false;
      setStatus(status, "Dashboard data could not be loaded. Please try again.", true);
    }
  });

  $("#signOut")?.addEventListener("click", async () => {
    try {
      await auth.signOut();
      location.href = "index.html";
    } catch (error) {
      console.error("Could not sign out.", error);
      setStatus(status, "Sign-out failed. Please try again.", true);
    }
  });
}

handleContactForm();
handleLogin();
handleAccessRequest();
handleDashboard();
})();
