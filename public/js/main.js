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
        header.classList.add("bg-background/95", "backdrop-blur-md", "border-b", "border-border/50", "py-3", "shadow-sm");
        header.classList.remove("bg-transparent", "py-5");
      } else {
        header.classList.remove("bg-background/95", "backdrop-blur-md", "border-b", "border-border/50", "py-3", "shadow-sm");
        header.classList.add("bg-transparent", "py-5");
      }
    };
    window.addEventListener("scroll", handleScroll);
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
    colBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isClosed = colMenu.classList.contains("hidden");
      if (isClosed) {
        colMenu.classList.remove("hidden");
        if (chevron) chevron.style.transform = "rotate(180deg)";
      } else {
        colMenu.classList.add("hidden");
        if (chevron) chevron.style.transform = "rotate(0deg)";
      }
    });

    document.addEventListener("click", () => {
      colMenu.classList.add("hidden");
      if (chevron) chevron.style.transform = "rotate(0deg)";
    });
  }
});
