"use strict";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);
const on = (selector, event, handler) => {
  const element = $(selector);
  if (element) element.addEventListener(event, handler);
};
const firstInstrumentsUrl =
  "https://creativestudio-thefirstinstrument.netlify.app";

function clock() {
  const date = new Date();
  if ($("#clock")) $("#clock").textContent = date.toLocaleTimeString();
  if ($("#date")) $("#date").textContent = date.toLocaleDateString();
  if ($("#year")) $("#year").textContent = date.getFullYear();
}

clock();
setInterval(clock, 1000);

// Entrance, theme, and contact form
on("#themeBtn", "click", () => {
  document.body.classList.toggle("night");
  $("#themeBtn").textContent = document.body.classList.contains("night")
    ? "☀"
    : "☾";
});

function copy(value) {
  if (navigator.clipboard) {
    navigator.clipboard
      .writeText(value)
      .then(() => alert("Copied"))
      .catch(() => prompt("Copy:", value));
  } else {
    prompt("Copy:", value);
  }
}

on("#copyDiscord", "click", () => copy("istingkols172"));
on("#copyGcash", "click", () => copy("09350973712"));

// Staff access request and sign-in are handled by firebase-workflows.js.
on("#showLogin", "click", () => {
  if ($("#loginForm")) $("#loginForm").hidden = false;
  if ($("#requestForm")) $("#requestForm").hidden = true;
});

on("#showRequest", "click", () => {
  if ($("#loginForm")) $("#loginForm").hidden = true;
  if ($("#requestForm")) $("#requestForm").hidden = false;
});

// Project carousel
const projects = [
  {
    title: "Advertisement Campaign",
    description:
      "A dynamic advertisement campaign for a new product launch. Combining original 2D illustrations, motion graphics, and creative video editing, our studio transforms artistic concepts into engaging promotional content that brings products and brands to life.",
    image: "assets/Advertisement video.png",
    tools: ["Canva", "CapCut", "Krita", "ibisPaint", "Alight Motion"],
    link: "welcome.html",
  },
  {
    title: "Animation & Art Reels",
    description:
      "A collection of original digital illustrations, character designs, and 2D animations that showcase our artistic imagination, creative expression, and visual storytelling skills. From initial sketches to animated compositions, we bring our ideas to life through art and motion.",
    image: "assets/Animation reels.png",
    tools: ["ibisPaint", "Krita", "Alight Motion"],
    category: "Digital Illustration · 2D Animation · Creative Reels",
    categoryLink: `${firstInstrumentsUrl}/reels`,
  },
  {
    title: "The First Instruments",
    subtitle: "An Original Philippine Mythological Animated Folktale",
    description:
      "An original animated folktale inspired by the Bakunawa of Visayan mythology. The story follows Denisia, a young village girl whose beautiful singing voice awakens an ancient serpent that steals the voices of her community and gradually devours the moon. Through creativity, rhythm, and unity, the villagers discover their first musical instruments and restore hope to their village.",
    image: "assets/the first instrument.png",
    externalLink: firstInstrumentsUrl,
    link: firstInstrumentsUrl,
    information: [
      ["Genre", "Mythological Folktale"],
      ["Animation Style", "Illustrated Pop-up Storybook"],
      ["Duration", "Approximately 3 minutes"],
      ["Number of Scenes", "8"],
      ["Themes", "Philippine Culture, Community, Hope, Music, and Mythology"],
      ["Academic Project", "IT113 – IT Fundamentals"],
      ["Institution", "Bukidnon State University"],
    ],
    leader: "Cariño",
    credits: [
      ["Cariño", "Storyboard"],
      ["Murillo", "Story Script"],
      ["Ortaliz", "Key Animator and Music/SFX"],
      ["Rosalejos", "Character Design"],
      ["Gayumane", "Character Design and Music/SFX"],
      ["Asares", "Background Design"],
      ["Acham", "Background and Object Design"],
      ["Namocatcat", "Background Design"],
    ],
  },
];
let projectIndex = 0;

function drawProject(animate = false) {
  const article = $("#project1");
  if (!article) return;

  const project = projects[projectIndex];
  const image = $("#projectImage");
  const imageLink = $("#projectImageLink");
  if (image) {
    image.hidden = !project.image;
    if (project.image) {
      image.src = project.image;
      image.alt = `${project.title} project artwork`;
    }
  }
  if (imageLink) {
    imageLink.hidden = !project.externalLink;
    if (project.externalLink) {
      imageLink.href = project.externalLink;
    } else {
      imageLink.removeAttribute("href");
    }
  }
  $("#projectTitle").textContent = project.title;
  $("#projectCount").textContent = `0${projectIndex + 1} / 03`;
  $("#projectDesc").textContent = project.description;

  const subtitle = $("#projectSubtitle");
  subtitle.textContent = project.subtitle || "";
  subtitle.hidden = !project.subtitle;

  const tools = $("#projectTools");
  tools.replaceChildren(
    ...(project.tools || []).map((tool) => {
      const label = document.createElement("li");
      label.textContent = tool;
      return label;
    }),
  );
  tools.hidden = !project.tools;

  const category = $("#projectCategory");
  category.textContent = project.category || "";
  category.hidden = !project.category;

  const information = $("#projectInformation");
  const informationList = $("#projectInformationList");
  informationList.replaceChildren();
  for (const [label, value] of project.information || []) {
    const term = document.createElement("dt");
    const detail = document.createElement("dd");
    term.textContent = label;
    detail.textContent = value;
    informationList.append(term, detail);
  }
  information.hidden = !project.information;

  const credits = $("#projectCredits");
  const leader = $("#projectLeader");
  const creditsList = $("#projectCreditsList");
  leader.textContent = project.leader ? `Group Leader: ${project.leader}` : "";
  creditsList.replaceChildren();
  for (const [name, role] of project.credits || []) {
    const term = document.createElement("dt");
    const detail = document.createElement("dd");
    term.textContent = name;
    detail.textContent = role;
    creditsList.append(term, detail);
  }
  credits.hidden = !project.credits;

  const link = $("#projectLink");
  const projectUrl = project.link || project.categoryLink;
  if (projectUrl) {
    link.href = projectUrl;
    if (/^https:\/\//.test(projectUrl)) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    } else {
      link.removeAttribute("target");
      link.removeAttribute("rel");
    }
    link.hidden = false;
  } else {
    link.removeAttribute("href");
    link.removeAttribute("target");
    link.removeAttribute("rel");
    link.hidden = true;
  }

  if (animate) {
    article.classList.remove("project-switching");
    requestAnimationFrame(() => article.classList.add("project-switching"));
  }
}

on("#prevProject", "click", () => {
  projectIndex = (projectIndex + projects.length - 1) % projects.length;
  drawProject(true);
});

on("#nextProject", "click", () => {
  projectIndex = (projectIndex + 1) % projects.length;
  drawProject(true);
});

drawProject();

// Gallery categories and locally stored artwork
const illustrationFiles = [
  "Untitled1_20240204010339.png",
  "Untitled8_20261006181409.png",
  "Untitled13.png",
  "Untitled19_20230607012143.png",
  "Untitled21.png",
  "Untitled22_20261129042945.png",
  "Untitled24_20230611214628.png",
  "Untitled30_20241103021131.jpg",
  "Untitled31_20261018121253.png",
  "Untitled31_20261018124842.png",
  "Untitled33_20261019205250.png",
  "Untitled35_20261021025207.png",
  "Untitled39_20241126083656.jpg",
  "Untitled41_20230918005314.png",
  "Untitled41_20261031090729.png",
  "Untitled42_20261102132532.png",
  "Untitled55_20261204170335.png",
  "Untitled55_20261204171339.png",
  "Untitled56_20261205063129.png",
  "received_1091975236556186.jpg",
  "Oceana_20250914153333.jpg",
  "IMG_1655.jpg",
  "IMG_2352.jpg",
  "IMG_4931.jpg",
  "IMG_5073.jpg",
  "IMG_5206.jpg",
  "IMG_5398.jpg",
  "IMG_6675.jpg",
  "IMG_7088.jpg",
  "IMG_9564.jpg",
  "IMG_20230423_141528_723.jpg",
  "Dragon_avatar2.png",
  "Emerald Flame Marble Waves.png",
  "Art illustration 1.png",
  "Art illustration 2.png",
  "Art illustration 3.png",
  "k n m2.png",
  "pawtrol cat.jpg",
  "The boy is mine poster final1.png",
  "orange1.png",
  "matcha.png",
  "loxy paint.png",
  "Logo 2 creative studio.png",
  "Leaves 1.png",
  "Leaves 2.png",
  "juice.png",
  "Girl fretty.jpg",
  "half Orange.png",
  "flower.png",
  "Beige Minimalist Ad Campaign Creative Brief Presentation (1).png",
  "Beige Minimalist Ad Campaign Creative Brief Presentation (2).png",
  "Beige Minimalist Ad Campaign Creative Brief Presentation (3).png",
  "Beige Minimalist Ad Campaign Creative Brief Presentation.png",
  "cat.png",
  "1.png",
  "IMG_20261018_101123.jpg",
  "IMG_20261114_180930.jpg",
  "IMG_20261114_180930(1).jpg",
];
const animationFiles = [
  "Untitled8.mp4",
  "Untitled12.mp4",
  "Untitled13_Restored.mp4",
  "Untitled33 (2).mp4",
  "Dragon scene 4 video animation.mp4",
  "my animation girll2.gif",
  "mommy marleth mini.gif",
  "loxy abstract.gif",
  "logo loxy.gif",
  "krishelle and mami marleth.gif",
  "girl animation.gif",
  "cute fox2.gif",
];
const photographyFiles = [
  "IMG_20260419_183847.jpg",
  "IMG_20260502_161045.jpg",
  "IMG_20260502_161056.jpg",
  "IMG_20260502_161102.jpg",
  "IMG_20260502_161105.jpg",
  "IMG_20260502_161116.jpg",
  "IMG_20260502_161135.jpg",
  "IMG_20260502_162444.jpg",
  "IMG_20260502_164732.jpg",
  "IMG_20260502_164739.jpg",
  "IMG_20260510_172103.jpg",
  "IMG_20260510_172223.jpg",
  "IMG_20260510_172323.jpg",
  "IMG_20260510_172700.jpg",
  "IMG_20260518_161955.jpg",
  "IMG_20260528_160144.jpg",
  "IMG_20260528_160345.jpg",
  "IMG_20260609_055804.jpg",
  "IMG_20260807_185222.jpg",
  "IMG_20260807_185230.jpg",
  "IMG_20260807_185751.jpg",
  "IMG_20260811_174732.jpg",
];
const galleryCategoryLabels = {
  illustration: "Illustration",
  photography: "Photography",
  animation: "Animation",
};
const makeGalleryItems = (files, category, label) =>
  files.map((file, index) => ({
    title: `${label} ${String(index + 1).padStart(2, "0")}`,
    category,
    src: `assets/${file}`,
  }));
const initialArt = [
  { title: "Fox & Ink", category: "illustration", src: "assets/forest-art.png" },
  { title: "Figma Entrance", category: "photography", src: "assets/figma-entrance.png" },
  { title: "Fox animation", category: "animation", src: "" },
];
let locallyStoredArt = [];

try {
  const savedArt = JSON.parse(localStorage.getItem("kg-artworks") || "[]");
  if (!Array.isArray(savedArt)) {
    throw new TypeError("Saved gallery artwork must be an array.");
  }
  locallyStoredArt = savedArt
    .filter(
      (item) =>
        Array.isArray(item) &&
        typeof item[0] === "string" &&
        ["illustration", "photography", "animation"].includes(item[1]) &&
        typeof item[2] === "string" &&
        (item[2] === "" || /^(assets\/|https:\/\/)/.test(item[2])),
    )
    .map(([title, category, src]) => ({ title, category, src }));
} catch (error) {
  console.error("Could not load locally stored gallery artwork.", error);
}

const galleryAssetItems = [
  ...makeGalleryItems(illustrationFiles, "illustration", "Digital artwork"),
  ...makeGalleryItems(animationFiles, "animation", "Animation"),
  ...makeGalleryItems(photographyFiles, "photography", "Photo"),
];
const gallerySources = new Set();
const galleryArt = [
  ...initialArt,
  ...galleryAssetItems,
  ...locallyStoredArt,
].filter((item) => {
  const key = item.src || `${item.category}:${item.title}`;
  if (gallerySources.has(key)) return false;
  gallerySources.add(key);
  return true;
});

const galleryGrid = $("#galleryGrid");
if (galleryGrid) {
  const galleryLightbox = $("#galleryLightbox");
  const galleryLightboxImage = $("#galleryLightboxImage");
  const galleryLightboxVideo = $("#galleryLightboxVideo");
  const galleryLightboxTitle = $("#galleryLightboxTitle");
  const galleryLightboxCategory = $("#galleryLightboxCategory");
  const galleryLightboxCount = $("#galleryLightboxCount");
  const galleryLightboxPrev = $("#galleryLightboxPrev");
  const galleryLightboxNext = $("#galleryLightboxNext");
  const galleryFilterButtons = Array.from($$(".filter"));
  const validGalleryFilters = ["all", ...Object.keys(galleryCategoryLabels)];
  let galleryFilter = "all";
  let visibleGalleryArt = [];
  let currentGalleryIndex = 0;
  let galleryTransitionTimer;
  let galleryCloseTimer;
  let galleryRevealObserver;

  function pauseLightboxVideo() {
    galleryLightboxVideo.pause();
    galleryLightboxVideo.removeAttribute("src");
    galleryLightboxVideo.load();
  }

  function setLightboxArtwork() {
    const item = visibleGalleryArt[currentGalleryIndex];
    if (!item) return;

    galleryLightboxTitle.textContent = item.title;
    galleryLightboxCategory.textContent = galleryCategoryLabels[item.category];
    galleryLightboxCount.textContent = `${currentGalleryIndex + 1} / ${visibleGalleryArt.length}`;
    galleryLightboxPrev.disabled = visibleGalleryArt.length < 2;
    galleryLightboxNext.disabled = visibleGalleryArt.length < 2;
    pauseLightboxVideo();

    if (/\.mp4$/i.test(item.src)) {
      galleryLightboxImage.hidden = true;
      galleryLightboxImage.removeAttribute("src");
      galleryLightboxVideo.src = item.src;
      galleryLightboxVideo.hidden = false;
      galleryLightboxVideo.load();
    } else {
      galleryLightboxVideo.hidden = true;
      galleryLightboxImage.src = item.src;
      galleryLightboxImage.alt = item.title;
      galleryLightboxImage.hidden = false;
    }
  }

  function openLightbox(item) {
    currentGalleryIndex = visibleGalleryArt.indexOf(item);
    if (currentGalleryIndex < 0) return;
    setLightboxArtwork();
    galleryLightbox.showModal();
    $("#galleryLightboxClose").focus();
  }

  function closeLightbox() {
    if (!galleryLightbox.open || galleryLightbox.dataset.closing === "true") {
      return;
    }
    galleryLightbox.dataset.closing = "true";
    galleryLightbox.classList.add("is-closing");
    galleryCloseTimer = window.setTimeout(() => galleryLightbox.close(), 160);
  }

  function moveLightboxArtwork(direction) {
    if (visibleGalleryArt.length < 2) return;
    currentGalleryIndex =
      (currentGalleryIndex + direction + visibleGalleryArt.length) %
      visibleGalleryArt.length;
    setLightboxArtwork();
  }

  function renderGallery() {
    galleryRevealObserver?.disconnect();
    galleryGrid.replaceChildren();
    visibleGalleryArt = galleryArt.filter(
      (item) => galleryFilter === "all" || item.category === galleryFilter,
    );

    for (const item of visibleGalleryArt) {
      const card = document.createElement("article");
      card.className = "gallery-card";
      card.dataset.category = item.category;

      const media = document.createElement("div");
      media.className = "gallery-card-media";
      const category = document.createElement("span");
      category.className = "gallery-category-chip";
      category.textContent = galleryCategoryLabels[item.category];
      media.append(category);

      if (/\.mp4$/i.test(item.src)) {
        const video = document.createElement("video");
        video.src = item.src;
        video.controls = true;
        video.playsInline = true;
        video.preload = "none";
        video.setAttribute("aria-label", `${item.title} video`);
        media.append(video);

        const preview = document.createElement("button");
        preview.type = "button";
        preview.className = "gallery-video-preview";
        preview.textContent = "View Artwork ↗";
        preview.setAttribute("aria-label", `Open ${item.title} in fullscreen preview`);
        preview.addEventListener("click", () => openLightbox(item));
        media.append(preview);
      } else if (item.src) {
        const trigger = document.createElement("button");
        trigger.type = "button";
        trigger.className = "gallery-artwork-trigger";
        trigger.setAttribute("aria-label", `View ${item.title}`);
        const image = document.createElement("img");
        image.src = item.src;
        image.alt = item.title;
        image.loading = "lazy";
        image.decoding = "async";
        trigger.append(image);
        trigger.addEventListener("click", () => openLightbox(item));
        media.append(trigger);
      } else {
        const placeholder = document.createElement("div");
        placeholder.className = "gallery-placeholder";
        placeholder.textContent = "🦊";
        media.append(placeholder);
      }

      const caption = document.createElement("div");
      caption.className = "gallery-card-caption";
      const title = document.createElement("h3");
      title.textContent = item.title;
      caption.append(title);
      card.append(media, caption);
      galleryGrid.append(card);
    }

    const cards = galleryGrid.querySelectorAll(".gallery-card");
    if ("IntersectionObserver" in window) {
      galleryRevealObserver = new IntersectionObserver(
        (entries, observer) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.06 },
      );
      cards.forEach((card) => galleryRevealObserver.observe(card));
    } else {
      cards.forEach((card) => card.classList.add("is-visible"));
    }
  }

  function activateGalleryFilter(nextFilter, animate = true) {
    if (!validGalleryFilters.includes(nextFilter)) return;
    galleryFilter = nextFilter;
    galleryFilterButtons.forEach((button) => {
      const active = button.dataset.filter === galleryFilter;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });

    if (animate) {
      window.clearTimeout(galleryTransitionTimer);
      galleryGrid.classList.add("is-changing");
      galleryTransitionTimer = window.setTimeout(() => {
        renderGallery();
        window.requestAnimationFrame(() =>
          window.requestAnimationFrame(() =>
            galleryGrid.classList.remove("is-changing"),
          ),
        );
      }, 120);
    } else {
      renderGallery();
    }

    if (galleryLightbox.open) closeLightbox();
  }

  galleryFilterButtons.forEach((button) =>
    button.addEventListener("click", () =>
      activateGalleryFilter(button.dataset.filter),
    ),
  );
  galleryLightboxPrev.addEventListener("click", () =>
    moveLightboxArtwork(-1),
  );
  galleryLightboxNext.addEventListener("click", () =>
    moveLightboxArtwork(1),
  );
  $("#galleryLightboxClose").addEventListener("click", () =>
    closeLightbox(),
  );
  galleryLightbox.addEventListener("click", (event) => {
    if (event.target === galleryLightbox) closeLightbox();
  });
  galleryLightbox.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeLightbox();
  });
  galleryLightbox.addEventListener("close", () => {
    window.clearTimeout(galleryCloseTimer);
    galleryLightbox.classList.remove("is-closing");
    delete galleryLightbox.dataset.closing;
    pauseLightboxVideo();
  });
  document.addEventListener("keydown", (event) => {
    if (!galleryLightbox.open || galleryLightbox.dataset.closing === "true") {
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveLightboxArtwork(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      moveLightboxArtwork(1);
    }
  });
  document.addEventListener(
    "play",
    (event) => {
      if (
        event.target.tagName !== "VIDEO" ||
        !event.target.closest(".gallery-page")
      ) {
        return;
      }
      galleryGrid.querySelectorAll("video").forEach((video) => {
        if (video !== event.target) video.pause();
      });
      if (event.target !== galleryLightboxVideo) pauseLightboxVideo();
    },
    true,
  );

  const requestedGalleryFilter = new URLSearchParams(location.search).get(
    "category",
  );
  activateGalleryFilter(
    validGalleryFilters.includes(requestedGalleryFilter)
      ? requestedGalleryFilter
      : "all",
    false,
  );
}

// Dashboard access and sign-out are handled by firebase-workflows.js.
on("#returnSite", "click", () => (location.href = "home.html"));

// Browser-only gallery editor: data stays on this device; never represents real server access.
function customArt() {
  try {
    return JSON.parse(localStorage.getItem("kg-artworks") || "[]");
  } catch {
    return [];
  }
}

function renderManage() {
  const root = $("#manageGallery");
  if (!root) return;

  root.replaceChildren();
  customArt().forEach((item, index) => {
    const line = document.createElement("div");
    line.className = "manage-item";

    const title = document.createElement("span");
    title.textContent = item[0] + " (" + item[1] + ")";

    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Remove";
    remove.addEventListener("click", () => {
      const items = customArt();
      items.splice(index, 1);
      localStorage.setItem("kg-artworks", JSON.stringify(items));
      renderManage();
    });

    line.append(title, remove);
    root.append(line);
  });
}

on("#addArtForm", "submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.target);
  const title = String(data.get("title") || "").trim();
  const category = String(data.get("category") || "");
  const url = String(data.get("url") || "").trim();

  if (
    !title ||
    !["illustration", "photography", "animation"].includes(category) ||
    !/^(assets\/[a-zA-Z0-9_.\/-]+|https:\/\/[^\s]+)$/.test(url)
  ) {
    alert(
      "Use a title, valid category, and assets/filename.gif or an https:// image URL.",
    );
    return;
  }

  const items = customArt();
  items.push([title, category, url]);
  localStorage.setItem("kg-artworks", JSON.stringify(items));
  event.target.reset();
  renderManage();
  alert(
    "Saved in this browser only. Open gallery.html on the same browser to see it.",
  );
});

renderManage();

// Keyboard shortcuts for project slides.
if ($("#projectTitle")) {
  document.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") $("#prevProject")?.click();
    if (event.key === "ArrowRight") $("#nextProject")?.click();
  });
}
