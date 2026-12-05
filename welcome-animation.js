"use strict";

(() => {
  const showcase = document.querySelector(".wp-showcase");
  if (!showcase) return;

  const buttons = [...showcase.querySelectorAll("[data-product]")];
  const slides = [...showcase.querySelectorAll(".wp-slide")];
  const themeButton = document.getElementById("themeBtn");
  let mode = "day";
  let timer;

  function isNightMode() {
    return (
      document.body.classList.contains("night") ||
      document.body.classList.contains("dark-mode")
    );
  }

  function selectProduct(next) {
    if (next === mode) return;
    clearTimeout(timer);

    slides.forEach((slide) => {
      const active = slide.classList.contains(`wp-${next}`);
      const leaving = slide.classList.contains(`wp-${mode}`);
      slide.classList.toggle("is-active", active);
      slide.classList.toggle("is-leaving", leaving);
      slide.setAttribute("aria-hidden", String(!active));
    });

    mode = next;
    showcase.dataset.mode = mode;

    buttons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.product === mode));
    });

    timer = setTimeout(() => {
      slides.forEach((slide) => slide.classList.remove("is-leaving"));
    }, 1600);
  }

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const selectedProduct = button.dataset.product;
      const night = selectedProduct === "night";

      if (themeButton && isNightMode() !== night) {
        themeButton.click();
      }

      selectProduct(selectedProduct);
    });
  });

  const themeObserver = new MutationObserver(() => {
    selectProduct(isNightMode() ? "night" : "day");
  });

  themeObserver.observe(document.body, {
    attributes: true,
    attributeFilter: ["class"],
  });

  if (isNightMode()) {
    selectProduct("night");
  }

  document.querySelectorAll(".wp-flowers").forEach((layer) => {
    for (let i = 0; i < 12; i += 1) {
      const flower = document.createElement("img");
      flower.src = "assets/flower.png";
      flower.alt = "";
      flower.className = "wp-flower";
      flower.style.setProperty("--x", `${Math.random() * 100}%`);
      flower.style.setProperty("--size", `${18 + Math.random() * 34}px`);
      flower.style.setProperty("--time", `${9 + Math.random() * 10}s`);
      flower.style.setProperty("--delay", `${-Math.random() * 18}s`);
      flower.style.setProperty("--drift", `${Math.random() * 160 - 80}px`);
      layer.appendChild(flower);
    }
  });

  const downArrow = document.querySelector(
    '.round-down[href="#website-samples"], .round-down[href="#product-showcase"]',
  );
  if (downArrow) {
    downArrow.addEventListener("click", (event) => {
      const target = document.querySelector(downArrow.getAttribute("href"));
      if (!target) return;
      event.preventDefault();
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      target.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start",
      });
    });
  }

  showcase.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      buttons.find((button) => button.dataset.product === "day")?.click();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      buttons.find((button) => button.dataset.product === "night")?.click();
    }
  });

  let startX = 0;
  let startY = 0;

  showcase.addEventListener(
    "touchstart",
    (event) => {
      startX = event.touches[0].clientX;
      startY = event.touches[0].clientY;
    },
    { passive: true },
  );

  showcase.addEventListener(
    "touchend",
    (event) => {
      const endX = event.changedTouches[0].clientX;
      const endY = event.changedTouches[0].clientY;
      const distanceX = startX - endX;
      const distanceY = startY - endY;

      if (Math.abs(distanceX) > Math.abs(distanceY)) {
        const product = distanceX > 60 ? "night" : distanceX < -60 ? "day" : null;
        if (product) {
          buttons.find((button) => button.dataset.product === product)?.click();
        }
      }
    },
    { passive: true },
  );
})();

(() => {
  if (!document.body.classList.contains("welcome-page")) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const animatedElements = document.querySelectorAll(
    ".ws-fade, .ws-from-left, .ws-from-right",
  );

  if ("IntersectionObserver" in window && !reducedMotion.matches) {
    document.body.classList.add("ws-motion-ready");

    const scrollObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle("ws-visible", entry.isIntersecting);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -20px 0px" },
    );

    animatedElements.forEach((element) => scrollObserver.observe(element));
  } else {
    animatedElements.forEach((element) => element.classList.add("ws-visible"));
  }

  document.querySelectorAll(".ws-down-arrow").forEach((arrow) => {
    arrow.addEventListener("click", (event) => {
      const target = document.querySelector(arrow.getAttribute("href"));
      if (!target) return;

      event.preventDefault();
      target.scrollIntoView({
        behavior: reducedMotion.matches ? "auto" : "smooth",
        block: "start",
      });
    });
  });

  const loxyVideo = document.getElementById("wsLoxyVideo");
  if (loxyVideo && "IntersectionObserver" in window) {
    let manuallyPaused = false;
    let observerPaused = false;
    let visible = false;

    loxyVideo.addEventListener("pause", () => {
      if (!observerPaused && visible) manuallyPaused = true;
      observerPaused = false;
    });

    loxyVideo.addEventListener("play", () => {
      manuallyPaused = false;
    });

    const videoObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          visible = entry.isIntersecting && entry.intersectionRatio >= 0.45;

          if (visible && !reducedMotion.matches && !manuallyPaused) {
            loxyVideo.muted = true;
            loxyVideo.play().catch((error) => {
              if (error.name !== "NotAllowedError") {
                console.error("Could not autoplay the advertisement video.", error);
              }
            });
          } else if (!visible && !loxyVideo.paused) {
            observerPaused = true;
            loxyVideo.pause();
          }
        });
      },
      { threshold: [0, 0.45] },
    );

    videoObserver.observe(loxyVideo);
  }
})();
