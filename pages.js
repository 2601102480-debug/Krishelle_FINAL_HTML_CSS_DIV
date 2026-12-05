"use strict";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);
const on = (selector, event, handler) => {
  const element = $(selector);
  if (element) element.addEventListener(event, handler);
};

function clock() {
  const date = new Date();
  if ($("#clock")) $("#clock").textContent = date.toLocaleTimeString();
  if ($("#date")) $("#date").textContent = date.toLocaleDateString();
  if ($("#year")) $("#year").textContent = date.getFullYear();
}

clock();
setInterval(clock, 1000);

// Entrance, theme, and contact form
on("#boxToggle", "click", () => {
  const box = $("#boxNote");
  box.hidden = !box.hidden;
  $("#boxToggle").setAttribute("aria-expanded", String(!box.hidden));

  const parcel = $(".parcel");
  if (parcel) parcel.textContent = box.hidden ? "📦" : "🎁";
});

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
  ["Little Garden", "A cozy interactive planting game.", "🌻", "garden.html"],
  ["PawtrolHope", "Animal rescue website concept.", "🐈", "contacts.html"],
  ["Fox & Ink", "Illustrations and animations.", "🦊", "gallery.html"],
];
let projectIndex = 0;

function drawProject() {
  if (!$("#projectTitle")) return;

  const project = projects[projectIndex];
  $("#projectTitle").textContent = project[0];
  $("#projectDesc").textContent = project[1];
  $("#projectArt").textContent = project[2];
  $("#projectLink").href = project[3];
  $("#projectCount").textContent = `0${projectIndex + 1} / 03`;
}

on("#prevProject", "click", () => {
  projectIndex = (projectIndex + 2) % 3;
  drawProject();
});

on("#nextProject", "click", () => {
  projectIndex = (projectIndex + 1) % 3;
  drawProject();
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
