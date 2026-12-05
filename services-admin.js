
"use strict";

(() => {

  // ========================================
  // FIREBASE CONFIGURATION
  // ========================================

  const services = window.portfolioFirebase;

  const authorizedAccounts =
    window.PORTFOLIO_DASHBOARD_ACCOUNTS || [];

  const ownerEmail = String(
    window.PORTFOLIO_OWNER_EMAIL || ""
  ).toLowerCase();

  const ownerAccount = authorizedAccounts.find(
    (account) => account.role === "owner"
  );

  const partnerAccount = authorizedAccounts.find(
    (account) => account.role === "partner"
  );

  const form = document.querySelector(
    "#creativeServiceForm"
  );

  if (!form) return;

  const managementPanels = [
    document.querySelector("#creativeServicesAdmin"),
    document.querySelector("#creativeRequestsAdmin"),
    document.querySelector("#creativeTermsForm")
      ?.closest(".panel"),
  ].filter(Boolean);

  let subscriptions = [];
  let termsCleanup = null;
  let sessionVersion = 0;


  // ========================================
  // STATUS MESSAGES
  // ========================================

  function setStatus(target, text, isError = false) {

    if (!target) return;

    target.textContent = text;

    target.classList.toggle("error", isError);
  }


  // ========================================
  // ACCOUNT AUTHORIZATION
  // ========================================

  function isAuthorized(user) {

    return Boolean(
      user &&
      user.emailVerified &&
      typeof user.email === "string" &&

      authorizedAccounts.some(
        (account) =>
          account.uid === user.uid &&

          typeof account.email === "string" &&

          account.email.toLowerCase() ===
            user.email.toLowerCase()
      )
    );
  }


  function isOwner(user) {

    return Boolean(
      isAuthorized(user) &&
      user.uid === ownerAccount?.uid &&
      user.email?.toLowerCase() === ownerEmail
    );
  }


  async function requireAuthorizedUser(ownerOnly = false) {

    const user = services?.auth?.currentUser;

    if (!isAuthorized(user)) {

      throw new Error(
        "Access denied. Sign in using a verified team account."
      );
    }

    if (ownerOnly && !isOwner(user)) {

      throw new Error(
        "Only the verified owner can perform this action."
      );
    }

    await user.getIdToken(true);

    if (services.auth.currentUser?.uid !== user.uid) {
      throw new Error("Your session has changed.");
    }

    return user;
  }


  // ========================================
  // EXISTING CLOUD FUNCTIONS
  // ========================================

  // Retained for future commission and booking
  // management backend deployment.

  async function callFunction(name, data) {

    await requireAuthorizedUser();

    if (!services?.functions) {

      throw new Error(
        "Firebase Functions is not available."
      );
    }

    const result = await services.functions
      .httpsCallable(name)(data);

    return result.data;
  }


  // ========================================
  // DOM TEXT HELPER
  // ========================================

  function makeText(tag, className, value) {

    const node = document.createElement(tag);

    if (className) {
      node.className = className;
    }

    node.textContent = value;

    return node;
  }


  // ========================================
  // DISPLAY CREATIVE SERVICES
  // ========================================

  function renderServices(snapshot) {

    const root = document.querySelector(
      "#creativeServicesList"
    );

    if (!root) return;

    root.replaceChildren();

    if (snapshot.empty) {

      root.append(
        makeText(
          "p",
          "muted",
          "No service records have been configured yet."
        )
      );

      return;
    }

    snapshot.docs.forEach((doc) => {

      const data = doc.data();

      const item = document.createElement("article");

      item.className = "service-request-card";

      item.append(

        makeText(
          "h4",
          "",
          data.title || doc.id
        ),

        makeText(
          "p",
          "",
          `${data.category || "Uncategorized"} · ${
            data.availability || "Availability missing"
          } · ${
            data.published ? "Published" : "Unpublished"
          }`
        ),

        makeText(
          "p",
          "",
          Number.isInteger(data.startingPricePhp)

            ? `Starting price: ₱${
                data.startingPricePhp.toLocaleString("en-PH")
              }`

            : "Starting price: Request a Quote"
        )
      );


      // EDIT SERVICE BUTTON

      const edit = document.createElement("button");

      edit.type = "button";
      edit.className = "textbtn";
      edit.textContent = "Edit service";

      edit.addEventListener("click", () => {

        form.elements.id.value = doc.id;

        form.elements.category.value =
          data.category || "";

        form.elements.title.value =
          data.title || "";

        form.elements.description.value =
          data.description || "";

        form.elements.startingPricePhp.value =
          Number.isInteger(data.startingPricePhp)

            ? String(data.startingPricePhp)

            : "";

        form.elements.turnaround.value =
          data.turnaround || "";

        form.elements.image.value =
          data.image || "";

        form.elements.availability.value =
          data.availability || "Coming Soon";

        form.elements.published.checked =
          data.published === true;

        form.elements.id.focus();
      });

      item.append(edit);

      root.append(item);
    });
  }


  // ========================================
  // VALIDATE SERVICE INFORMATION
  // ========================================

  function validateService(payload) {

    if (!/^[a-z0-9][a-z0-9-]{1,63}$/.test(payload.id)) {

      throw new Error(
        "Service ID must contain 2–64 lowercase letters, numbers, or hyphens."
      );
    }

    if (
      !payload.category ||
      payload.category.length > 80
    ) {

      throw new Error("Please select a valid category.");
    }

    if (
      !payload.title ||
      payload.title.length > 120
    ) {

      throw new Error(
        "Please enter a service title of up to 120 characters."
      );
    }

    if (
      !payload.description ||
      payload.description.length > 1000
    ) {

      throw new Error(
        "Please enter a description of up to 1000 characters."
      );
    }

    if (
      payload.startingPricePhp !== null &&

      (
        !Number.isInteger(payload.startingPricePhp) ||
        payload.startingPricePhp < 0 ||
        payload.startingPricePhp > 5000000
      )
    ) {

      throw new Error(
        "Starting price must be a whole number between 0 and 5,000,000 PHP."
      );
    }

    if (payload.turnaround.length > 120) {

      throw new Error(
        "Turnaround must not exceed 120 characters."
      );
    }

    if (
      !payload.availability ||
      payload.availability.length > 80
    ) {

      throw new Error(
        "Please select a valid availability."
      );
    }

    if (payload.image) {

      const validPath =
        /^assets\/[A-Za-z0-9_./ -]+$/.test(payload.image);

      if (
        !validPath ||
        payload.image.includes("..") ||
        payload.image.length > 300
      ) {

        throw new Error(
          "Use a valid image path, such as assets/loxy abstract.gif."
        );
      }
    }
  }


  // ========================================
  // SAVE SERVICE DIRECTLY TO FIRESTORE
  // NO CLOUD FUNCTION REQUIRED
  // ========================================

  async function saveService(event) {

    event.preventDefault();

    const data = new FormData(form);

    const priceValue = String(
      data.get("startingPricePhp") || ""
    ).trim();

    const payload = {

      id: String(
        data.get("id") || ""
      ).trim().toLowerCase(),

      category: String(
        data.get("category") || ""
      ).trim(),

      title: String(
        data.get("title") || ""
      ).trim(),

      description: String(
        data.get("description") || ""
      ).trim(),

      startingPricePhp:
        priceValue ? Number(priceValue) : null,

      turnaround: String(
        data.get("turnaround") || ""
      ).trim(),

      image: String(
        data.get("image") || ""
      ).trim(),

      availability: String(
        data.get("availability") || ""
      ).trim(),

      published:
        form.elements.published.checked === true,
    };


    const status = document.querySelector(
      "#creativeServiceStatus"
    );

    const submit = form.querySelector(
      'button[type="submit"]'
    );

    if (submit) submit.disabled = true;

    setStatus(status, "Saving service…");


    try {

      if (!services?.db) {

        throw new Error(
          "Firestore Database is not connected."
        );
      }

      await requireAuthorizedUser();

      validateService(payload);

      const { id, ...serviceData } = payload;


      // SAVE TO FIRESTORE DATABASE

      await services.db
        .collection("services")
        .doc(id)
        .set({

          ...serviceData,

          updatedAt:
            firebase.firestore.FieldValue.serverTimestamp(),
        });


      setStatus(
        status,

        payload.published

          ? "Service saved successfully! Published updates will appear on the Services page."

          : "Service saved successfully as an unpublished draft."
      );

      form.reset();

    } catch (error) {

      console.error(
        "Could not save the creative service.",
        error
      );

      setStatus(
        status,
        `Service was not saved: ${
          error.code || ""
        } ${error.message || "Unknown error"}`,
        true
      );

    } finally {

      if (submit) submit.disabled = false;
    }
  }


  // ========================================
  // DISPLAY DATE
  // ========================================

  function displayDate(value) {

    if (
      !value ||
      typeof value.toDate !== "function"
    ) {

      return "Date not available";
    }

    return value.toDate().toLocaleString();
  }


  // ========================================
  // COMMISSION AND BOOKING UPDATE CONTROLS
  // ========================================

  function makeRequestUpdateControl(
    doc,
    type,
    statuses
  ) {

    const data = doc.data();

    const controls = document.createElement("div");

    controls.className = "service-request-controls";


    // REQUEST STATUS

    const status = document.createElement("select");

    status.setAttribute(
      "aria-label",
      "Request status"
    );

    statuses.forEach((value) => {

      const option = document.createElement("option");

      option.value = value;
      option.textContent = value;

      status.append(option);
    });

    status.value = data.status;


    // QUOTATION

    const quote = document.createElement("input");

    quote.type = "number";
    quote.min = "0";
    quote.max = "5000000";
    quote.step = "1";

    quote.placeholder =
      "Quotation in PHP (optional)";

    quote.setAttribute(
      "aria-label",
      "Quotation in Philippine pesos"
    );

    quote.value = Number.isInteger(data.quotePhp)

      ? String(data.quotePhp)

      : "";


    // ASSIGN PROJECT

    const assignee = document.createElement("select");

    assignee.setAttribute(
      "aria-label",
      "Assign project"
    );

    [
      ["", "Unassigned"],
      [ownerEmail, "Owner"],
      [partnerAccount?.email || "", "Partner"],

    ].forEach(([value, label]) => {

      if (label === "Partner" && !value) return;

      const option = document.createElement("option");

      option.value = value;
      option.textContent = label;

      assignee.append(option);
    });

    assignee.value = data.assignedTo || "";


    // CUSTOMER UPDATE

    const publicUpdate = document.createElement("input");

    publicUpdate.maxLength = 500;

    publicUpdate.placeholder =
      "Optional customer-visible update";

    publicUpdate.setAttribute(
      "aria-label",
      "Customer-visible update"
    );

    publicUpdate.value = data.publicUpdate || "";


    // PRIVATE TEAM NOTES

    const internalNote = document.createElement("input");

    internalNote.maxLength = 2000;

    internalNote.placeholder = "Internal team note";

    internalNote.setAttribute(
      "aria-label",
      "Internal team note"
    );

    internalNote.value = data.internalNote || "";


    // SAVE REQUEST BUTTON

    const save = document.createElement("button");

    save.type = "button";
    save.className = "primary";

    save.textContent = type === "booking"

      ? "Save booking update"

      : "Save commission update";


    const feedback = makeText("p", "muted", "");

    feedback.setAttribute("role", "status");
    feedback.setAttribute("aria-live", "polite");


    // Cloud Functions are not deployed on the
    // current Spark project.
    // Enable only after a secure backend is ready.

    save.disabled = true;

    setStatus(
      feedback,
      "Request updates require a deployed backend."
    );


    // Retain existing backend integration.

    save.addEventListener("click", async () => {

      save.disabled = true;

      setStatus(feedback, "Saving update…");

      const payload = {

        type,

        id: doc.id,

        status: status.value,

        assignedTo: assignee.value,

        publicUpdate: publicUpdate.value.trim(),

        internalNote: internalNote.value.trim(),
      };

      if (quote.value !== "") {

        payload.quotePhp = Number(quote.value);
      }

      try {

        await callFunction(
          "updateCreativeRequest",
          payload
        );

        setStatus(feedback, "Update saved.");

      } catch (error) {

        console.error(
          "Could not update the creative request.",
          error
        );

        setStatus(
          feedback,

          error.code === "functions/failed-precondition"

            ? "That time slot is already approved for another booking."

            : `Update failed: ${error.message}`,

          true
        );

      } finally {

        save.disabled = false;
      }
    });


    controls.append(
      status,
      quote,
      assignee,
      publicUpdate,
      internalNote,
      save,
      feedback
    );

    return controls;
  }


  // ========================================
  // DISPLAY CUSTOMER REQUESTS
  // ========================================

  function renderRequests(snapshot, root, type) {

    if (!root) return;

    root.replaceChildren();

    if (snapshot.empty) {

      root.append(

        makeText(
          "p",
          "muted",

          `No ${
            type === "booking"

              ? "photography bookings"

              : "commission requests"
          } have been submitted.`
        )
      );

      return;
    }


    snapshot.docs.forEach((doc) => {

      const data = doc.data();

      const card = document.createElement("article");

      card.className = "service-request-card";

      const name = data.name || "Customer";


      card.append(

        makeText(
          "h4",
          "",
          `${name} · ${
            data.status || "Request Submitted"
          }`
        ),

        makeText(
          "p",
          "",
          `${data.email || ""} · ${data.phone || ""}`
        ),

        makeText(
          "p",
          "",

          type === "booking"

            ? `${data.serviceId || ""} · ${
                data.date || ""
              } at ${data.time || ""} · ${
                data.location || ""
              } · ${
                data.participants || 1
              } participant(s)`

            : `${data.serviceId || ""} · ${
                data.commissionCategory || ""
              } · ${data.usage || ""} use`
        ),

        makeText(
          "p",
          "",
          data.description ||
          data.specialRequests ||
          ""
        ),

        makeText(
          "p",
          "muted",
          `Submitted: ${displayDate(data.submittedAt)}`
        )
      );


      // ADDITIONAL COMMISSION DETAILS

      if (data.artStyle) {

        card.append(
          makeText(
            "p",
            "",
            `Art style: ${data.artStyle}`
          )
        );
      }


      if (data.animationDurationSeconds) {

        card.append(
          makeText(
            "p",
            "",
            `Animation duration: ${
              data.animationDurationSeconds
            } seconds`
          )
        );
      }


      if (data.characterQuantity) {

        card.append(
          makeText(
            "p",
            "",
            `Character quantity: ${
              data.characterQuantity
            }`
          )
        );
      }


      if (
        data.backgroundComplexity &&
        data.backgroundComplexity !== "Not applicable"
      ) {

        card.append(
          makeText(
            "p",
            "",
            `Background complexity: ${
              data.backgroundComplexity
            }`
          )
        );
      }


      if (data.deadline) {

        card.append(
          makeText(
            "p",
            "",
            `Preferred deadline: ${data.deadline}`
          )
        );
      }


      if (data.budget) {

        card.append(
          makeText(
            "p",
            "",
            `Customer budget: ${data.budget}`
          )
        );
      }


      // CUSTOMER REFERENCE LINKS

      if (Array.isArray(data.referenceUrls)) {

        data.referenceUrls.forEach((url) => {

          try {

            const parsedUrl = new URL(url);

            if (
              parsedUrl.protocol !== "https:" &&
              parsedUrl.protocol !== "http:"
            ) {

              return;
            }

            const link = document.createElement("a");

            link.href = parsedUrl.href;

            link.target = "_blank";

            link.rel = "noopener noreferrer";

            link.textContent =
              "Open customer reference link";

            card.append(link);

          } catch {

            // Ignore invalid reference URLs.
          }
        });
      }


      // REQUEST MANAGEMENT CONTROLS

      card.append(

        makeRequestUpdateControl(

          doc,

          type,

          type === "booking"

            ? [
                "Request Submitted",
                "Under Review",
                "Booking Approved",
                "Rejected",
                "Cancelled",
              ]

            : [
                "Request Submitted",
                "Under Review",
                "Quotation Sent",
                "Awaiting Customer Approval",
                "Awaiting Deposit",
                "In Progress",
                "Preview Available",
                "Revision Requested",
                "Awaiting Final Payment",
                "Completed",
                "Delivered",
                "Cancelled",
              ]
        )
      );

      root.append(card);
    });
  }


  // ========================================
  // COMMISSION TERMS
  // OWNER ONLY
  // DIRECT FIRESTORE INTEGRATION
  // ========================================

  function attachTerms(user, version) {

    const termsForm = document.querySelector(
      "#creativeTermsForm"
    );

    if (!termsForm) return;

    const status = document.querySelector(
      "#creativeTermsStatus"
    );

    const publishedControl =
      termsForm.elements.published;

    const submit = termsForm.querySelector(
      'button[type="submit"]'
    );


    // ONLY OWNER CAN EDIT TERMS

    if (!isOwner(user)) {

      termsForm.hidden = true;

      return;
    }

    termsForm.hidden = false;


    // LOAD SAVED TERMS

    services.db
      .collection("creativeSettings")
      .doc("terms")
      .get()

      .then((snapshot) => {

        if (version !== sessionVersion) return;

        if (!snapshot.exists) return;

        termsForm.elements.content.value =
          snapshot.get("content") || "";

        publishedControl.checked =
          snapshot.get("published") === true;
      })

      .catch((error) => {

        if (version !== sessionVersion) return;

        console.error(
          "Could not load commission terms.",
          error
        );

        setStatus(
          status,
          "Saved terms could not be loaded.",
          true
        );
      });


    // SAVE TERMS

    const saveTerms = async (event) => {

      event.preventDefault();

      if (submit) submit.disabled = true;

      setStatus(status, "Saving terms…");

      try {

        await requireAuthorizedUser(true);

        const content =
          termsForm.elements.content.value.trim();

        if (!content || content.length > 10000) {

          throw new Error(
            "Terms must contain between 1 and 10,000 characters."
          );
        }

        const published =
          publishedControl.checked === true;


        await services.db
          .collection("creativeSettings")
          .doc("terms")
          .set({

            content,

            published,

            updatedAt:
              firebase.firestore.FieldValue.serverTimestamp(),
          });


        setStatus(
          status,

          published

            ? "Approved terms are published."

            : "Draft terms saved; they are not published."
        );

      } catch (error) {

        console.error(
          "Could not save commission terms.",
          error
        );

        setStatus(
          status,
          `Terms were not saved: ${
            error.code || ""
          } ${error.message}`,
          true
        );

      } finally {

        if (submit) submit.disabled = false;
      }
    };


    termsForm.addEventListener("submit", saveTerms);

    termsCleanup = () => {

      termsForm.removeEventListener(
        "submit",
        saveTerms
      );
    };
  }


  // ========================================
  // CLEAN UP PRIVATE DASHBOARD INFORMATION
  // ========================================

  function cleanupDashboard() {

    subscriptions.forEach((unsubscribe) => {

      if (typeof unsubscribe === "function") {

        unsubscribe();
      }
    });

    subscriptions = [];

    form.removeEventListener("submit", saveService);

    if (termsCleanup) {

      termsCleanup();

      termsCleanup = null;
    }

    managementPanels.forEach((panel) => {

      panel.hidden = true;
    });


    [
      "#creativeServicesList",
      "#creativeCommissionList",
      "#creativeBookingList",
      "#creativeServiceStatus",
      "#creativeTermsStatus",

    ].forEach((selector) => {

      const element = document.querySelector(selector);

      if (element) element.replaceChildren();
    });


    form.reset();

    const termsForm = document.querySelector(
      "#creativeTermsForm"
    );

    if (termsForm) {

      termsForm.reset();

      termsForm.hidden = true;
    }
  }


  // ========================================
  // CONNECT DASHBOARD TO FIRESTORE
  // ========================================

  function subscribeToDashboard(user, version) {

    if (!services?.db || !services?.auth) {

      managementPanels.forEach((panel) => {

        panel.hidden = true;
      });

      return;
    }


    managementPanels.forEach((panel) => {

      panel.hidden = false;
    });

    form.addEventListener("submit", saveService);

    attachTerms(user, version);


    // REAL-TIME SERVICES

    subscriptions.push(

      services.db
        .collection("services")
        .orderBy("title")
        .onSnapshot(

          (snapshot) => {

            if (version !== sessionVersion) return;

            renderServices(snapshot);
          },

          (error) => {

            if (version !== sessionVersion) return;

            console.error(
              "Could not load service records.",
              error
            );

            setStatus(
              document.querySelector(
                "#creativeServiceStatus"
              ),

              `Service records could not be loaded: ${
                error.message
              }`,

              true
            );
          }
        )
    );


    // REAL-TIME COMMISSION REQUESTS

    subscriptions.push(

      services.db
        .collection("commissionRequests")
        .orderBy("submittedAt", "desc")
        .limit(50)
        .onSnapshot(

          (snapshot) => {

            if (version !== sessionVersion) return;

            renderRequests(
              snapshot,

              document.querySelector(
                "#creativeCommissionList"
              ),

              "commission"
            );
          },

          (error) => {

            if (version !== sessionVersion) return;

            console.error(
              "Could not load commission requests.",
              error
            );

            const root = document.querySelector(
              "#creativeCommissionList"
            );

            if (root) {

              root.textContent =
                "Commission requests could not be loaded.";
            }
          }
        )
    );


    // REAL-TIME PHOTOGRAPHY BOOKINGS

    subscriptions.push(

      services.db
        .collection("photographyBookings")
        .orderBy("submittedAt", "desc")
        .limit(50)
        .onSnapshot(

          (snapshot) => {

            if (version !== sessionVersion) return;

            renderRequests(
              snapshot,

              document.querySelector(
                "#creativeBookingList"
              ),

              "booking"
            );
          },

          (error) => {

            if (version !== sessionVersion) return;

            console.error(
              "Could not load photography bookings.",
              error
            );

            const root = document.querySelector(
              "#creativeBookingList"
            );

            if (root) {

              root.textContent =
                "Booking requests could not be loaded.";
            }
          }
        )
    );
  }


  // ========================================
  // AUTHENTICATION STATE
  // ========================================

  services?.auth?.onAuthStateChanged(async (user) => {

    const version = ++sessionVersion;

    cleanupDashboard();

    if (!isAuthorized(user)) return;

    try {

      await user.getIdToken(true);

      if (version !== sessionVersion) return;

      if (
        services.auth.currentUser?.uid !== user.uid
      ) {

        return;
      }

      subscribeToDashboard(user, version);

    } catch (error) {

      console.error(
        "Could not verify the dashboard team account.",
        error
      );

      if (version === sessionVersion) {

        cleanupDashboard();
      }
    }
  });

})();
