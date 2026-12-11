// Global Mobile Slide-over Drawer functions
function openMobileMenu() {
  const mobileMenu = document.getElementById("mobile-menu");
  const mobileBackdrop = document.getElementById("mobile-backdrop");
  if (mobileMenu && mobileBackdrop) {
    mobileMenu.classList.add("is-open");
    mobileMenu.classList.remove("translate-x-full");
    mobileBackdrop.classList.add("is-open");
    mobileBackdrop.classList.remove("opacity-0", "pointer-events-none");
    mobileBackdrop.classList.add("opacity-100");
    document.body.style.overflow = "hidden";
  }
}

function closeMobileMenu() {
  const mobileMenu = document.getElementById("mobile-menu");
  const mobileBackdrop = document.getElementById("mobile-backdrop");
  if (mobileMenu && mobileBackdrop) {
    mobileMenu.classList.remove("is-open");
    mobileMenu.classList.add("translate-x-full");
    mobileBackdrop.classList.remove("is-open");
    mobileBackdrop.classList.add("opacity-0", "pointer-events-none");
    mobileBackdrop.classList.remove("opacity-100");
    document.body.style.overflow = "";
  }
}

document.addEventListener("layout:ready", () => {
  // Header scroll transition
  const header = document.getElementById("main-header");
  if (header) {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        header.classList.add("is-scrolled");
      } else {
        header.classList.remove("is-scrolled");
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
  }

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
      colMenu.classList.add("hidden");
      colBtn.setAttribute("aria-expanded", "false");
      if (chevron) chevron.style.transform = "rotate(0deg)";
    };

    colBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isClosed = colMenu.classList.contains("hidden");
      if (isClosed) {
        colMenu.classList.remove("hidden");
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
      searchResults.innerHTML = `<div class="py-10 text-center text-sm text-gray-400">No pieces found for "${esc(query)}". <a href="/custom-orders.html" class="text-[#e5be63] underline ml-1">Request a Bespoke Piece</a></div>`;
      return;
    }

    const catHtml = matchedCats.length
      ? `<div class="px-3 py-2">
           <p class="text-[10px] uppercase tracking-widest text-[#e5be63] mb-2">Collections</p>
           <div class="flex flex-wrap gap-2">
             ${matchedCats.map((c) => `<a href="/collection.html?id=${encodeURIComponent(c.id)}" class="px-3 py-1.5 text-xs uppercase tracking-wider bg-white/5 hover:bg-[#d4af37]/20 border border-white/10 hover:border-[#d4af37]/50 text-gray-200 rounded transition">${esc(c.name)}</a>`).join("")}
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
                 <p class="text-sm font-serif text-white group-hover:text-[#e5be63] truncate">${esc(p.name)}</p>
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
});
