const slides = [
  {
    title: "Alpine Serenity",
    category: "Mountain escapes",
    description:
      "Drift through high-altitude air and crisp morning light in a cinematic winter panorama.",
    image:
      "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1400&q=80",
  },
  {
    title: "Coastal Glow",
    category: "Ocean horizons",
    description:
      "A sunlit shoreline with textured waves, soft shadows, and a feeling of calm escape.",
    image:
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1400&q=80",
  },
  {
    title: "Urban Rhythm",
    category: "City energy",
    description:
      "A refined downtown vista celebrating structure, motion, and luminous evening light.",
    image:
      "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1400&q=80",
  },
  {
    title: "Desert Dream",
    category: "Golden horizons",
    description:
      "Warm dunes, glowing skies, and soft geometry come together in a timeless scene.",
    image:
      "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1400&q=80",
  },
  {
    title: "Forest Mist",
    category: "Nature calm",
    description:
      "Tall pines and drifting mist create an immersive, velvety woodland atmosphere.",
    image:
      "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1400&q=80",
  },
  {
    title: "Northern Lights",
    category: "Sky spectacle",
    description:
      "A breathtaking polar display of color, movement, and quiet wonder above the frost.",
    image:
      "https://images.unsplash.com/photo-1473448912268-2022ce9509d8?auto=format&fit=crop&w=1400&q=80",
  },
];

const displaySlides = [slides.at(-1), ...slides, slides[0]];

const state = {
  currentRealIndex: 0,
  currentDisplayIndex: 1,
  isTransitioning: false,
  autoplayTimer: null,
  autoplayEnabled: true,
  hoverPaused: false,
  isDarkMode: false,
  touchStartX: 0,
};

const elements = {
  track: document.getElementById("sliderTrack"),
  dots: document.getElementById("sliderDots"),
  thumbnails: document.getElementById("sliderThumbnails"),
  counter: document.getElementById("sliderCounter"),
  prevBtn: document.getElementById("prevBtn"),
  nextBtn: document.getElementById("nextBtn"),
  playPauseBtn: document.getElementById("playPauseBtn"),
  fullscreenBtn: document.getElementById("fullscreenBtn"),
  themeToggle: document.getElementById("themeToggle"),
  progressFill: document.getElementById("progressFill"),
  sliderCard: document.getElementById("sliderCard"),
};

function init() {
  renderSlides();
  renderDots();
  renderThumbnails();
  bindEvents();
  updateUI();
  startAutoplay();
  document.body.classList.add("page-ready");
}

function renderSlides() {
  const markup = displaySlides
    .map((slide, index) => {
      const isActive = index === state.currentDisplayIndex;
      const loadingMode = isActive ? "eager" : "lazy";

      return `
        <figure class="slide ${isActive ? "is-active" : ""}" data-display-index="${index}">
          <div class="image-shell">
            <img class="slide-image ${isActive ? "loaded" : ""}" src="${slide.image}" alt="${slide.title}" loading="${loadingMode}" decoding="async" />
            <div class="image-skeleton"></div>
          </div>
          <figcaption class="slide-content">
            <p class="eyebrow">${slide.category}</p>
            <h2>${slide.title}</h2>
            <p>${slide.description}</p>
            <a class="cta-btn" href="#">Learn More</a>
          </figcaption>
        </figure>
      `;
    })
    .join("");

  elements.track.innerHTML = markup;

  elements.track.querySelectorAll(".slide-image").forEach((img) => {
    img.addEventListener("load", () => {
      img.classList.add("loaded");
      const skeleton = img.parentElement?.querySelector(".image-skeleton");
      if (skeleton) {
        skeleton.classList.add("is-hidden");
      }
    });
  });
}

function renderDots() {
  elements.dots.innerHTML = slides
    .map(
      (_, index) => `
        <button
          class="dot ${index === state.currentRealIndex ? "is-active" : ""}"
          data-slide-index="${index}"
          aria-label="Go to slide ${index + 1}"
          aria-selected="${index === state.currentRealIndex}"
        ></button>
      `,
    )
    .join("");
}

function renderThumbnails() {
  elements.thumbnails.innerHTML = slides
    .map(
      (slide, index) => `
        <button class="thumb-btn ${index === state.currentRealIndex ? "is-active" : ""}" data-slide-index="${index}">
          <img src="${slide.image}" alt="" loading="lazy" />
          <span>${slide.title}</span>
        </button>
      `,
    )
    .join("");
}

function bindEvents() {
  elements.prevBtn.addEventListener("click", () =>
    goToSlide(state.currentRealIndex - 1),
  );
  elements.nextBtn.addEventListener("click", () =>
    goToSlide(state.currentRealIndex + 1),
  );

  elements.playPauseBtn.addEventListener("click", toggleAutoplay);
  elements.fullscreenBtn.addEventListener("click", toggleFullscreen);
  elements.themeToggle.addEventListener("click", toggleTheme);

  elements.dots.addEventListener("click", (event) => {
    const dot = event.target.closest(".dot");
    if (!dot) return;
    goToSlide(Number(dot.dataset.slideIndex));
  });

  elements.thumbnails.addEventListener("click", (event) => {
    const thumb = event.target.closest(".thumb-btn");
    if (!thumb) return;
    goToSlide(Number(thumb.dataset.slideIndex));
  });

  elements.sliderCard.addEventListener("mouseenter", pauseAutoplay);
  elements.sliderCard.addEventListener("mouseleave", () => {
    if (!state.hoverPaused) return;
    resumeAutoplay();
  });

  elements.sliderCard.addEventListener("keydown", handleKeydown);
  elements.sliderCard.addEventListener("touchstart", handleTouchStart, {
    passive: true,
  });
  elements.sliderCard.addEventListener("touchend", handleTouchEnd, {
    passive: true,
  });

  document.addEventListener("fullscreenchange", () => {
    elements.fullscreenBtn.innerHTML = document.fullscreenElement ? "⤡" : "⛶";
  });
}

function updateUI(options = {}) {
  const { skipTransition = false } = options;
  elements.track.style.transition = skipTransition
    ? "none"
    : "transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)";
  elements.track.style.transform = `translateX(-${state.currentDisplayIndex * 100}%)`;

  Array.from(elements.track.children).forEach((slide) => {
    const displayIndex = Number(slide.dataset.displayIndex);
    slide.classList.toggle(
      "is-active",
      displayIndex === state.currentDisplayIndex,
    );
  });

  renderDots();
  renderThumbnails();
  elements.counter.textContent = `${state.currentRealIndex + 1} / ${slides.length}`;
  elements.playPauseBtn.innerHTML = state.autoplayEnabled ? "⏸" : "▶";
  elements.playPauseBtn.setAttribute(
    "aria-label",
    state.autoplayEnabled ? "Pause autoplay" : "Resume autoplay",
  );
  elements.themeToggle.innerHTML = state.isDarkMode ? "☀️" : "🌙";
  elements.themeToggle.setAttribute(
    "aria-label",
    state.isDarkMode ? "Switch to light mode" : "Switch to dark mode",
  );

  if (state.autoplayEnabled && !state.hoverPaused) {
    restartProgressBar();
  } else {
    elements.progressFill.classList.remove("active");
    elements.progressFill.style.animationPlayState = "paused";
  }
}

function goToSlide(index) {
  if (state.isTransitioning) return;

  const normalizedIndex = (index + slides.length) % slides.length;
  const isWrappingForward =
    normalizedIndex === 0 && state.currentRealIndex === slides.length - 1;
  const isWrappingBackward =
    normalizedIndex === slides.length - 1 && state.currentRealIndex === 0;

  let targetDisplayIndex = normalizedIndex + 1;

  if (isWrappingForward) {
    targetDisplayIndex = displaySlides.length - 1;
  } else if (isWrappingBackward) {
    targetDisplayIndex = 0;
  }

  state.currentRealIndex = normalizedIndex;
  state.currentDisplayIndex = targetDisplayIndex;
  state.isTransitioning = true;
  updateUI();

  window.setTimeout(() => {
    if (isWrappingForward || isWrappingBackward) {
      state.currentDisplayIndex = normalizedIndex + 1;
      updateUI({ skipTransition: true });
    }
    state.isTransitioning = false;
  }, 500);
}

function startAutoplay() {
  if (!state.autoplayEnabled || state.hoverPaused) return;
  clearInterval(state.autoplayTimer);
  state.autoplayTimer = window.setInterval(() => {
    goToSlide(state.currentRealIndex + 1);
  }, 3000);
  restartProgressBar();
}

function stopAutoplay() {
  clearInterval(state.autoplayTimer);
  state.autoplayTimer = null;
  elements.progressFill.classList.remove("active");
  elements.progressFill.style.animationPlayState = "paused";
}

function toggleAutoplay() {
  state.autoplayEnabled = !state.autoplayEnabled;
  if (state.autoplayEnabled) {
    if (!state.hoverPaused) {
      startAutoplay();
    }
  } else {
    stopAutoplay();
  }
  updateUI();
}

function pauseAutoplay() {
  if (!state.autoplayEnabled) return;
  state.hoverPaused = true;
  stopAutoplay();
  elements.progressFill.style.animationPlayState = "paused";
}

function resumeAutoplay() {
  if (!state.autoplayEnabled) return;
  state.hoverPaused = false;
  startAutoplay();
}

function restartProgressBar() {
  elements.progressFill.classList.remove("active");
  void elements.progressFill.offsetWidth;
  elements.progressFill.classList.add("active");
  elements.progressFill.style.animationPlayState = "running";
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    elements.sliderCard.requestFullscreen().catch(() => {});
  } else {
    document.exitFullscreen();
  }
}

function toggleTheme() {
  state.isDarkMode = !state.isDarkMode;
  document.documentElement.classList.toggle("theme-dark", state.isDarkMode);
  updateUI();
}

function handleKeydown(event) {
  if (event.key === "ArrowRight") {
    event.preventDefault();
    goToSlide(state.currentRealIndex + 1);
  }

  if (event.key === "ArrowLeft") {
    event.preventDefault();
    goToSlide(state.currentRealIndex - 1);
  }
}

function handleTouchStart(event) {
  state.touchStartX = event.touches[0].clientX;
}

function handleTouchEnd(event) {
  const touchEndX = event.changedTouches[0].clientX;
  const deltaX = state.touchStartX - touchEndX;

  if (Math.abs(deltaX) < 50) return;

  if (deltaX > 0) {
    goToSlide(state.currentRealIndex + 1);
  } else {
    goToSlide(state.currentRealIndex - 1);
  }
}

init();
