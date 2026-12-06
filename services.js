"use strict";

(() => {
  const creativeWork = document.querySelector(".creative-work");
  if (creativeWork) {
    creativeWork.querySelectorAll("video").forEach((video) => {
      video.addEventListener("play", () => {
        creativeWork.querySelectorAll("video").forEach((otherVideo) => {
          if (otherVideo !== video) otherVideo.pause();
        });
      });
    });
  }

  const serviceGroups = [
    {
      category: "photography",
      label: "Photography",
      image: "assets/figma-entrance.png",
      items: [
        ["portrait-photography", "Portrait Photography", "Thoughtful portraits shaped around each person’s character."],
        ["creative-photography", "Creative Photography", "Expressive concepts, color, and composition for personal projects."],
        ["event-photography", "Event Photography", "Story-focused coverage for meaningful gatherings and milestones."],
        ["product-photography", "Product Photography", "Clean, considered images for products and small businesses."],
        ["nature-photography", "Nature Photography", "Quiet details and landscapes inspired by the natural world."],
        ["couple-photography", "Couple Photography", "Warm, personal portraits for couples and partners."],
        ["photo-editing-retouching", "Photo Editing & Retouching", "Careful color, lighting, and detail refinements."],
        ["cinematic-photography", "Cinematic Photography", "Atmospheric frames with a story-led visual direction."],
      ],
    },
    {
      category: "animation",
      label: "2D Animation",
      image: "assets/loxy abstract.gif",
      items: [
        ["character-animation", "Character Animation", "Expressive movement developed for your character and story."],
        ["frame-by-frame-animation", "Frame-by-Frame Animation", "Hand-crafted motion with a distinct illustrated feel."],
        ["animated-gifs", "Animated GIFs", "Short looping animations for social and digital use."],
        ["short-animated-films", "Short Animated Films", "Compact story-led films developed from an agreed brief."],
        ["logo-animation", "Logo Animation", "A concise animated treatment for an existing logo."],
        ["animated-illustrations", "Animated Illustrations", "Illustrations enhanced with subtle motion."],
        ["character-loop-animation", "Character Loop Animation", "Seamless character loops for digital projects."],
        ["storyboarding", "Storyboarding", "Visual story planning for animation and video."],
        ["animatics", "Animatics", "Timed storyboard sequences for planning a production."],
      ],
    },
    {
      category: "illustration",
      label: "Digital Art & Illustration",
      image: "assets/forest-art.png",
      items: [
        ["character-design", "Character Design", "Original character concepts shaped around a clear brief."],
        ["original-character-commissions", "Original Character Commissions", "Personalized illustrations of your original characters."],
        ["anime-illustrations", "Anime Illustrations", "Stylized character art with expressive details."],
        ["digital-portraits", "Digital Portraits", "Custom digital portraits for personal display and gifts."],
        ["couple-illustrations", "Couple Illustrations", "Personalized artwork celebrating a shared story."],
        ["abstract-art", "Abstract Art", "Color, shape, and texture-led original compositions."],
        ["concept-art", "Concept Art", "Visual exploration for characters, settings, and ideas."],
        ["background-illustrations", "Background Illustrations", "Atmospheric environments for stories and digital projects."],
        ["comic-illustrations", "Comic Illustrations", "Illustrated panels and visual storytelling."],
        ["custom-profile-pictures", "Custom Profile Pictures", "A distinctive portrait prepared for online profiles."],
      ],
    },
    {
      category: "design",
      label: "Graphic & Editorial Design",
      image: "assets/figma-entrance.png",
      items: [
        ["logo-design", "Logo Design", "A considered visual mark developed from your brief."],
        ["poster-design", "Poster Design", "Clear, expressive posters for events and campaigns."],
        ["social-media-graphics", "Social Media Graphics", "Consistent graphics sized for your chosen platforms."],
        ["promotional-materials", "Promotional Materials", "Visual collateral for launches and announcements."],
        ["digital-invitations", "Digital Invitations", "Personalized digital invitations for special occasions."],
        ["book-cover-design", "Book Cover Design", "Cover artwork and layout developed for your publication."],
        ["magazine-layout", "Magazine Layout", "Page composition and editorial layout for print or screen."],
        ["brochure-design", "Brochure Design", "Structured layouts for clear, useful information."],
        ["brand-identity", "Brand Identity", "A coordinated visual system for a creative project or business."],
        ["editorial-illustration", "Editorial Illustration", "Custom illustrations created to accompany written content."],
      ],
    },
    {
      category: "video",
      label: "Video Editing",
      image: "assets/loxy abstract.gif",
      items: [
        ["cinematic-video-editing", "Cinematic Video Editing", "Story-focused editing with a cohesive visual rhythm."],
        ["short-reels", "Short Reels", "Concise vertical edits for social media."],
        ["promotional-videos", "Promotional Videos", "A clear, engaging video presentation for your project."],
        ["creative-montages", "Creative Montages", "Selected footage shaped into a short visual narrative."],
        ["color-grading", "Color Grading", "Color refinement to support a consistent mood."],
        ["motion-graphics", "Motion Graphics", "Animated graphic elements for video and digital content."],
        ["animated-introductions", "Animated Introductions", "Short animated opening sequences."],
        ["social-media-content", "Social Media Content", "Video edits prepared for agreed social formats."],
      ],
    },
  ];

  const allServices = serviceGroups.flatMap((group) =>
    group.items.map(([id, title, description]) => ({
      id,
      title,
      description,
      category: group.category,
      categoryLabel: group.label,
      image: group.image,
      photography: group.category === "photography",
    })),
  );
  const serviceById = new Map(allServices.map((service) => [service.id, service]));
  const grid = document.querySelector("#serviceGrid");
  const status = document.querySelector("#serviceCatalogStatus");
  const filter = document.querySelector("#serviceCategory");
  const services = window.portfolioFirebase;
  const commissionDialog = document.querySelector("#commissionDialog");
  const bookingDialog = document.querySelector("#bookingDialog");

  function makeText(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = value;
    return node;
  }

  function availabilityText(serviceRecord) {
    return serviceRecord && typeof serviceRecord.availability === "string"
      ? serviceRecord.availability
      : "Availability not configured";
  }

  function serviceIsRequestable(serviceRecord) {
    return Boolean(
      serviceRecord &&
        ["Commissions Open", "Limited Slots"].includes(serviceRecord.availability),
    );
  }

  function priceText(serviceRecord) {
    if (!Number.isInteger(serviceRecord?.startingPricePhp)) return "Request a Quote";
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
      maximumFractionDigits: 0,
    }).format(serviceRecord.startingPricePhp);
  }

  function buildCard(service, serviceRecord) {
    const card = document.createElement("article");
    card.className = "service-card";
    card.dataset.category = service.category;
    card.dataset.serviceId = service.id;

    const media = document.createElement("div");
    media.className = "service-card-media";
    const image = document.createElement("img");
    image.src = serviceRecord?.image || service.image;
    image.alt = `${service.title} portfolio sample`;
    image.loading = "lazy";
    image.decoding = "async";
    media.append(image);

    const content = document.createElement("div");
    content.className = "service-card-content";
    content.append(
      makeText("p", "service-category-label", service.categoryLabel),
      makeText("h3", "", serviceRecord?.title || service.title),
      makeText("p", "service-card-description", serviceRecord?.description || service.description),
    );

    const meta = document.createElement("div");
    meta.className = "service-meta";
    const price = document.createElement("span");
    price.append(
      makeText("strong", "", "Starting price"),
      document.createTextNode(priceText(serviceRecord)),
    );
    const delivery = document.createElement("span");
    delivery.append(
      makeText("strong", "", "Estimated delivery"),
      document.createTextNode(serviceRecord?.turnaround || "Set after project review"),
    );
    meta.append(price, delivery);

    const availability = makeText("span", "availability-status", availabilityText(serviceRecord));
    if (serviceRecord?.availability) availability.dataset.status = serviceRecord.availability;

    const details = document.createElement("details");
    const summary = makeText("summary", "", "View Details");
    summary.setAttribute("aria-label", `View details for ${service.title}`);
    details.append(
      summary,
      makeText(
        "p",
        "muted",
        "The final scope, usage, quotation, and delivery estimate are agreed with the studio before work begins.",
      ),
    );

    const actions = document.createElement("div");
    actions.className = "service-card-actions";
    const portfolio = document.createElement("a");
    portfolio.className = "outline";
    portfolio.href = "gallery.html";
    portfolio.textContent = "View Portfolio";
    actions.append(portfolio);

    const request = document.createElement("button");
    request.type = "button";
    request.className = "primary";
    request.disabled = !serviceIsRequestable(serviceRecord);
    if (service.photography) {
      request.textContent = "Book a Session";
      request.addEventListener("click", () => openDialog(bookingDialog, service));
    } else {
      request.textContent = "Request Commission";
      request.addEventListener("click", () => openDialog(commissionDialog, service));
    }
    actions.append(request);
    content.append(meta, availability, details, actions);
    card.append(media, content);
    return card;
  }

  function renderCatalog(serviceRecords) {
    if (!grid) return;
    const selectedCategory = filter?.value || "all";
    grid.replaceChildren();
    const visibleServices = allServices.filter(
      (service) => selectedCategory === "all" || service.category === selectedCategory,
    );
    for (const service of visibleServices) {
      grid.append(buildCard(service, serviceRecords.get(service.id)));
    }

    const cards = grid.querySelectorAll(".service-card");
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.08 },
      );
      cards.forEach((card) => observer.observe(card));
    } else {
      cards.forEach((card) => card.classList.add("is-visible"));
    }
  }

  function openDialog(dialog, service) {
    if (!dialog?.showModal) {
      setCatalogStatus("Your browser cannot open the request form. Please use the Contact page instead.", true);
      return;
    }
    const form = dialog.querySelector("form");
    form.elements.serviceId.value = service.id;
    form.elements.selectedService.value = service.title;
    const today = new Date().toISOString().slice(0, 10);
    const dateField = form.elements.date;
    if (dateField) dateField.min = today;
    const result = form.querySelector(".tracking-result");
    if (result) {
      result.hidden = true;
      result.replaceChildren();
    }
    const formStatus = form.querySelector(".form-status");
    if (formStatus) formStatus.textContent = "";
    dialog.showModal();
  }

  function setCatalogStatus(message, isError = false) {
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("error", isError);
  }

  async function callFunction(name, data) {
    if (!services?.functions) throw new Error("Firebase Functions is not available on this page.");
    const callable = services.functions.httpsCallable(name);
    const result = await callable(data);
    return result.data;
  }

  function setFormStatus(form, message, isError = false) {
    const target = form.querySelector(".form-status");
    if (!target) return;
    target.textContent = message;
    target.classList.toggle("error", isError);
  }

  function setFormBusy(form, busy) {
    const button = form.querySelector('button[type="submit"]');
    if (button) button.disabled = busy;
    form.setAttribute("aria-busy", String(busy));
  }

  function getReferenceUrls(rawValue) {
    return rawValue
      .split(/\r?\n/)
      .map((value) => value.trim())
      .filter(Boolean);
  }

  function attachCommissionForm() {
    const form = document.querySelector("#commissionForm");
    if (!form) return;
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const formData = new FormData(form);
      const payload = {
        serviceId: String(formData.get("serviceId") || ""),
        name: String(formData.get("name") || "").trim(),
        email: String(formData.get("email") || "").trim(),
        phone: String(formData.get("phone") || "").trim(),
        commissionCategory: String(formData.get("commissionCategory") || ""),
        artStyle: String(formData.get("artStyle") || "").trim(),
        animationDurationSeconds: String(formData.get("animationDurationSeconds") || ""),
        characterQuantity: String(formData.get("characterQuantity") || ""),
        backgroundComplexity: String(formData.get("backgroundComplexity") || "Not applicable"),
        description: String(formData.get("description") || "").trim(),
        referenceUrls: getReferenceUrls(String(formData.get("referenceUrls") || "")),
        deadline: String(formData.get("deadline") || ""),
        budget: String(formData.get("budget") || "").trim(),
        usage: String(formData.get("usage") || ""),
        instructions: String(formData.get("instructions") || "").trim(),
        acceptedTerms: formData.get("termsAccepted") === "on",
      };

      setFormBusy(form, true);
      setFormStatus(form, "Submitting your request…");
      try {
        const result = await callFunction("submitCommissionRequest", payload);
        const trackingUrl = new URL("services.html", location.href);
        trackingUrl.hash = `track=${encodeURIComponent(result.trackingToken)}`;
        const resultBox = form.querySelector(".tracking-result");
        resultBox.replaceChildren(
          makeText("p", "", "Request received. Save this private status link; it will not be emailed."),
        );
        const link = document.createElement("a");
        link.href = trackingUrl.href;
        link.textContent = "Open private status link";
        resultBox.append(link);
        resultBox.hidden = false;
        setFormStatus(form, `Request ${result.requestId} submitted for review.`);
        form.reset();
        form.elements.serviceId.value = payload.serviceId;
        form.elements.selectedService.value = serviceById.get(payload.serviceId)?.title || "";
      } catch (error) {
        console.error("Could not submit the commission request.", error);
        setFormStatus(form, "The request was not submitted. Please try again later or contact the studio.", true);
      } finally {
        setFormBusy(form, false);
      }
    });
  }

  function attachBookingForm() {
    const form = document.querySelector("#bookingForm");
    if (!form) return;
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const formData = new FormData(form);
      const payload = {
        serviceId: String(formData.get("serviceId") || ""),
        name: String(formData.get("name") || "").trim(),
        email: String(formData.get("email") || "").trim(),
        phone: String(formData.get("phone") || "").trim(),
        date: String(formData.get("date") || ""),
        time: String(formData.get("time") || ""),
        location: String(formData.get("location") || "").trim(),
        participants: Number(formData.get("participants")),
        budget: String(formData.get("budget") || "").trim(),
        specialRequests: String(formData.get("specialRequests") || "").trim(),
      };

      setFormBusy(form, true);
      setFormStatus(form, "Submitting your session request…");
      try {
        const result = await callFunction("submitPhotographyBooking", payload);
        setFormStatus(form, `Request ${result.requestId} submitted. The session is not confirmed until the studio approves it.`);
        form.reset();
        const service = serviceById.get(payload.serviceId);
        if (service) {
          form.elements.serviceId.value = service.id;
          form.elements.selectedService.value = service.title;
        }
      } catch (error) {
        console.error("Could not submit the photography booking request.", error);
        setFormStatus(form, "The request was not submitted. Please try again later or contact the studio.", true);
      } finally {
        setFormBusy(form, false);
      }
    });
  }

  function attachDialogControls() {
    document.querySelectorAll("[data-close-dialog]").forEach((button) => {
      button.addEventListener("click", () => button.closest("dialog")?.close());
    });
    document.querySelectorAll("dialog").forEach((dialog) => {
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close();
      });
    });
  }

  async function showTerms() {
    if (!services?.db) return;
    try {
      const snapshot = await services.db.collection("creativeSettings").doc("terms").get();
      if (!snapshot.exists) return;
      const data = snapshot.data();
      const root = document.querySelector("#commissionTerms");
      if (!root || typeof data.content !== "string") return;
      root.replaceChildren(
        makeText("strong", "", data.published ? "Commission terms" : "DRAFT — awaiting owner approval; not final terms."),
        makeText("p", "", data.content),
      );
    } catch (error) {
      console.error("Could not load the current commission terms.", error);
      const notice = document.querySelector("#commissionTermsStatus");
      if (notice) {
        notice.textContent = "The current terms could not be loaded. The draft shown above is not approved.";
      }
    }
  }

  async function showTrackingStatus() {
    const token = new URLSearchParams(location.hash.slice(1)).get("track");
    const panel = document.querySelector("#trackingPanel");
    const message = document.querySelector("#trackingStatus");
    if (!token || !panel || !message) return;
    panel.hidden = false;
    message.textContent = "Checking your private tracking link…";
    try {
      const result = await callFunction("getCommissionStatus", { trackingToken: token });
      message.textContent = `${result.status}${result.publicUpdate ? ` — ${result.publicUpdate}` : ""}`;
    } catch (error) {
      console.error("Could not retrieve the commission status.", error);
      message.textContent = "This status link could not be verified. Check that the entire private link was copied and has not expired.";
    }
  }

  filter?.addEventListener("change", () => renderCatalog(currentServiceRecords));
  let currentServiceRecords = new Map();
  renderCatalog(currentServiceRecords);
  if (services?.db) {
    services.db.collection("services")
      .where("published", "==", true)
      .onSnapshot(
        (snapshot) => {
          currentServiceRecords = new Map(
            snapshot.docs.map((doc) => [doc.id, doc.data()]),
          );
          renderCatalog(currentServiceRecords);
          setCatalogStatus(
            currentServiceRecords.size
              ? "Availability and prices are read from the published studio service list."
              : "The team has not published service availability yet. Please check back later.",
          );
        },
        (error) => {
          console.error("Could not load published services.", error);
          renderCatalog(currentServiceRecords);
          setCatalogStatus("Live availability could not be loaded. Requests are disabled until the catalog is available.", true);
        },
      );
  } else {
    renderCatalog(currentServiceRecords);
    setCatalogStatus("Firebase is unavailable. Live availability and request forms are disabled.", true);
  }

  attachCommissionForm();
  attachBookingForm();
  attachDialogControls();
  void showTerms();
  void showTrackingStatus();
})();
