
(() => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);
  const services = window.portfolioFirebase;
  const ownerEmail = (window.PORTFOLIO_OWNER_EMAIL || "").toLowerCase();
  const dashboardAccounts = window.PORTFOLIO_DASHBOARD_ACCOUNTS || [];

  /* =========================================
     DASHBOARD ACCOUNT AUTHORIZATION
  ========================================= */

  function getDashboardAccount(user) {
    if (!user || typeof user.email !== "string") return null;

    const email = user.email.toLowerCase();

    return (
      dashboardAccounts.find(
        (account) =>
          account.uid === user.uid &&
          typeof account.email === "string" &&
          account.email.toLowerCase() === email
      ) || null
    );
  }

  function getDashboardRole(user) {
    const account = getDashboardAccount(user);

    return user?.emailVerified && account
      ? account.role
      : null;
  }

  /* =========================================
     STATUS AND FORM UTILITIES
  ========================================= */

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
      "mailto:" + ownerEmail +
      "?subject=" +
      encodeURIComponent(subject) +
      "&body=" +
      encodeURIComponent(body)
    );
  }

  /* =========================================
     FIREBASE CLOUD FUNCTIONS
  ========================================= */

  async function callFunction(name, data) {
    if (!services?.functions) {
      throw new Error(
        "Firebase Functions is not available on this page."
      );
    }

    const callable = services.functions.httpsCallable(name);

    return callable(data);
  }

  /* =========================================
     CUSTOMER CONTACT FORM
  ========================================= */

  function handleContactForm() {
    const form = $("#contactForm");

    if (!form) return;

    const status = $("#contactStatus");
    const fallbackContainer = $("#contactFallback");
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

      if (fallbackContainer) {
        fallbackContainer.hidden = true;
      }

      try {
        await callFunction("submitContactRequest", payload);

        form.reset();

        setStatus(
          status,
          "Your message was submitted successfully."
        );

      } catch (error) {
        console.error(
          "Could not submit the contact request.",
          error
        );

        if (fallback) {
          fallback.href = mailDraft(
            "Portfolio inquiry: " + payload.subject,
            `Name: ${payload.name}\nEmail: ${payload.email}\n\n${payload.message}`
          );
        }

        if (fallbackContainer) {
          fallbackContainer.hidden = false;
        }

        setStatus(
          status,
          "Your message was not saved. Please contact the portfolio owner by email.",
          true
        );

      } finally {
        setSubmitting(form, false);
      }
    });
  }

  /* =========================================
     EMAIL VERIFICATION CONTROLS
  ========================================= */

  function setVerificationControls(visible) {
    const resendButton = $("#resendVerification");
    const checkButton = $("#checkVerification");

    if (resendButton) {
      resendButton.hidden = !visible;
    }

    if (checkButton) {
      checkButton.hidden = !visible;
    }
  }

  /* =========================================
     VERIFIED OWNER AND PARTNER SIGN-IN
  ========================================= */

  async function continueVerifiedSignIn(user, status) {
    await user.reload();

    const activeUser = services.auth.currentUser;

    if (!activeUser || !getDashboardAccount(activeUser)) {
      await services.auth.signOut();

      setVerificationControls(false);

      setStatus(
        status,
        "This account is not authorized to access the dashboard.",
        true
      );

      return;
    }

    if (!activeUser.emailVerified) {
      setVerificationControls(true);

      setStatus(
        status,
        "Your email is not verified. Click Resend verification email and check your inbox.",
        true
      );

      return;
    }

    await activeUser.getIdToken(true);

    setVerificationControls(false);

    location.href = "dashboard.html";
  }

  /* =========================================
     STAFF LOGIN
  ========================================= */

  function handleLogin() {
    const form = $("#loginForm");

    if (!form) return;

    const status = $("#authStatus");
    const auth = services?.auth;

    setVerificationControls(false);

    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      if (!auth) {
        setStatus(
          status,
          "Firebase Authentication is unavailable.",
          true
        );

        return;
      }

      const email = $("#loginEmail").value.trim().toLowerCase();
      const password = $("#loginPassword").value;

      setSubmitting(form, true);
      setStatus(status, "Signing in…");

      try {
        const credential =
          await auth.signInWithEmailAndPassword(
            email,
            password
          );

        await continueVerifiedSignIn(
          credential.user,
          status
        );

      } catch (error) {
        console.error(
          "Staff sign-in or authorization failed.",
          error
        );

        const errorCode =
          typeof error?.code === "string"
            ? error.code
            : "";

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
                  ? "Email/password sign-in is disabled."

                  : errorCode === "auth/network-request-failed"
                    ? "Network request failed. Check your connection."

                    : errorCode
                      ? `Sign-in failed (${errorCode}).`
                      : "Sign-in failed. Please try again.";

        setStatus(status, message, true);

      } finally {
        setSubmitting(form, false);
      }
    });

    /* =========================================
       DISABLE OWNER ACCOUNT REGISTRATION
    ========================================= */

    const createOwnerButton = $("#createOwnerAccount");

    if (createOwnerButton) {
      createOwnerButton.hidden = true;
      createOwnerButton.disabled = true;
    }

    /* =========================================
       RESEND VERIFICATION EMAIL
    ========================================= */

    $("#resendVerification")?.addEventListener(
      "click",
      async () => {
        const user = auth?.currentUser;

        if (!user || !getDashboardAccount(user)) {
          setStatus(
            status,
            "Sign in to an authorized account before resending verification.",
            true
          );

          return;
        }

        try {
          await user.reload();

          if (user.emailVerified) {
            setStatus(
              status,
              "This email is already verified. Click I've verified my email."
            );

            return;
          }

          await user.sendEmailVerification();

          setStatus(
            status,
            "A new verification email was sent. Check your inbox or spam folder."
          );

        } catch (error) {
          console.error(
            "Could not resend the verification email.",
            error
          );

          setStatus(
            status,
            "Could not resend the verification email. Wait a moment and try again.",
            true
          );
        }
      }
    );

    /* =========================================
       CHECK EMAIL VERIFICATION
    ========================================= */

    $("#checkVerification")?.addEventListener(
      "click",
      async () => {
        const user = auth?.currentUser;

        if (!user) {
          setStatus(
            status,
            "Sign in again after verifying your email.",
            true
          );

          setVerificationControls(false);

          return;
        }

        setSubmitting(form, true);

        setStatus(
          status,
          "Checking email verification…"
        );

        try {
          await continueVerifiedSignIn(user, status);

        } catch (error) {
          console.error(
            "Could not complete verified sign-in.",
            error
          );

          setStatus(
            status,
            "Could not confirm verification. Please try again.",
            true
          );

        } finally {
          setSubmitting(form, false);
        }
      }
    );

    /* =========================================
       FORGOT PASSWORD
    ========================================= */

    $("#resetPassword")?.addEventListener(
      "click",
      async () => {
        const email = $("#loginEmail").value.trim();

        if (!email) {
          setStatus(
            status,
            "Enter your account email first.",
            true
          );

          $("#loginEmail").focus();

          return;
        }

        if (!auth) {
          setStatus(
            status,
            "Firebase Authentication is unavailable.",
            true
          );

          return;
        }

        try {
          await auth.sendPasswordResetEmail(email);

          setStatus(
            status,
            "If the account exists, a reset email has been sent."
          );

        } catch (error) {
          console.error(
            "Password reset request failed.",
            error
          );

          setStatus(
            status,
            "Could not request a password reset. Try again later.",
            true
          );
        }
      }
    );

    /* =========================================
       AUTHENTICATION STATE
    ========================================= */

    auth?.onAuthStateChanged((user) => {
      if (
        user &&
        getDashboardAccount(user) &&
        !user.emailVerified
      ) {
        setVerificationControls(true);

        setStatus(
          status,
          "Verify your Firebase email before accessing the dashboard."
        );

      } else {
        setVerificationControls(false);
      }
    });
  }

  /* =========================================
     COWORKER ACCESS REQUEST
  ========================================= */

  function handleAccessRequest() {
    const form = $("#requestForm");

    if (!form) return;

    const status = $("#authStatus");
    const fallback = $("#accessRequestFallback");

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

      if (fallback) {
        fallback.hidden = true;
      }

      try {
        await callFunction(
          "submitAccessRequest",
          payload
        );

        form.reset();

        setStatus(
          status,
          "Your request was submitted for owner review."
        );

      } catch (error) {
        console.error(
          "Could not submit the access request.",
          error
        );

        if (fallback) {
          fallback.replaceChildren();

          const link = document.createElement("a");

          link.href = mailDraft(
            "Request for coworker access",
            `Name: ${payload.name}\nEmail: ${payload.email}\nPhone: ${payload.phone}\nReason: ${payload.reason}\nMessage: ${payload.message}`
          );

          link.textContent =
            "Open an email draft instead ↗";

          fallback.append(link);

          fallback.hidden = false;
        }

        setStatus(
          status,
          "Your request was not saved. Please email the portfolio owner directly.",
          true
        );

      } finally {
        setSubmitting(form, false);
      }
    });
  }

  /* =========================================
     DASHBOARD TEXT ELEMENTS
  ========================================= */

  function createText(tag, className, value) {
    const element = document.createElement(tag);

    if (className) {
      element.className = className;
    }

    element.textContent = value;

    return element;
  }

  /* =========================================
     REQUEST STATUS CONTROLS
  ========================================= */

  function createStatusControl(
    doc,
    collection,
    statusValues,
    timestampField
  ) {
    const controls = document.createElement("div");

    controls.className = "request-controls";

    const select = document.createElement("select");

    select.setAttribute(
      "aria-label",
      "Request status"
    );

    for (const value of statusValues) {
      const option = document.createElement("option");

      option.value = value;
      option.textContent = value.replace("-", " ");

      select.append(option);
    }

    select.value = doc.data().status || statusValues[0];

    const save = document.createElement("button");

    save.type = "button";
    save.className = "textbtn";
    save.textContent = "Save status";

    select.addEventListener("change", () => {
      save.textContent = "Save status";
    });

    save.addEventListener("click", async () => {
      save.disabled = true;

      try {
        await services.db
          .collection(collection)
          .doc(doc.id)
          .update({
            status: select.value,

            [timestampField]:
              firebase.firestore.FieldValue.serverTimestamp(),
          });

        save.textContent = "Saved";

      } catch (error) {
        console.error(
          "Could not update request status.",
          error
        );

        save.textContent = "Save failed";

      } finally {
        save.disabled = false;
      }
    });

    controls.append(select, save);

    return controls;
  }

  /* =========================================
     CUSTOMER CONTACT REQUESTS
  ========================================= */

  function renderContactRequests(snapshot) {
    const root = $("#requestsList");

    if (!root) return;

    root.replaceChildren();

    const docs = snapshot.docs;

    const openCount = docs.filter(
      (doc) => doc.data().status !== "resolved"
    ).length;

    const statRequests = $("#statRequests");
    const statOpenRequests = $("#statOpenRequests");

    if (statRequests) {
      statRequests.textContent = String(docs.length);
    }

    if (statOpenRequests) {
      statOpenRequests.textContent = String(openCount);
    }

    if (!docs.length) {
      root.append(
        createText(
          "p",
          "muted",
          "There are no contact requests yet."
        )
      );

      return;
    }

    for (const doc of docs) {
      const data = doc.data();

      const card = document.createElement("article");

      card.className = "request-card";

      card.append(
        createText(
          "h4",
          "",
          data.name || "Unnamed visitor"
        ),

        createText(
          "p",
          "",
          `${data.subject || "No subject"} · ${data.status || "new"}`
        ),

        createText(
          "p",
          "",
          data.email || ""
        ),

        createText(
          "p",
          "request-message",
          data.message || ""
        )
      );

      if (data.email) {
        const reply = document.createElement("a");

        reply.href =
          `mailto:${encodeURIComponent(data.email)}`;

        reply.textContent = "Reply by email";

        card.append(reply);
      }

      card.append(
        createStatusControl(
          doc,
          "contactRequests",
          ["new", "in-progress", "resolved"],
          "updatedAt"
        )
      );

      root.append(card);
    }
  }

  /* =========================================
     OWNER-ONLY ACCESS REQUESTS
  ========================================= */

  function renderAccessRequests(snapshot) {
    const root = $("#accessRequestsList");

    if (!root) return;

    root.replaceChildren();

    const docs = snapshot.docs;

    const statAccessRequests = $("#statAccessRequests");

    if (statAccessRequests) {
      statAccessRequests.textContent = String(
        docs.filter(
          (doc) => doc.data().status === "pending"
        ).length
      );
    }

    if (!docs.length) {
      root.append(
        createText(
          "p",
          "muted",
          "There are no access requests yet."
        )
      );

      return;
    }

    for (const doc of docs) {
      const data = doc.data();

      const card = document.createElement("article");

      card.className = "request-card";

      card.append(
        createText(
          "h4",
          "",
          data.name || "Unnamed applicant"
        ),

        createText(
          "p",
          "",
          `${data.email || ""} · ${data.status || "pending"}`
        ),

        createText(
          "p",
          "",
          `Phone: ${data.phone || "Not provided"}`
        ),

        createText(
          "p",
          "",
          `Reason: ${data.reason || "Not provided"}`
        ),

        createText(
          "p",
          "request-message",
          data.message || ""
        )
      );

      card.append(
        createStatusControl(
          doc,
          "accessRequests",
          ["pending", "approved", "rejected"],
          "reviewedAt"
        )
      );

      root.append(card);
    }
  }

  /* =========================================
     PROTECTED STAFF DASHBOARD
  ========================================= */

  function handleDashboard() {
    const dashboard = $("#dashboard");

    if (!dashboard) return;

    const gate = $("#dashboardGate");
    const status = $("#dashboardStatus");

    const auth = services?.auth;
    const db = services?.db;

    const accessSection = $("#dashAccessRequests");

    const accessStat =
      $("#statAccessRequests")?.closest("article");

    let sessionVersion = 0;

    function hideDashboard() {
      dashboard.hidden = true;

      if (gate) {
        gate.hidden = false;
      }

      if (accessSection) {
        accessSection.hidden = true;
      }

      if (accessStat) {
        accessStat.hidden = true;
      }

      $("#requestsList")?.replaceChildren();
      $("#accessRequestsList")?.replaceChildren();

      for (const selector of [
        "#statRequests",
        "#statOpenRequests",
        "#statAccessRequests",
      ]) {
        const element = $(selector);

        if (element) {
          element.textContent = "0";
        }
      }
    }

    hideDashboard();

    if (!auth || !db) {
      setStatus(
        status,
        "Firebase services are unavailable. Please try again later.",
        true
      );

      return;
    }

    auth.onAuthStateChanged(async (user) => {
      const currentSession = ++sessionVersion;

      hideDashboard();

      if (!user) {
        setStatus(
          status,
          "Sign in with an authorized team account to continue."
        );

        return;
      }

      try {
        await user.reload();

        if (currentSession !== sessionVersion) return;

        const activeUser = auth.currentUser;

        if (!activeUser || activeUser.uid !== user.uid) {
          return;
        }

        await activeUser.getIdTokenResult(true);

        if (currentSession !== sessionVersion) return;

        const role = getDashboardRole(activeUser);

        if (!role) {
          hideDashboard();

          await auth.signOut();

          setStatus(
            status,
            "This account is not authorized to view the dashboard.",
            true
          );

          return;
        }

        const isOwner = role === "owner";

        const requestSnapshot = await db
          .collection("contactRequests")
          .orderBy("createdAt", "desc")
          .limit(50)
          .get();

        if (currentSession !== sessionVersion) return;

        renderContactRequests(requestSnapshot);

        if (isOwner) {
          const accessSnapshot = await db
            .collection("accessRequests")
            .orderBy("createdAt", "desc")
            .limit(50)
            .get();

          if (currentSession !== sessionVersion) return;

          renderAccessRequests(accessSnapshot);
        }

        if (currentSession !== sessionVersion) return;

        if (accessSection) {
          accessSection.hidden = !isOwner;
        }

        if (accessStat) {
          accessStat.hidden = !isOwner;
        }

        dashboard.hidden = false;

        if (gate) {
          gate.hidden = true;
        }

      } catch (error) {
        if (currentSession !== sessionVersion) return;

        console.error(
          "Could not load the staff dashboard.",
          error
        );

        hideDashboard();

        setStatus(
          status,
          "Dashboard data could not be loaded. Please try again.",
          true
        );
      }
    });

    /* =========================================
       SIGN OUT
    ========================================= */

    $("#signOut")?.addEventListener(
      "click",
      async () => {
        try {
          await auth.signOut();

          location.href = "index.html";

        } catch (error) {
          console.error(
            "Could not sign out.",
            error
          );

          setStatus(
            status,
            "Sign-out failed. Please try again.",
            true
          );
        }
      }
    );
  }

  /* =========================================
     INITIALIZE ALL WEBSITE WORKFLOWS
  ========================================= */

  handleContactForm();
  handleLogin();
  handleAccessRequest();
  handleDashboard();

})();
