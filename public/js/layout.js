/* Shumail's Studio — shared layout (sticky translucent header, mobile full-screen drawer, footer, cart) */
(function () {
  'use strict';
  const WHATSAPP = '923238224001';
  const PAGE = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index';
  const CURRENT = PAGE === '' ? 'index' : PAGE;

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const formatPrice = (n) => 'Rs. ' + Math.round(Number(n) || 0).toLocaleString('en-US');
  const mediaUrl = (p) => {
    if (!p) return '/assets/images/hero.png';
    if (p.startsWith('data:') || /^(https?:)?\/\//i.test(p) || p.startsWith('/')) return p;
    return '/' + p.replace(/^\/+/, '');
  };

  const withCb = (u) => u + (u.includes('?') ? '&' : '?') + '_cb=' + Date.now();
  async function getJSON(url, fallback) {
    const opts = { cache: 'no-store', headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' } };
    try {
      const r = await fetch(withCb(url), opts);
      if (!r.ok) throw new Error(r.status);
      return await r.json();
    } catch (e) {
      if (fallback) {
        const r2 = await fetch(withCb(fallback), opts);
        return await r2.json();
      }
      throw e;
    }
  }
  const DEFAULT_CATS = [
    { id: 'resin-art', name: 'Resin Art' },
    { id: 'scented-candles', name: 'Scented Candles' },
    { id: 'vinyl-stickers', name: 'Vinyl Stickers' },
    { id: 'jewelry', name: 'Jewelry' },
    { id: 'creators-studio', name: "Creator's Studio" },
  ];
  const CATS_CACHE_KEY = 'studio_cats_v1';
  const getCachedCategories = () => {
    try {
      const raw = sessionStorage.getItem(CATS_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed) && parsed.length) return parsed;
    } catch (e) {}
    return DEFAULT_CATS;
  };
  const setCachedCategories = (cats) => {
    try {
      if (Array.isArray(cats) && cats.length) {
        sessionStorage.setItem(CATS_CACHE_KEY, JSON.stringify(cats));
      }
    } catch (e) {}
  };

  try { localStorage.removeItem('shizz_custom_products'); } catch (e) {}
  const getProducts = () => getJSON('/api/products', '/data/products.json');
  const getCategories = async () => {
    const cats = await getJSON('/api/categories', '/data/categories.json');
    setCachedCategories(cats);
    return cats;
  };
  const getCovers = () => getJSON('/api/covers', '/data/site-covers.json');

  const cls = (name, on, off) => (CURRENT === name ? on : off);
  const clsIn = (names, on, off) => (names.includes(CURRENT) ? on : off);
  const QUERY_ID = new URLSearchParams(location.search).get('id') || '';
  const isHome = CURRENT === 'index';
  const isShopAll = CURRENT === 'collection' && (QUERY_ID === 'all' || QUERY_ID === '');
  const isCollections = CURRENT === 'collections' || (CURRENT === 'collection' && !isShopAll) || CURRENT === 'product';
  const isBespoke = CURRENT === 'custom-orders';
  const isStory = CURRENT === 'about';
  const isContact = CURRENT === 'contact';
  const goldBar = (on) => (on ? '<span class="header-nav-gold-bar" aria-hidden="true"></span>' : '');

  function headerHTML(cats) {
    return `<!-- App-Style Splash Preloader -->
    <style>
        html.app-loading, body.app-loading {
            overflow: hidden !important;
            height: 100vh !important;
        }
        #app-splash-screen {
            position: fixed;
            top: 0;
            left: 0;
            width: 100vw;
            height: 100vh;
            background-color: #000000;
            z-index: 999999;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            opacity: 1;
            visibility: visible;
            transition: opacity 0.6s cubic-bezier(0.4, 0, 0.2, 1), visibility 0.6s ease;
        }
        #app-splash-screen.splash-fade-out {
            opacity: 0;
            visibility: hidden;
            pointer-events: none;
        }
        @keyframes pulseLogo {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.04); }
        }
        @keyframes rotateAura {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
        .splash-logo-anim {
            animation: pulseLogo 2.5s ease-in-out infinite;
        }
        .splash-rainbow-text {
            background: linear-gradient(135deg, #ffffff 0%, #e0f2fe 28%, #38bdf8 56%, #c084fc 84%, #e5be63 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            display: inline-block;
        }
        .splash-circular-aura {
            position: absolute;
            width: 148px;
            height: 148px;
            border-radius: 50%;
            background: conic-gradient(from 0deg, #ffffff, #22d3ee, #6366f1, #e879f9, #e5be63, #ffffff);
            filter: blur(24px);
            opacity: 0.58;
            animation: rotateAura 6s linear infinite;
            pointer-events: none;
            z-index: 0;
        }
    </style>

    <div id="app-splash-screen">
        <div class="flex flex-col items-center text-center px-6 max-w-md relative z-10">
            <div class="relative flex items-center justify-center mb-6">
                <div class="splash-circular-aura"></div>
                <div class="splash-logo-anim relative z-10 shrink-0 rounded-full p-[2.5px] shadow-[0_0_40px_rgba(56,189,248,0.34),0_0_24px_rgba(139,92,246,0.28)]"
                     style="background: linear-gradient(135deg, #ffffff, #22d3ee, #6366f1, #e879f9, #e5be63)">
                    <div class="w-24 h-24 md:w-28 md:h-28 rounded-full overflow-hidden bg-[#eef1f6]">
                        <img src="/assets/aistudio/Iridescent_Wing_Emblem_on_Satin_White_10ac2792.png"
                             alt="Shumail's Studio Logo"
                             class="w-full h-full object-cover object-[50%_48%] rounded-full scale-[1.24]"
                             onerror="this.src='/assets/images/hero.png'">
                    </div>
                </div>
            </div>
            <span class="text-[10px] md:text-xs uppercase tracking-[0.4em] text-[#7dd3fc] font-semibold mb-2">Welcome to</span>
            <h1 class="font-serif text-2xl md:text-4xl tracking-wide font-semibold mb-2 leading-tight">
                <span class="splash-rainbow-text">Shumail's Studio</span>
            </h1>
            <p class="text-[11px] text-gray-300 font-light tracking-widest uppercase mb-8">Premium Handcrafted Essentials</p>
            <div class="w-52 h-[3px] bg-white/10 rounded-full overflow-hidden p-[0.5px]">
                <div id="splash-progress-bar" class="h-full w-0 rounded-full"
                     style="background: linear-gradient(90deg, #ffffff, #22d3ee, #6366f1, #e879f9, #e5be63); transition: width 2s cubic-bezier(0.2, 0.8, 0.2, 1);"></div>
            </div>
            <span class="text-[9px] uppercase tracking-widest text-gray-500 font-mono mt-3">Loading Experience...</span>
        </div>
    </div>

    <!-- Header Matching Obsidian-Prism-Gold Atelier Aesthetic -->
    <header id="main-header" class="header-ref-bar">
        <div class="site-header-inner">

            <!-- Brand Identity: Iridescent Wing Crest + Pearl-Chrome & Gold SHUMAIL'S STUDIO -->
            <a href="/" class="header-ref-brand" aria-label="Shumail's Studio Home">
                <span class="header-brand-logo-wrap" aria-hidden="true">
                    <span class="header-brand-logo-inner">
                        <img src="/assets/aistudio/Iridescent_Wing_Emblem_on_Satin_White_10ac2792.png" alt="" class="header-brand-logo-img">
                    </span>
                </span>
                <span class="header-brand-wordmark">
                    <span class="header-brand-line1">SHUMAIL'S</span>
                    <span class="header-brand-line2">STUDIO</span>
                </span>
            </a>

            <!-- Center Navigation: Home, Collections (dropdown), Shop, Bespoke Orders, Our Story, Contact us -->
            <nav class="header-ref-nav" aria-label="Main Navigation">
                <a href="/" class="header-ref-nav-item ${isHome ? 'is-active' : ''}">
                    <span>Home</span>
                    ${goldBar(isHome)}
                </a>

                <div class="relative">
                    <button type="button"
                            id="collections-dropdown-btn"
                            aria-haspopup="true"
                            aria-expanded="false"
                            class="header-ref-nav-item ${isCollections ? 'is-active' : ''}">
                        <span class="inline-flex items-center gap-1">
                            <span>Collections</span>
                            <i data-lucide="chevron-down" id="collections-chevron" class="w-3.5 h-3.5 transition-transform duration-200"></i>
                        </span>
                        ${goldBar(isCollections)}
                    </button>
                    <div id="collections-dropdown-menu" class="site-dropdown-menu" role="menu">
                        ${cats.map(c => `
                            <a href="/collection.html?id=${encodeURIComponent(c.id)}"
                               role="menuitem"
                               class="site-dropdown-item ${CURRENT === 'collection' && QUERY_ID === c.id ? 'is-all' : ''}">
                                ${esc(c.name)}
                            </a>
                        `).join('')}
                        <div class="my-1.5 border-t border-slate-200/80"></div>
                        <a href="/collections.html" role="menuitem" class="site-dropdown-item is-all">
                            View All Collections →
                        </a>
                    </div>
                </div>

                <a href="/collection.html?id=all" class="header-ref-nav-item ${isShopAll ? 'is-active' : ''}">
                    <span>Shop</span>
                    ${goldBar(isShopAll)}
                </a>

                <a href="/custom-orders.html" class="header-ref-nav-item ${isBespoke ? 'is-active' : ''}">
                    <span>Bespoke Orders</span>
                    ${goldBar(isBespoke)}
                </a>

                <a href="/about.html" class="header-ref-nav-item ${isStory ? 'is-active' : ''}">
                    <span>Our Story</span>
                    ${goldBar(isStory)}
                </a>

                <a href="/contact.html" class="header-ref-nav-item ${isContact ? 'is-active' : ''}">
                    <span>Contact us</span>
                    ${goldBar(isContact)}
                </a>
            </nav>

            <!-- Right Utility Controls: Search, Cart -->
            <div class="header-ref-actions">
                <button type="button"
                        id="header-search-btn"
                        data-action="open-search"
                        class="header-ref-action-btn"
                        title="Search Atelier"
                        aria-label="Search creations">
                    <i data-lucide="search" class="w-5 h-5"></i>
                </button>

                <button type="button"
                        data-action="open-cart"
                        class="header-ref-action-btn relative"
                        aria-label="Open shopping cart">
                    <i data-lucide="shopping-bag" class="w-5 h-5"></i>
                    <span id="cart-badge" class="hidden site-cart-badge">0</span>
                </button>
            </div>

            <!-- Mobile Controls (< 768px): Cart + Menu Icon Right -->
            <div class="site-mobile-controls">
                <button type="button"
                        data-action="open-cart"
                        class="header-ref-action-btn relative"
                        aria-label="Open cart">
                    <i data-lucide="shopping-bag" class="w-5 h-5"></i>
                    <span id="cart-badge-mobile" class="hidden site-cart-badge">0</span>
                </button>

                <button id="mobile-menu-toggle"
                        type="button"
                        class="site-mobile-menu-btn"
                        aria-label="Open navigation menu">
                    <i data-lucide="menu" id="menu-icon-open" class="w-6 h-6"></i>
                    <i data-lucide="x" id="menu-icon-close" class="w-6 h-6 hidden"></i>
                </button>
            </div>
        </div>
    </header>

    <!-- Full-Screen Mobile Slide-in Navigation Drawer (< 768px) -->
    <div id="mobile-backdrop" onclick="closeMobileMenu()"></div>

    <div id="mobile-menu">
        <!-- Drawer Header -->
        <div class="mobile-drawer-header shrink-0">
            <div class="flex items-center gap-3">
                <div class="site-brand-crest">
                    <div class="site-brand-crest-inner">
                        <img src="/assets/aistudio/Iridescent_Wing_Emblem_on_Satin_White_10ac2792.png" alt="Shumail's Studio" class="site-brand-crest-img">
                    </div>
                </div>
                <span class="site-brand-title">SHUMAIL'S STUDIO</span>
            </div>
            <button type="button" id="mobile-menu-close-btn" onclick="closeMobileMenu()" class="mobile-drawer-close" aria-label="Close menu">
                <i data-lucide="x" class="w-5 h-5"></i>
            </button>
        </div>

        <!-- Drawer Links -->
        <div class="flex-1 overflow-y-auto px-6 py-6 space-y-3">
            <nav class="flex flex-col space-y-1">
                <a href="/" class="mobile-nav-stagger mobile-drawer-row">
                    <span class="mobile-nav-gradient-text ${isHome ? 'is-active' : ''}">Home</span>
                    <i data-lucide="arrow-right" class="w-4 h-4 mobile-drawer-icon is-teal"></i>
                </a>

                <div class="mobile-nav-stagger mobile-drawer-row-group">
                    <div class="mobile-drawer-row-head">
                        <span class="mobile-nav-gradient-text ${isCollections ? 'is-active' : ''}">Collections</span>
                        <a href="/collections.html" class="mobile-drawer-viewall">View All →</a>
                    </div>
                    <div id="mobile-collections-list" class="mobile-collections-grid">
                        ${cats.map(c => `
                            <a href="/collection.html?id=${encodeURIComponent(c.id)}"
                               class="mobile-collection-link ${CURRENT === 'collection' && QUERY_ID === c.id ? 'is-active' : ''}">
                                <span class="mobile-collection-dot"></span>
                                <span class="mobile-collection-name">${esc(c.name)}</span>
                            </a>
                        `).join('')}
                    </div>
                </div>

                <a href="/collection.html?id=all" class="mobile-nav-stagger mobile-drawer-row">
                    <span class="mobile-nav-gradient-text ${isShopAll ? 'is-active' : ''}">Shop All</span>
                    <i data-lucide="shopping-bag" class="w-4 h-4 mobile-drawer-icon is-purple"></i>
                </a>

                <a href="/custom-orders.html" class="mobile-nav-stagger mobile-drawer-row">
                    <span class="mobile-nav-gradient-text ${isBespoke ? 'is-active' : ''}">Bespoke Orders</span>
                    <i data-lucide="sparkles" class="w-4 h-4 mobile-drawer-icon is-rose"></i>
                </a>

                <a href="/about.html" class="mobile-nav-stagger mobile-drawer-row">
                    <span class="mobile-nav-gradient-text ${isStory ? 'is-active' : ''}">Our Story</span>
                    <i data-lucide="book-open" class="w-4 h-4 mobile-drawer-icon is-amber"></i>
                </a>

                <a href="/contact.html" class="mobile-nav-stagger mobile-drawer-row">
                    <span class="mobile-nav-gradient-text ${isContact ? 'is-active' : ''}">Contact us</span>
                    <i data-lucide="send" class="w-4 h-4 mobile-drawer-icon is-cyan"></i>
                </a>

                <a href="/admin/" class="mobile-nav-stagger mobile-drawer-admin">
                    <span class="flex items-center gap-2">
                        <i data-lucide="user-circle" class="w-4 h-4 mobile-drawer-icon is-purple"></i>
                        <span>Account / Admin</span>
                    </span>
                    <span class="mobile-drawer-badge">Studio</span>
                </a>
            </nav>
        </div>

        <!-- Pinned Commission Button at Bottom -->
        <div class="mobile-drawer-footer shrink-0">
            <a href="/custom-orders.html" class="mobile-drawer-cta">
                Commission Your Vision
            </a>
            <p class="mobile-drawer-footnote">Karachi, Pakistan • Global Shipping</p>
        </div>
    </div>
    `;
  }

  function footerHTML() {
    const waFooterHref = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Assalamu Alaikum Shumail! I'd love to inquire about a handcrafted creation or bespoke order.")}`;
    return `<!-- Global Footer (Luminous Satin-White Pearl & Champagne-Gold Atelier Bookend) -->
    <footer class="studio-footer mt-20">
        <div class="studio-footer-prism-bar" aria-hidden="true"></div>
        <div class="studio-footer-container">
            <div class="studio-footer-grid">
                <!-- Brand & Atelier Mission -->
                <div class="studio-footer-brand-col">
                    <a href="/" class="studio-footer-brand" aria-label="Shumail's Studio Home">
                        <div class="studio-footer-emblem-ring">
                            <div class="studio-footer-emblem-img-wrap">
                                <img src="/assets/aistudio/Iridescent_Wing_Emblem_on_Satin_White_10ac2792.png"
                                     alt="Shumail's Studio"
                                     loading="lazy"
                                     class="studio-footer-emblem-img"
                                     onerror="this.src='/assets/images/hero.png'">
                            </div>
                        </div>
                        <div class="studio-footer-brand-text">
                            <span class="studio-footer-brand-title">Shumail's Studio</span>
                            <span class="studio-footer-brand-sub">Premium Handcrafted Essentials</span>
                        </div>
                    </a>
                    <p class="studio-footer-copy">
                        Curating soul-stirring art and sensory experiences that transform everyday spaces into galleries of elegance. Handcrafted in Karachi, Pakistan &mdash; delivered worldwide.
                    </p>
                    <p class="studio-footer-disciplines">
                        Scented Candles &middot; Resin Art &middot; Vinyl Stickers &middot; Jewelry
                    </p>
                    <div class="studio-footer-socials" aria-label="Studio Social & Direct Contact">
                        <a href="tel:+923422332377" class="studio-footer-social-link" aria-label="Call Shumail's Studio at 0342-2332377">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                            <span>0342-2332377</span>
                        </a>
                        <a href="https://www.instagram.com/shumails_studio?bqrl=MWF3NDNyMHBneWV0Nw==" target="_blank" rel="noopener noreferrer" class="studio-footer-social-link" aria-label="Shumail's Studio on Instagram">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
                            <span>@shumails_studio</span>
                        </a>
                        <a href="https://www.facebook.com/share/1JdH7ebEca/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer" class="studio-footer-social-link" aria-label="Shumail's Studio on Facebook">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
                            <span>Facebook</span>
                        </a>
                    </div>
                </div>

                <!-- 2-Column Navigation Subgrid on Mobile/Tablet -->
                <div class="studio-footer-nav-subgrid">
                    <div class="studio-footer-col">
                        <h4 class="studio-footer-heading">Collections</h4>
                        <ul class="studio-footer-links">
                            <li><a href="/collection.html?id=resin-art" class="studio-footer-link">Resin Art</a></li>
                            <li><a href="/collection.html?id=scented-candles" class="studio-footer-link">Scented Candles</a></li>
                            <li><a href="/collection.html?id=vinyl-stickers" class="studio-footer-link">Vinyl Stickers</a></li>
                            <li><a href="/collection.html?id=jewelry" class="studio-footer-link">Jewelry</a></li>
                        </ul>
                    </div>

                    <div class="studio-footer-col">
                        <h4 class="studio-footer-heading">Studio</h4>
                        <ul class="studio-footer-links">
                            <li><a href="/about.html" class="studio-footer-link">Our Story</a></li>
                            <li><a href="/custom-orders.html" class="studio-footer-link">Bespoke Orders</a></li>
                            <li><a href="/collections.html" class="studio-footer-link">All Collections</a></li>
                            <li><a href="/contact.html" class="studio-footer-link">Contact Us</a></li>
                        </ul>
                    </div>
                </div>

                <!-- Concierge / Custom Order Card -->
                <div class="studio-footer-concierge-col">
                    <div class="studio-footer-concierge">
                        <p class="studio-footer-concierge-kicker">Bespoke Atelier</p>
                        <h4 class="studio-footer-concierge-title">Commission Your Vision</h4>
                        <p class="studio-footer-concierge-desc">
                            Custom resin keepsakes, monogrammed candles, and heirloom gifts crafted to order.
                        </p>
                        <div class="studio-footer-concierge-actions">
                            <a href="/custom-orders.html" class="studio-footer-cta">
                                <span>Request Custom Order</span>
                                <i data-lucide="arrow-right" class="w-3.5 h-3.5 shrink-0"></i>
                            </a>
                            <a href="${waFooterHref}" target="_blank" rel="noopener" class="studio-footer-wa">
                                <i data-lucide="message-circle" class="w-3.5 h-3.5 shrink-0"></i>
                                <span>Atelier WhatsApp</span>
                            </a>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Footer Bottom Legal -->
            <div class="studio-footer-bottom">
                <p class="studio-footer-legal">
                    &copy; ${new Date().getFullYear()} Shumail's Studio. All rights reserved.
                </p>
                <p class="studio-footer-legal">
                    Crafted with reverence in Karachi, Pakistan &middot; Global Shipping
                </p>
            </div>
        </div>
    </footer>`;
  }

  function cartHTML() {
    return `<!-- Cart Backdrop -->
<div id="cart-backdrop" class="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm opacity-0 pointer-events-none transition-opacity duration-300"></div>
<div id="cart-drawer" class="fixed top-0 right-0 h-full w-full max-w-md bg-[#0f0f0f] border-l border-border/40 z-50 flex flex-col shadow-2xl translate-x-full transition-transform duration-300 ease-in-out">
    <div class="flex items-center justify-between px-6 py-5 border-b border-border/40">
        <div class="flex items-center gap-3">
            <i data-lucide="shopping-bag" class="w-5 h-5 text-primary"></i>
            <h2 class="font-serif text-lg tracking-wide text-foreground">Your Collection</h2>
            <span id="cart-drawer-badge" class="hidden text-xs rounded-full px-2 py-0.5 font-semibold text-[#05060b]" style="background: linear-gradient(135deg, #ffffff, #7dd3fc, #e879f9)">0</span>
        </div>
        <button id="cart-close-btn" class="text-muted-foreground hover:text-foreground transition-colors p-1" aria-label="Close cart">
            <i data-lucide="x" class="w-5 h-5"></i>
        </button>
    </div>
    <div class="flex-1 overflow-y-auto py-4 px-6 space-y-5">
        <div id="cart-empty-state" class="flex flex-col items-center justify-center h-full text-center gap-4 py-20">
            <i data-lucide="shopping-bag" class="w-12 h-12 text-muted-foreground/30"></i>
            <p class="text-muted-foreground font-light text-sm">Your collection is empty.</p>
            <button onclick="closeCart()" class="text-xs uppercase tracking-widest text-primary border-b border-primary pb-0.5 hover:opacity-80 transition-opacity">Explore Collections</button>
        </div>
        <div id="cart-items-container" class="space-y-4"></div>
    </div>
    <div id="cart-drawer-footer" class="border-t border-border/40 px-6 py-6 space-y-4 bg-[#080a11] hidden">
        <div class="w-full h-[1px]" style="background: linear-gradient(90deg, #ffffff, #22d3ee, #6366f1, #e879f9, #e5be63)"></div>
        <div class="flex items-center justify-between">
            <span class="text-sm uppercase tracking-widest text-muted-foreground">Order Total</span>
            <span id="cart-subtotal" class="font-serif text-2xl text-foreground">Rs. 0</span>
        </div>
        <p class="text-xs text-muted-foreground font-light leading-relaxed">Our team confirms your order within 24 hours. Free delivery across Karachi.</p>
        <button onclick="openOrderModal()"
           class="w-full h-14 rounded-none text-sm tracking-widest uppercase font-semibold flex items-center justify-center gap-3 text-[#05060b] transition-all hover:opacity-95 active:scale-[0.98]"
           style="background: linear-gradient(135deg, #ffffff 0%, #bae6fd 48%, #e9d5ff 100%)">
            <i data-lucide="package-check" class="w-5 h-5"></i>
            <span>Confirm My Order</span>
        </button>
        <a id="cart-whatsapp-btn" href="#" target="_blank"
           class="w-full h-11 rounded-none text-xs tracking-widest uppercase font-semibold flex items-center justify-center gap-2 border border-[#25D366]/40 text-[#25D366] hover:bg-[#25D366]/10 transition-all">
            <i data-lucide="message-circle" class="w-4 h-4"></i>
            <span>Order via WhatsApp Instead</span>
        </a>
        <button onclick="clearCart()" class="w-full text-xs uppercase tracking-widest text-muted-foreground hover:text-red-400 transition-colors py-1">Clear Cart</button>
    </div>
</div>

<div id="order-modal" class="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 hidden">
    <div onclick="closeOrderModal()" class="absolute inset-0 bg-black/75 backdrop-blur-sm"></div>
    <div class="relative bg-[#0a0c14] border border-white/15 w-full sm:max-w-lg sm:rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        <div class="px-6 pt-6 pb-4 border-b border-white/10 flex items-center justify-between shrink-0">
            <div>
                <div class="h-[2px] w-12 mb-3" style="background: linear-gradient(90deg, #ffffff, #38bdf8, #e879f9)"></div>
                <h3 class="font-serif text-xl text-white tracking-wide">Confirm Your Order</h3>
                <p class="text-xs text-gray-400 mt-1">We'll deliver it right to your door</p>
            </div>
            <button onclick="closeOrderModal()" class="text-gray-500 hover:text-white transition p-1"><i data-lucide="x" class="w-5 h-5"></i></button>
        </div>
        <div id="modal-order-summary" class="px-6 py-3 bg-black/20 border-b border-white/5 text-xs text-gray-300 max-h-28 overflow-y-auto shrink-0"></div>
        <form id="order-form" class="overflow-y-auto flex-1" onsubmit="submitOrder(event)">
            <div class="px-6 py-5 space-y-4">
                <div class="grid grid-cols-2 gap-4">
                    <div class="col-span-2">
                        <label class="block text-[10px] uppercase tracking-widest text-gray-400 mb-1.5">Full Name *</label>
                        <input type="text" id="order-name" required placeholder="e.g. Amna Malik" class="w-full bg-[#131622] border border-white/12 text-white text-sm px-4 py-3 focus:outline-none focus:border-[#38bdf8] placeholder-gray-600 transition">
                    </div>
                    <div class="col-span-2 sm:col-span-1">
                        <label class="block text-[10px] uppercase tracking-widest text-gray-400 mb-1.5">Phone / WhatsApp *</label>
                        <input type="tel" id="order-phone" required placeholder="+92 3XX XXXXXXX" class="w-full bg-[#131622] border border-white/12 text-white text-sm px-4 py-3 focus:outline-none focus:border-[#38bdf8] placeholder-gray-600 transition">
                    </div>
                    <div class="col-span-2 sm:col-span-1">
                        <label class="block text-[10px] uppercase tracking-widest text-gray-400 mb-1.5">City *</label>
                        <input type="text" id="order-city" required placeholder="e.g. Karachi" class="w-full bg-[#131622] border border-white/12 text-white text-sm px-4 py-3 focus:outline-none focus:border-[#38bdf8] placeholder-gray-600 transition">
                    </div>
                    <div class="col-span-2">
                        <label class="block text-[10px] uppercase tracking-widest text-gray-400 mb-1.5">Delivery Address *</label>
                        <textarea id="order-address" required rows="2" placeholder="House/Flat no., Street, Area..." class="w-full bg-[#131622] border border-white/12 text-white text-sm px-4 py-3 focus:outline-none focus:border-[#38bdf8] placeholder-gray-600 transition resize-none"></textarea>
                    </div>
                    <div class="col-span-2">
                        <label class="block text-[10px] uppercase tracking-widest text-gray-400 mb-1.5">Special Instructions <span class="text-gray-600">(optional)</span></label>
                        <textarea id="order-notes" rows="2" placeholder="Any special requests, packaging notes, gift wrapping..." class="w-full bg-[#131622] border border-white/12 text-white text-sm px-4 py-3 focus:outline-none focus:border-[#38bdf8] placeholder-gray-600 transition resize-none"></textarea>
                    </div>
                </div>
            </div>
            <div class="px-6 pb-6 space-y-3 shrink-0">
                <div class="flex items-center justify-between py-2 border-t border-white/5">
                    <span class="text-xs text-gray-400 uppercase tracking-widest">Total</span>
                    <span id="modal-total" class="font-serif text-lg text-white"></span>
                </div>
                <button type="submit" id="order-submit-btn"
                        class="w-full h-14 rounded-none text-sm tracking-widest uppercase font-bold flex items-center justify-center gap-3 text-[#05060b] transition-all hover:opacity-95 active:scale-[0.98]"
                        style="background: linear-gradient(135deg, #ffffff 0%, #bae6fd 48%, #e9d5ff 100%)">
                    <i data-lucide="check-circle" class="w-5 h-5"></i>
                    <span id="order-submit-text">Place My Order</span>
                </button>
                <p class="text-center text-[10px] text-gray-600">We'll confirm via WhatsApp or call within 24 hours</p>
            </div>
        </form>
    </div>
</div>

<div id="order-success-modal" class="fixed inset-0 z-[70] flex items-center justify-center p-4 hidden">
    <div class="absolute inset-0 bg-black/80 backdrop-blur-sm"></div>
    <div class="relative bg-[#0a0c14] border border-white/15 sm:rounded-2xl p-8 max-w-sm w-full text-center space-y-5 shadow-2xl">
        <div class="mx-auto w-20 h-20 rounded-full flex items-center justify-center" style="background: linear-gradient(135deg, #ffffff, #38bdf8, #e879f9)">
            <div class="w-[74px] h-[74px] rounded-full bg-[#0a0c14] flex items-center justify-center">
                <i data-lucide="package-check" class="w-8 h-8 text-[#7dd3fc]"></i>
            </div>
        </div>
        <div>
            <p class="text-[10px] uppercase tracking-widest text-[#7dd3fc] mb-1">Order Confirmed!</p>
            <h3 class="font-serif text-2xl text-white">Shukria!</h3>
            <p class="text-sm text-gray-400 mt-2 leading-relaxed">Your order has been received. We'll reach out within <strong class="text-white">24 hours</strong> to confirm your delivery.</p>
        </div>
        <div id="success-order-id" class="py-2 px-4 bg-white/5 border border-white/10 text-xs text-gray-300 font-mono"></div>
        <button onclick="closeSuccessModal()"
                class="w-full py-3 rounded-none text-xs uppercase tracking-widest font-bold text-[#05060b] transition"
                style="background: linear-gradient(135deg, #ffffff, #bae6fd, #e9d5ff)">
            Continue Exploring
        </button>
    </div>
</div>

<div id="fly-item" class="fixed pointer-events-none z-[999] hidden">
    <div class="w-16 h-16 rounded-full overflow-hidden border-2 border-[#38bdf8] shadow-2xl">
        <img id="fly-item-img" src="" alt="" class="w-full h-full object-cover">
    </div>
</div>

<div id="cart-toast" class="fixed bottom-6 left-1/2 -translate-x-1/2 z-[80] hidden">
    <div class="flex items-center gap-3 bg-[#0c0e17] border border-[#38bdf8]/40 px-5 py-3 shadow-2xl text-sm text-white font-light rounded-lg">
        <i data-lucide="check" class="w-4 h-4 text-[#38bdf8] shrink-0"></i>
        <span id="toast-text">Added to your collection</span>
    </div>
</div>

<!-- Studio Live Search Overlay -->
<div id="studio-search-modal" class="fixed inset-0 z-[99990] hidden" role="dialog" aria-modal="true" aria-label="Search Shumail's Studio">
    <div id="studio-search-backdrop" class="absolute inset-0 bg-black/80 backdrop-blur-md"></div>
    <div class="relative max-w-2xl mx-auto mt-20 sm:mt-24 px-4">
        <div class="bg-[#0b0d16] border border-[#38bdf8]/35 shadow-2xl overflow-hidden rounded-lg">
            <div class="flex items-center gap-3 px-4 py-3.5 border-b border-white/10">
                <i data-lucide="search" class="w-5 h-5 text-[#7dd3fc] shrink-0"></i>
                <input id="studio-search-input"
                       type="search"
                       autocomplete="off"
                       placeholder="Search resin art, scented candles, jewelry, vinyl stickers..."
                       class="w-full bg-transparent text-white placeholder-gray-400 text-sm sm:text-base focus:outline-none">
                <button type="button" id="studio-search-close" class="text-gray-400 hover:text-white p-1" aria-label="Close search">
                    <i data-lucide="x" class="w-5 h-5"></i>
                </button>
            </div>
            <div id="studio-search-results" class="max-h-[60vh] overflow-y-auto divide-y divide-white/5 p-2"></div>
        </div>
    </div>
</div>`;
  }

  function runSplash() {
    const splash = document.getElementById('app-splash-screen');
    const done = () => { document.documentElement.classList.remove('app-loading'); document.body.classList.remove('app-loading'); };
    let shown = false;
    try { shown = !!sessionStorage.getItem('studio_splash_shown'); } catch (e) {}
    if (shown) { if (splash) splash.remove(); done(); return; }
    const bar = document.getElementById('splash-progress-bar');
    if (bar) setTimeout(() => { bar.style.width = '100%'; }, 50);
    setTimeout(() => {
      if (splash) { splash.classList.add('splash-fade-out'); setTimeout(() => splash.remove(), 600); }
      done();
      try { sessionStorage.setItem('studio_splash_shown', 'true'); } catch (e) {}
    }, 2000);
  }

  let pageRevealed = false;
  let revealSafetyTimer = 0;

  function getNavProgressBar() {
    let bar = document.getElementById('studio-nav-progress');
    if (!bar && document.body) {
      bar = document.createElement('div');
      bar.id = 'studio-nav-progress';
      bar.setAttribute('aria-hidden', 'true');
      document.body.appendChild(bar);
    }
    return bar;
  }

  function revealPage() {
    if (pageRevealed) return;
    pageRevealed = true;
    clearTimeout(revealSafetyTimer);
    try { sessionStorage.removeItem('studio_nav_transition'); } catch (e) {}

    const bar = document.getElementById('studio-nav-progress');
    if (bar && bar.classList.contains('is-active')) {
      bar.style.width = '100%';
      setTimeout(() => {
        bar.classList.remove('is-active');
        bar.style.width = '0%';
      }, 220);
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.documentElement.classList.remove('page-entering', 'is-page-leaving');
      });
    });
  }

  function markPageReady() {
    revealPage();
  }

  function initSmoothNavigation() {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
    let navigating = false;

    document.addEventListener('click', (e) => {
      if (navigating || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (e.target.closest('[data-open-3d-inspect], [data-action], [data-cart], [data-scroll-target]')) return;

      const link = e.target.closest('a[href]');
      if (!link || link.hasAttribute('download')) return;
      const target = (link.getAttribute('target') || '').trim().toLowerCase();
      if (target && target !== '_self') return;

      const rawHref = (link.getAttribute('href') || '').trim();
      if (!rawHref || rawHref.startsWith('#') || /^(mailto:|tel:|javascript:)/i.test(rawHref)) return;

      let dest;
      try {
        dest = new URL(link.href, location.href);
      } catch {
        return;
      }
      if (dest.origin !== location.origin) return;

      // Same-page hash links should scroll smoothly without page reload transition
      if (dest.pathname === location.pathname && dest.search === location.search && dest.hash) {
        return;
      }

      e.preventDefault();
      navigating = true;

      try {
        sessionStorage.setItem('studio_nav_transition', String(Date.now()));
      } catch (err) {}

      if (reduced) {
        window.location.assign(dest.href);
        return;
      }

      const bar = getNavProgressBar();
      if (bar) {
        bar.style.width = '0%';
        bar.classList.add('is-active');
        requestAnimationFrame(() => {
          bar.style.width = '78%';
        });
      }

      document.body.style.overflow = '';
      document.documentElement.classList.add('is-page-leaving');

      setTimeout(() => {
        window.location.assign(dest.href);
      }, 185);

      // Fail-safe reset if browser cancels navigation
      setTimeout(() => {
        navigating = false;
        document.documentElement.classList.remove('is-page-leaving');
      }, 2500);
    });

    // Always restore clean visible state when restored via Back/Forward cache (bfcache)
    window.addEventListener('pageshow', () => {
      navigating = false;
      document.documentElement.classList.remove('is-page-leaving', 'page-entering');
      document.body.style.overflow = '';
      const bar = document.getElementById('studio-nav-progress');
      if (bar) {
        bar.classList.remove('is-active');
        bar.style.width = '0%';
      }
    });
  }

  function initHeaderScroll() {
    const header = document.getElementById('main-header');
    if (!header) return;
    const updateHeader = () => {
      const y = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
      if (y > 15) {
        header.classList.add('is-scrolled');
      } else {
        header.classList.remove('is-scrolled');
      }
    };
    window.removeEventListener('scroll', updateHeader);
    window.addEventListener('scroll', updateHeader, { passive: true });
    updateHeader();
  }
  window.initHeaderScroll = initHeaderScroll;

  function mountLayout() {
    const initialCats = getCachedCategories();
    const top = document.getElementById('site-header');
    const bot = document.getElementById('site-footer');
    if (top) top.outerHTML = headerHTML(initialCats);
    if (bot) bot.outerHTML = footerHTML() + cartHTML();
    initHeaderScroll();
    if (window.lucide) window.lucide.createIcons();
    runSplash();
    initSmoothNavigation();
    document.dispatchEvent(new Event('layout:ready'));

    const isAsyncPage = ['home', 'collections', 'collection', 'product'].includes(document.body?.dataset?.page || '');
    if (!isAsyncPage) {
      revealPage();
    } else {
      revealSafetyTimer = setTimeout(revealPage, 550);
    }

    // Quietly refresh cached categories in background for subsequent page loads
    getCategories().then((freshCats) => {
      if (!Array.isArray(freshCats) || !freshCats.length) return;
      const menu = document.getElementById('collections-dropdown-menu');
      if (menu) {
        menu.innerHTML = freshCats.map(c => `
          <a href="/collection.html?id=${encodeURIComponent(c.id)}"
             role="menuitem"
             class="site-dropdown-item ${CURRENT === 'collection' && QUERY_ID === c.id ? 'is-all' : ''}">
              ${esc(c.name)}
          </a>`).join('') +
          `<div class="my-1.5 border-t border-slate-200/80"></div>
          <a href="/collections.html" role="menuitem" class="site-dropdown-item is-all">
              View All Collections →
          </a>`;
      }
      const mobMenu = document.getElementById('mobile-collections-list');
      if (mobMenu) {
        mobMenu.innerHTML = freshCats.map(c => `
          <a href="/collection.html?id=${encodeURIComponent(c.id)}"
             class="mobile-collection-link ${CURRENT === 'collection' && QUERY_ID === c.id ? 'is-active' : ''}">
              <span class="mobile-collection-dot"></span>
              <span class="mobile-collection-name">${esc(c.name)}</span>
          </a>`).join('');
      }
    }).catch(() => {});
  }

  // Hidden Desktop Admin Portal shortcut: Ctrl + Shift + S (or Cmd + Shift + S on macOS)
  document.addEventListener('keydown', (e) => {
    const isS = (e.key && e.key.toLowerCase() === 's') || e.code === 'KeyS';
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && isS) {
      e.preventDefault();
      try { sessionStorage.setItem('studio_nav_transition', String(Date.now())); } catch (err) {}
      document.documentElement.classList.add('is-page-leaving');
      setTimeout(() => { window.location.assign('/admin/'); }, 140);
    }
  });

  document.addEventListener('DOMContentLoaded', mountLayout);
  window.SB = { esc, formatPrice, mediaUrl, getProducts, getCategories, getCovers, WHATSAPP, mountLayout, markPageReady };
})();
