"use strict";

(() => {
  const services = window.portfolioFirebase;
  const authorizedAccounts = window.PORTFOLIO_DASHBOARD_ACCOUNTS || [];
  const ownerEmail = String(window.PORTFOLIO_OWNER_EMAIL || "").toLowerCase();
  const form = document.querySelector("#creativeServiceForm");
  if (!form) return;

  const managementPanels = [
    document.querySelector("#creativeServicesAdmin"),
    document.querySelector("#creativeRequestsAdmin"),
    document.querySelector("#creativeTermsForm")?.closest(".panel"),
  ].filter(Boolean);

  function setStatus(target, text, isError = false) {
    if (!target) return;
    target.textContent = text;
    target.classList.toggle("error", isError);
  }

  function isAuthorized(user) {
    return Boolean(
      user &&
        user.emailVerified &&
        typeof user.email === "string" &&
        authorizedAccounts.some(
          (account) =>
            account.uid === user.uid &&
            typeof account.email === "string" &&
            account.email.toLowerCase() === user.email.toLowerCase(),
        ),
    );
  }

  async function callFunction(name, data) {
    if (!services?.functions) throw new Error("Firebase Functions is not available.");
    const result = await services.functions.httpsCallable(name)(data);
    return result.data;
  }

  function makeText(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = value;
    return node;
  }

  function renderServices(snapshot) {
    const root = document.querySelector("#creativeServicesList");
    if (!root) return;
    root.replaceChildren();
    if (snapshot.empty) {
      root.append(makeText("p", "muted", "No service records have been configured yet."));
      return;
    }

    snapshot.docs.forEach((doc) => {
      const data = doc.data();
      const item = document.createElement("article");
      item.className = "service-request-card";
      item.append(
        makeText("h4", "", data.title || doc.id),
        makeText(
          "p",
          "",
          `${data.category || "Uncategorized"} · ${data.availability || "Availability missing"} · ${data.published ? "Published" : "Unpublished"}`,
        ),
        makeText(
          "p",
          "",
          Number.isInteger(data.startingPricePhp)
            ? `Starting price: ₱${data.startingPricePhp.toLocaleString("en-PH")}`
            : "Starting price: Request a Quote",
        ),
      );
      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "textbtn";
      edit.textContent = "Edit service";
      edit.addEventListener("click", () => {
        form.elements.id.value = doc.id;
        form.elements.category.value = data.category || "";
        form.elements.title.value = data.title || "";
        form.elements.description.value = data.description || "";
        form.elements.startingPricePhp.value =
          Number.isInteger(data.startingPricePhp) ? String(data.startingPricePhp) : "";
        form.elements.turnaround.value = data.turnaround || "";
        form.elements.image.value = data.image || "";
        form.elements.availability.value = data.availability || "Coming Soon";
        form.elements.published.checked = data.published === true;
        form.elements.id.focus();
      });
      item.append(edit);
      root.append(item);
    });
  }

  async function saveService(event) {
    event.preventDefault();
    const data = new FormData(form);
    const priceValue = String(data.get("startingPricePhp") || "").trim();
    const payload = {
      id: String(data.get("id") || "").trim().toLowerCase(),
      category: String(data.get("category") || "").trim(),
      title: String(data.get("title") || "").trim(),
      description: String(data.get("description") || "").trim(),
      startingPricePhp: priceValue ? Number(priceValue) : null,
      turnaround: String(data.get("turnaround") || "").trim(),
      image: String(data.get("image") || "").trim(),
      availability: String(data.get("availability") || ""),
      published: data.get("published") === "on",
    };

    const status = document.querySelector("#creativeServiceStatus");
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    setStatus(status, "Saving service…");
    try {
      await callFunction("saveCreativeService", payload);
      setStatus(status, "Service saved. Published updates will appear on the Services page.");
      form.reset();
    } catch (error) {
      console.error("Could not save the creative service.", error);
      setStatus(status, "Service was not saved. Check the fields and Firebase configuration.", true);
    } finally {
      submit.disabled = false;
    }
  }

  function displayDate(value) {
    if (!value || typeof value.toDate !== "function") return "Date not available";
    return value.toDate().toLocaleString();
  }

  function makeRequestUpdateControl(doc, type, statuses) {
    const data = doc.data();
    const controls = document.createElement("div");
    controls.className = "service-request-controls";

    const status = document.createElement("select");
    status.setAttribute("aria-label", "Request status");
    statuses.forEach((value) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      status.append(option);
    });
    status.value = data.status;

    const quote = document.createElement("input");
    quote.type = "number";
    quote.min = "0";
    quote.max = "5000000";
    quote.step = "1";
    quote.placeholder = "Quotation in PHP (optional)";
    quote.setAttribute("aria-label", "Quotation in Philippine pesos");
    quote.value = Number.isInteger(data.quotePhp) ? String(data.quotePhp) : "";

    const assignee = document.createElement("select");
    assignee.setAttribute("aria-label", "Assign project");
    [
      ["", "Unassigned"],
      [ownerEmail, "Owner"],
      ["pm.rosalejos23@gmail.com", "Partner"],
    ].forEach(([value, label]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      assignee.append(option);
    });
    assignee.value = data.assignedTo || "";

    const publicUpdate = document.createElement("input");
    publicUpdate.maxLength = 500;
    publicUpdate.placeholder = "Optional customer-visible update";
    publicUpdate.setAttribute("aria-label", "Customer-visible update");
    publicUpdate.value = data.publicUpdate || "";

    const internalNote = document.createElement("input");
    internalNote.maxLength = 2_000;
    internalNote.placeholder = "Internal team note";
    internalNote.setAttribute("aria-label", "Internal team note");
    internalNote.value = data.internalNote || "";

    const save = document.createElement("button");
    save.type = "button";
    save.className = "primary";
    save.textContent = type === "booking" ? "Save booking update" : "Save commission update";
    const feedback = makeText("p", "muted", "");
    feedback.setAttribute("role", "status");
    feedback.setAttribute("aria-live", "polite");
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
      if (quote.value !== "") payload.quotePhp = Number(quote.value);
      try {
        await callFunction("updateCreativeRequest", payload);
        setStatus(feedback, "Update saved.");
      } catch (error) {
        console.error("Could not update the creative request.", error);
        setStatus(
          feedback,
          error.code === "functions/failed-precondition"
            ? "That time slot is already approved for another booking."
            : "Update failed. Check the values and try again.",
          true,
        );
      } finally {
        save.disabled = false;
      }
    });

    controls.append(status, quote, assignee, publicUpdate, internalNote, save, feedback);
    return controls;
  }

  function renderRequests(snapshot, root, type) {
    if (!root) return;
    root.replaceChildren();
    if (snapshot.empty) {
      root.append(makeText("p", "muted", `No ${type === "booking" ? "photography bookings" : "commission requests"} have been submitted.`));
      return;
    }

    snapshot.docs.forEach((doc) => {
      const data = doc.data();
      const card = document.createElement("article");
      card.className = "service-request-card";
      const name = data.name || "Customer";
      card.append(
        makeText("h4", "", `${name} · ${data.status || "Request Submitted"}`),
        makeText("p", "", `${data.email || ""} · ${data.phone || ""}`),
        makeText(
          "p",
          "",
          type === "booking"
            ? `${data.serviceId || ""} · ${data.date || ""} at ${data.time || ""} · ${data.location || ""} · ${data.participants || 1} participant(s)`
            : `${data.serviceId || ""} · ${data.commissionCategory || ""} · ${data.usage || ""} use`,
        ),
        makeText("p", "", data.description || data.specialRequests || ""),
        makeText("p", "muted", `Submitted: ${displayDate(data.submittedAt)}`),
      );
      if (data.artStyle) card.append(makeText("p", "", `Art style: ${data.artStyle}`));
      if (data.animationDurationSeconds) {
        card.append(makeText("p", "", `Animation duration: ${data.animationDurationSeconds} seconds`));
      }
      if (data.characterQuantity) {
        card.append(makeText("p", "", `Character quantity: ${data.characterQuantity}`));
      }
      if (data.backgroundComplexity && data.backgroundComplexity !== "Not applicable") {
        card.append(makeText("p", "", `Background complexity: ${data.backgroundComplexity}`));
      }
      if (data.deadline) card.append(makeText("p", "", `Preferred deadline: ${data.deadline}`));
      if (data.budget) card.append(makeText("p", "", `Customer budget: ${data.budget}`));
      if (Array.isArray(data.referenceUrls)) {
        data.referenceUrls.forEach((url) => {
          const link = document.createElement("a");
          link.href = url;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = "Open customer reference link";
          card.append(link);
        });
      }
      card.append(
        makeRequestUpdateControl(
          doc,
          type,
          type === "booking"
            ? ["Request Submitted", "Under Review", "Booking Approved", "Rejected", "Cancelled"]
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
              ],
        ),
      );
      root.append(card);
    });
  }

  function attachTerms(user) {
    const termsForm = document.querySelector("#creativeTermsForm");
    if (!termsForm) return;
    const status = document.querySelector("#creativeTermsStatus");
    const publishedControl = termsForm.elements.published;
    const submit = termsForm.querySelector('button[type="submit"]');
    const isOwner =
      user.uid === "ieTxbQZAsdd2iffWwsx7qzwHTUw1" &&
      user.email?.toLowerCase() === ownerEmail;

    if (!isOwner) {
      termsForm.hidden = true;
      return;
    }

    services.db.collection("creativeSettings").doc("terms").get()
      .then((snapshot) => {
        if (!snapshot.exists) return;
        termsForm.elements.content.value = snapshot.get("content") || "";
        publishedControl.checked = snapshot.get("published") === true;
      })
      .catch((error) => {
        console.error("Could not load commission terms in the dashboard.", error);
        setStatus(status, "Saved terms could not be loaded.", true);
      });

    termsForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      submit.disabled = true;
      setStatus(status, "Saving terms…");
      try {
        await callFunction("saveCreativeTerms", {
          content: termsForm.elements.content.value.trim(),
          published: publishedControl.checked,
        });
        setStatus(status, publishedControl.checked ? "Approved terms are published." : "Draft terms saved; they are not published.");
      } catch (error) {
        console.error("Could not save commission terms.", error);
        setStatus(status, "Terms were not saved. Only the verified owner can publish them.", true);
      } finally {
        submit.disabled = false;
      }
    });
  }

  function subscribeToDashboard(user) {
    if (!services?.db || !services?.functions) {
      managementPanels.forEach((panel) => { panel.hidden = true; });
      return;
    }
    managementPanels.forEach((panel) => { panel.hidden = false; });
    form.addEventListener("submit", saveService);
    attachTerms(user);

    services.db.collection("services").orderBy("title").onSnapshot(
      renderServices,
      (error) => {
        console.error("Could not load service records for the dashboard.", error);
        setStatus(document.querySelector("#creativeServiceStatus"), "Service records could not be loaded.", true);
      },
    );
    services.db.collection("commissionRequests").orderBy("submittedAt", "desc").limit(50).onSnapshot(
      (snapshot) => renderRequests(snapshot, document.querySelector("#creativeCommissionList"), "commission"),
      (error) => {
        console.error("Could not load commission requests.", error);
        document.querySelector("#creativeCommissionList").textContent = "Commission requests could not be loaded.";
      },
    );
    services.db.collection("photographyBookings").orderBy("submittedAt", "desc").limit(50).onSnapshot(
      (snapshot) => renderRequests(snapshot, document.querySelector("#creativeBookingList"), "booking"),
      (error) => {
        console.error("Could not load photography bookings.", error);
        document.querySelector("#creativeBookingList").textContent = "Booking requests could not be loaded.";
      },
    );
  }

  services?.auth?.onAuthStateChanged(async (user) => {
    managementPanels.forEach((panel) => { panel.hidden = true; });
    if (!isAuthorized(user)) return;
    try {
      await user.getIdToken(true);
      subscribeToDashboard(user);
    } catch (error) {
      console.error("Could not verify the dashboard team account.", error);
      managementPanels.forEach((panel) => { panel.hidden = true; });
    }
  });
})();
