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
      ["Namocatcat", "Background Design", firstInstrumentsUrl],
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

  const categoryLink = $("#projectCategoryLink");
  if (project.categoryLink) {
    categoryLink.href = project.categoryLink;
    categoryLink.hidden = false;
  } else {
    categoryLink.removeAttribute("href");
    categoryLink.hidden = true;
  }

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
  for (const [name, role, href] of project.credits || []) {
    const term = document.createElement("dt");
    const detail = document.createElement("dd");
    term.textContent = name;
    detail.textContent = role;
    if (href) {
      const link = document.createElement("a");
      link.href = href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Explore project ↗";
      detail.append(document.createElement("br"), link);
    }
    creditsList.append(term, detail);
  }
  credits.hidden = !project.credits;

  const link = $("#projectLink");
  if (project.link) {
    link.href = project.link;
    link.hidden = false;
  } else {
    link.removeAttribute("href");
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

// Gallery filters and locally stored artwork
const initialArt = [
  ["Fox & Ink", "illustration", "assets/forest-art.png"],
  ["Figma Entrance", "photography", "assets/figma-entrance.png"],
  ["Fox animation", "animation", ""],
];
let art;

try {
  art = [
    ...initialArt,
    ...JSON.parse(localStorage.getItem("kg-artworks") || "[]"),
  ];
} catch {
  art = [...initialArt];
}

let filter = "all";

function renderGallery() {
  if (!$("#galleryGrid")) return;
  $("#galleryGrid").replaceChildren();

  art
    .filter((item) => filter === "all" || item[1] === filter)
    .forEach((item) => {
      const card = document.createElement("article");
      card.className = "gallery-card";

      if (item[2] && /^(assets\/|https:\/\/)/.test(item[2])) {
        const image = document.createElement("img");
        image.src = item[2];
        image.alt = item[0];
        card.append(image);
      } else {
        const placeholder = document.createElement("div");
        placeholder.className = "gallery-placeholder";
        placeholder.textContent = "🦊";
        card.append(placeholder);
      }

      const label = document.createElement("p");
      label.textContent = item[0] + " · " + item[1];
      card.append(label);
      $("#galleryGrid").append(card);
    });
}

$$(".filter").forEach((button) =>
  button.addEventListener("click", () => {
    filter = button.dataset.filter;
    $$(".filter").forEach((item) =>
      item.classList.toggle("active", item === button),
    );
    renderGallery();
  }),
);

renderGallery();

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
