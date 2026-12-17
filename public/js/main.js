// Global Mobile Slide-over Drawer functions
function openMobileMenu() {
  const mobileMenu = document.getElementById("mobile-menu");
  const mobileBackdrop = document.getElementById("mobile-backdrop");
  if (mobileMenu && mobileBackdrop) {
    mobileMenu.classList.add("is-open");
    mobileBackdrop.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }
}

function closeMobileMenu() {
  const mobileMenu = document.getElementById("mobile-menu");
  const mobileBackdrop = document.getElementById("mobile-backdrop");
  if (mobileMenu && mobileBackdrop) {
    mobileMenu.classList.remove("is-open");
    mobileBackdrop.classList.remove("is-open");
    document.body.style.overflow = "";
  }
}

function attachHeaderScroll() {
  if (typeof window.initHeaderScroll === "function") {
    window.initHeaderScroll();
    return;
  }
  const header = document.getElementById("main-header");
  if (!header) return;
  const handleScroll = () => {
    const y = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
    if (y > 15) {
      header.classList.add("is-scrolled");
    } else {
      header.classList.remove("is-scrolled");
    }
  };
  window.removeEventListener("scroll", handleScroll);
  window.addEventListener("scroll", handleScroll, { passive: true });
  handleScroll();
}

// Attach immediately if header is already in the DOM
if (document.getElementById("main-header")) {
  attachHeaderScroll();
}

document.addEventListener("layout:ready", () => {
  attachHeaderScroll();
});

document.addEventListener("DOMContentLoaded", () => {
  attachHeaderScroll();
});

document.addEventListener("layout:ready", () => {

  // Mobile drawer trigger bindings
  const mobileToggle = document.getElementById("mobile-menu-toggle");
  if (mobileToggle) {
    mobileToggle.addEventListener("click", (e) => {
      e.preventDefault();
      openMobileMenu();
    });
  }

  const mobileCloseBtn = document.getElementById("mobile-menu-close-btn");
  if (mobileCloseBtn) {
    mobileCloseBtn.addEventListener("click", (e) => {
      e.preventDefault();
      closeMobileMenu();
    });
  }

  const mobileBackdrop = document.getElementById("mobile-backdrop");
  if (mobileBackdrop) {
    mobileBackdrop.addEventListener("click", closeMobileMenu);
  }

  // Auto-close menu when any navigation link inside it is clicked
  const mobileNavLinks = document.querySelectorAll("#mobile-menu a");
  mobileNavLinks.forEach((link) => {
    link.addEventListener("click", () => {
      closeMobileMenu();
    });
  });

  // Close on Escape key
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeMobileMenu();
    }
  });

  // Collections dropdown
  const colBtn = document.getElementById("collections-dropdown-btn");
  const colMenu = document.getElementById("collections-dropdown-menu");
  const chevron = document.getElementById("collections-chevron");

  if (colBtn && colMenu) {
    const closeColMenu = () => {
      colMenu.classList.remove("is-open");
      colBtn.classList.remove("is-open");
      colBtn.setAttribute("aria-expanded", "false");
      if (chevron) chevron.style.transform = "rotate(0deg)";
    };

    colBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isClosed = !colMenu.classList.contains("is-open");
      if (isClosed) {
        colMenu.classList.add("is-open");
        colBtn.classList.add("is-open");
        colBtn.setAttribute("aria-expanded", "true");
        if (chevron) chevron.style.transform = "rotate(180deg)";
      } else {
        closeColMenu();
      }
    });

    document.addEventListener("click", closeColMenu);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeColMenu();
    });
  }

  // Live Studio Search Modal
  const searchModal = document.getElementById("studio-search-modal");
  const searchInput = document.getElementById("studio-search-input");
  const searchResults = document.getElementById("studio-search-results");
  const searchBackdrop = document.getElementById("studio-search-backdrop");
  const searchCloseBtn = document.getElementById("studio-search-close");
  let cachedSearchData = null;

  async function renderSearchResults(query) {
    if (!searchResults || !window.SB) return;
    if (!cachedSearchData) {
      try {
        const [cats, products] = await Promise.all([
          window.SB.getCategories(),
          window.SB.getProducts(),
        ]);
        cachedSearchData = { cats: cats || [], products: products || [] };
      } catch {
        cachedSearchData = { cats: [], products: [] };
      }
    }

    const q = String(query || "").trim().toLowerCase();
    const { cats, products } = cachedSearchData;
    const esc = window.SB.esc;

    const matchedCats = q
      ? cats.filter((c) => `${c.name} ${c.description || ""}`.toLowerCase().includes(q))
      : cats;

    const matchedProds = q
      ? products.filter((p) => `${p.name} ${p.description || ""} ${p.categoryId || ""}`.toLowerCase().includes(q)).slice(0, 12)
      : products.slice(0, 6);

    if (!matchedCats.length && !matchedProds.length) {
      searchResults.innerHTML = `<div class="py-10 text-center text-sm text-gray-400">No pieces found for "${esc(query)}". <a href="/custom-orders.html" class="text-[#7dd3fc] underline ml-1">Request a Bespoke Piece</a></div>`;
      return;
    }

    const catHtml = matchedCats.length
      ? `<div class="px-3 py-2">
           <p class="text-[10px] uppercase tracking-widest text-[#7dd3fc] mb-2">Collections</p>
           <div class="flex flex-wrap gap-2">
             ${matchedCats.map((c) => `<a href="/collection.html?id=${encodeURIComponent(c.id)}" class="px-3 py-1.5 text-xs uppercase tracking-wider bg-white/5 hover:bg-[#38bdf8]/15 border border-white/10 hover:border-[#38bdf8]/45 text-gray-200 rounded transition">${esc(c.name)}</a>`).join("")}
           </div>
         </div>`
      : "";

    const prodHtml = matchedProds.length
      ? `<div class="px-2 py-2 space-y-1">
           <p class="px-2 text-[10px] uppercase tracking-widest text-gray-400 mb-1">${q ? "Matching Pieces" : "Featured Creations"}</p>
           ${matchedProds.map((p) => `
             <a href="/product.html?id=${encodeURIComponent(p.id)}" class="flex items-center gap-3 p-2 rounded hover:bg-white/5 transition group">
               <img src="${esc(window.SB.mediaUrl(p.image))}" alt="${esc(p.name)}" class="w-11 h-11 rounded object-cover shrink-0 bg-black/40" onerror="this.src='/assets/images/hero.png'">
               <div class="min-w-0 flex-1">
                 <p class="text-sm font-serif text-white group-hover:text-[#7dd3fc] truncate">${esc(p.name)}</p>
                 <p class="text-xs text-gray-400">${esc(window.SB.formatPrice(p.price))}</p>
               </div>
             </a>`).join("")}
         </div>`
      : "";

    searchResults.innerHTML = catHtml + prodHtml;
  }

  function openSearchModal() {
    if (!searchModal) return;
    searchModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    renderSearchResults(searchInput ? searchInput.value : "");
    setTimeout(() => searchInput && searchInput.focus(), 40);
  }

  function closeSearchModal() {
    if (!searchModal) return;
    searchModal.classList.add("hidden");
    document.body.style.overflow = "";
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-action='open-search']")) {
      e.preventDefault();
      openSearchModal();
    }
  });

  if (searchInput) {
    searchInput.addEventListener("input", () => renderSearchResults(searchInput.value));
  }
  if (searchBackdrop) searchBackdrop.addEventListener("click", closeSearchModal);
  if (searchCloseBtn) searchCloseBtn.addEventListener("click", closeSearchModal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && searchModal && !searchModal.classList.contains("hidden")) {
      closeSearchModal();
    }
  });

  // 3D Animated Crest Interactive Tilt & Physics
  const crestStage = document.querySelector(".hero-crest-stage-3d");
  const heroSection = document.querySelector(".hero-banner-section");

  if (crestStage && heroSection) {
    let currentRotX = 0;
    let currentRotY = 0;
    let targetRotX = 0;
    let targetRotY = 0;

    heroSection.addEventListener("mousemove", (e) => {
      const rect = heroSection.getBoundingClientRect();
      const normX = (e.clientX - rect.left) / rect.width - 0.5;
      const normY = (e.clientY - rect.top) / rect.height - 0.5;
      targetRotY = normX * 42; // Up to ±21 deg Y-axis rotation toward mouse
      targetRotX = -normY * 26; // Up to ±13 deg X-axis pitch
    }, { passive: true });

    heroSection.addEventListener("mouseleave", () => {
      targetRotX = 0;
      targetRotY = 0;
    });

    function renderCrestTilt() {
      currentRotX += (targetRotX - currentRotX) * 0.08;
      currentRotY += (targetRotY - currentRotY) * 0.08;
      crestStage.style.transform = `perspective(850px) rotateX(${currentRotX.toFixed(2)}deg) rotateY(${currentRotY.toFixed(2)}deg)`;
      requestAnimationFrame(renderCrestTilt);
    }
    renderCrestTilt();
  }

  /* ========================================================================
     Signature Atelier Micro-Interactions (Scroll Rail, Cursor Prism, 3D Tilt, Stagger)
     ======================================================================== */
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || false;
  const finePointer = window.matchMedia?.("(pointer: fine)").matches || false;

  // 1. Hairline top scroll progress rail
  let scrollRail = document.getElementById("studio-scroll-rail");
  if (!scrollRail && document.body) {
    scrollRail = document.createElement("div");
    scrollRail.id = "studio-scroll-rail";
    scrollRail.setAttribute("aria-hidden", "true");
    document.body.appendChild(scrollRail);
  }

  if (scrollRail) {
    let railRaf = 0;
    const syncScrollRail = () => {
      railRaf = 0;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      scrollRail.style.transform = `scaleX(${progress.toFixed(4)})`;
      if (window.scrollY > 36) scrollRail.classList.add("is-visible");
      else scrollRail.classList.remove("is-visible");
    };
    window.addEventListener("scroll", () => {
      if (!railRaf) railRaf = requestAnimationFrame(syncScrollRail);
    }, { passive: true });
    window.addEventListener("resize", syncScrollRail, { passive: true });
    syncScrollRail();
  }

  // 2. Scroll-choreographed staggered entrance reveals
  let revealObserver = null;
  if (!reducedMotion && "IntersectionObserver" in window) {
    revealObserver = new IntersectionObserver((entries) => {
      let batchIdx = 0;
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        if (!el.style.getPropertyValue("--reveal-delay")) {
          el.style.setProperty("--reveal-delay", `${Math.min(batchIdx, 5) * 65}ms`);
          batchIdx += 1;
        }
        el.classList.add("is-revealed");
        revealObserver.unobserve(el);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -30px 0px" });
  }

  // 3. Cursor prism spotlight + GPU 3D tilt & magnetic luxury CTAs (desktop fine pointers)
  const SPOTLIGHT_SEL = ".eco-product-card, .interactive-cat-card, .promise-card-item, .studio-poster-frame, .prism-surface-card";
  const TILT_SEL = "[data-tilt], .studio-poster-frame";
  const MAGNETIC_SEL = ".hero-btn-primary, .hero-btn-secondary, .resin-btn-primary, .resin-btn-secondary, .btn-luxury";

  if (!reducedMotion && finePointer) {
    let pointerRaf = 0;
    let lastEvent = null;

    const applyPointerFX = () => {
      pointerRaf = 0;
      const e = lastEvent;
      if (!e || !(e.target instanceof Element)) return;

      const spotEl = e.target.closest(SPOTLIGHT_SEL);
      if (spotEl) {
        const rect = spotEl.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          spotEl.style.setProperty("--mx", `${(e.clientX - rect.left).toFixed(1)}px`);
          spotEl.style.setProperty("--my", `${(e.clientY - rect.top).toFixed(1)}px`);
        }
      }

      const tiltEl = e.target.closest(TILT_SEL);
      if (tiltEl) {
        const rect = tiltEl.getBoundingClientRect();
        const strength = tiltEl.dataset.tilt === "card" ? 4.8 : 3.2;
        const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
        const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
        const rx = (-ny * strength).toFixed(2);
        const ry = (nx * strength).toFixed(2);
        tiltEl.style.transform = `perspective(920px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
        tiltEl.dataset.tilting = "1";
      }

      const magEl = e.target.closest(MAGNETIC_SEL);
      if (magEl) {
        const rect = magEl.getBoundingClientRect();
        const dx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 7;
        const dy = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 5;
        magEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${(dy - 2).toFixed(1)}px, 0)`;
        magEl.dataset.magnetized = "1";
      }
    };

    document.addEventListener("pointermove", (e) => {
      lastEvent = e;
      if (!pointerRaf) pointerRaf = requestAnimationFrame(applyPointerFX);
    }, { passive: true });

    document.addEventListener("pointerout", (e) => {
      if (!(e.target instanceof Element)) return;
      const tiltEl = e.target.closest(TILT_SEL);
      if (tiltEl && tiltEl.dataset.tilting === "1" && !tiltEl.contains(e.relatedTarget)) {
        tiltEl.style.transform = "";
        delete tiltEl.dataset.tilting;
      }
      const magEl = e.target.closest(MAGNETIC_SEL);
      if (magEl && magEl.dataset.magnetized === "1" && !magEl.contains(e.relatedTarget)) {
        magEl.style.transform = "";
        delete magEl.dataset.magnetized;
      }
    });
  }

  function refreshInteractiveFX() {
    const targets = document.querySelectorAll("[data-reveal]:not(.is-revealed)");
    if (reducedMotion || !revealObserver) {
      targets.forEach((el) => el.classList.add("is-revealed"));
      return;
    }
    const vh = window.innerHeight || 900;
    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.94 && rect.bottom > 0) {
        el.classList.add("is-revealed");
      } else {
        revealObserver.observe(el);
      }
    });
  }

  window.StudioFX = { refresh: refreshInteractiveFX };
  refreshInteractiveFX();

  // 4. Interactive Cursor & Mobile Touch Prism Wave on Blueish-White Order Modals
  if (!reducedMotion) {
    let modalGlowRaf = 0;
    let activeCard = null;
    let targetX = 50;
    let targetY = 28;
    let currX = 50;
    let currY = 28;
    let deactivateTimer = 0;

    const getOpenModalCard = () => {
      const successModal = document.getElementById("order-success-modal");
      if (successModal && !successModal.classList.contains("hidden")) {
        return successModal.querySelector(".order-success-card");
      }
      const orderModal = document.getElementById("order-modal");
      if (orderModal && !orderModal.classList.contains("hidden")) {
        return orderModal.querySelector(".order-modal-card");
      }
      return null;
    };

    const tickOrderModalGlow = () => {
      modalGlowRaf = 0;
      const card = activeCard;
      if (!card) return;
      const dx = targetX - currX;
      const dy = targetY - currY;
      currX += dx * 0.28;
      currY += dy * 0.28;

      const rect = card.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const px = (currX / 100) * rect.width;
        const py = (currY / 100) * rect.height;
        card.style.setProperty("--omx", `${px.toFixed(1)}px`);
        card.style.setProperty("--omy", `${py.toFixed(1)}px`);
        card.style.setProperty("--omx-p", currX.toFixed(1));
        card.style.setProperty("--omy-p", currY.toFixed(1));
      }

      if (Math.abs(dx) > 0.15 || Math.abs(dy) > 0.15) {
        modalGlowRaf = requestAnimationFrame(tickOrderModalGlow);
      }
    };

    const driveModalGlow = (clientX, clientY, explicitCard) => {
      const card = explicitCard || getOpenModalCard();
      if (!card) return;
      const rect = card.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      activeCard = card;
      if (deactivateTimer) {
        clearTimeout(deactivateTimer);
        deactivateTimer = 0;
      }

      const clampedX = Math.max(0, Math.min(rect.width, clientX - rect.left));
      const clampedY = Math.max(0, Math.min(rect.height, clientY - rect.top));
      targetX = (clampedX / rect.width) * 100;
      targetY = (clampedY / rect.height) * 100;

      if (!card.classList.contains("is-pointer-active")) {
        currX = targetX;
        currY = targetY;
        card.classList.add("is-pointer-active");
      }

      if (!modalGlowRaf) {
        modalGlowRaf = requestAnimationFrame(tickOrderModalGlow);
      }
    };

    const scheduleDeactivate = (card, delayMs) => {
      if (!card) return;
      if (deactivateTimer) clearTimeout(deactivateTimer);
      deactivateTimer = setTimeout(() => {
        card.classList.remove("is-pointer-active");
        deactivateTimer = 0;
      }, delayMs);
    };

    document.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") {
        const openCard = getOpenModalCard();
        if (openCard) driveModalGlow(e.clientX, e.clientY, openCard);
        return;
      }
      if (!(e.target instanceof Element)) return;
      const card = e.target.closest(".order-modal-card, .order-success-card");
      if (card) driveModalGlow(e.clientX, e.clientY, card);
    }, { passive: true });

    document.addEventListener("pointerout", (e) => {
      if (e.pointerType === "touch" || !(e.target instanceof Element)) return;
      const card = e.target.closest(".order-modal-card, .order-success-card");
      if (card && !card.contains(e.relatedTarget)) {
        card.classList.remove("is-pointer-active");
      }
    });

    // Touch events (iOS Safari & Android Chrome) so left/right finger swipes anywhere over the open modal animate smoothly
    document.addEventListener("touchstart", (e) => {
      const openCard = getOpenModalCard();
      if (!openCard || !e.touches || !e.touches[0]) return;
      driveModalGlow(e.touches[0].clientX, e.touches[0].clientY, openCard);
    }, { passive: true });

    document.addEventListener("touchmove", (e) => {
      const openCard = getOpenModalCard();
      if (!openCard || !e.touches || !e.touches[0]) return;
      driveModalGlow(e.touches[0].clientX, e.touches[0].clientY, openCard);
    }, { passive: true });

    document.addEventListener("touchend", () => {
      const openCard = getOpenModalCard();
      if (openCard) scheduleDeactivate(openCard, 900);
    }, { passive: true });

    document.addEventListener("touchcancel", () => {
      const openCard = getOpenModalCard();
      if (openCard) scheduleDeactivate(openCard, 600);
    }, { passive: true });
  }
});

