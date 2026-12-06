/* Shizz Bliss — shared layout (header / footer / cart drawer) + data helpers. Replaces the PHP includes. */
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

  async function getJSON(url, fallback) {
    try {
      const r = await fetch(url, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      return await r.json();
    } catch (e) {
      if (fallback) {
        const r2 = await fetch(fallback, { cache: 'no-store' });
        return await r2.json();
      }
      throw e;
    }
  }
  // Live data comes from the server API (editable via /admin). Falls back to the bundled JSON files.
  try { localStorage.removeItem('shizz_custom_products'); } catch (e) {}
  const getProducts = () => getJSON('/api/products', '/data/products.json');
  const getCategories = () => getJSON('/data/categories.json');

  const cls = (name, on, off) => (CURRENT === name ? on : off);
  const clsIn = (names, on, off) => (names.includes(CURRENT) ? on : off);

  function headerHTML(cats) {
    return `<!-- App-Style Splash Preloader (YouTube / Modern App Style) -->
    <style>
        /* Block scroll and hide main content during splash */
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
            background: linear-gradient(135deg, #d4af37 0%, #e8729a 28%, #a78bfa 55%, #60a5fa 78%, #34d399 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            display: inline-block;
        }
        .splash-circular-aura {
            position: absolute;
            width: 140px;
            height: 140px;
            border-radius: 50%;
            background: conic-gradient(from 0deg, #d4af37, #e8729a, #a78bfa, #60a5fa, #34d399, #d4af37);
            filter: blur(24px);
            opacity: 0.55;
            animation: rotateAura 6s linear infinite;
            pointer-events: none;
            z-index: 0;
        }
    </style>

    <div id="app-splash-screen">
        <div class="flex flex-col items-center text-center px-6 max-w-md relative z-10">
            
            <!-- Circular Aura Shadow + Center Logo -->
            <div class="relative flex items-center justify-center mb-6">
                <!-- Circular Ambient Gradient Shadow Aura -->
                <div class="splash-circular-aura"></div>

                <!-- Logo Container with Rainbow Border Ring -->
                <div class="splash-logo-anim relative z-10 shrink-0 rounded-full p-[2.5px] shadow-[0_0_40px_rgba(212,175,55,0.4)]"
                     style="background: linear-gradient(135deg, #d4af37, #e8729a, #a78bfa, #60a5fa, #34d399, #d4af37)">
                    <div class="w-20 h-20 md:w-24 md:h-24 rounded-full overflow-hidden bg-black p-0.5">
                        <img src="/assets/images/WhatsApp_Image_2026-04-19_at_6.43.48_PM_(1)_1776668685304.jpeg"
                             alt="Shumail's Shizz Bliss Logo"
                             class="w-full h-full object-cover rounded-full"
                             onerror="this.src='/assets/images/hero.png'">
                    </div>
                </div>
            </div>

            <!-- Greeting Text -->
            <span class="text-[10px] md:text-xs uppercase tracking-[0.4em] text-[#d4af37] font-semibold mb-2">
                Welcome to
            </span>
            <h1 class="font-serif text-2xl md:text-4xl tracking-wide font-semibold mb-2 leading-tight">
                <span class="splash-rainbow-text">Shumail Resin and Artwork</span>
            </h1>
            <p class="text-[11px] text-gray-400 font-light tracking-widest uppercase mb-8">
                Luxury Handcrafted Essentials
            </p>

            <!-- YouTube / App Style Rainbow Loading Bar -->
            <div class="w-52 h-[3px] bg-white/10 rounded-full overflow-hidden p-[0.5px]">
                <div id="splash-progress-bar" class="h-full w-0 rounded-full"
                     style="background: linear-gradient(90deg, #d4af37, #e8729a, #a78bfa, #60a5fa, #34d399); transition: width 2s cubic-bezier(0.2, 0.8, 0.2, 1);"></div>
            </div>
            
            <span class="text-[9px] uppercase tracking-widest text-gray-500 font-mono mt-3">Loading Experience...</span>
        </div>
    </div>

    <!-- Global Header -->
    <header id="main-header" class="fixed top-0 w-full z-50 transition-all duration-500 bg-transparent py-5">
        <div class="container mx-auto px-6 md:px-12 flex items-center justify-between">
            
            <!-- Logo + Brand Name -->
            <a href="/" class="flex items-center gap-3 z-50 group">
                <div class="shrink-0 rounded-full p-[2.5px] transition-all duration-300"
                     style="background: linear-gradient(135deg, #d4af37, #e8729a, #a78bfa, #60a5fa, #34d399, #d4af37)">
                    <div class="w-11 h-11 rounded-full overflow-hidden bg-[#0c0c14]">
                        <img src="/assets/images/WhatsApp_Image_2026-04-19_at_6.43.48_PM_(1)_1776668685304.jpeg"
                             alt="Shumail's Shizz Bliss Studio Logo"
                             class="w-full h-full object-cover"
                             onerror="this.src='/assets/images/hero.png'">
                    </div>
                </div>
                <div class="flex flex-col leading-tight">
                    <span class="font-serif text-sm md:text-base tracking-widest text-primary font-semibold uppercase">
                        Shumail's Shizz Bliss
                    </span>
                    <span class="text-[9px] md:text-[10px] tracking-[0.25em] text-muted-foreground uppercase font-light">
                        Premium Handcrafted Essentials
                    </span>
                </div>
            </a>

            <!-- Desktop Nav (Exact Original Layout) -->
            <nav class="hidden md:flex items-center gap-7">
                <a href="/" 
                   class="text-xs tracking-wider uppercase transition-colors hover:text-primary ${cls('index','text-primary','text-muted-foreground')}">
                    Home
                </a>

                <!-- Collections Dropdown -->
                <div class="relative" id="collections-dropdown-wrap">
                    <button id="collections-dropdown-btn" 
                            class="flex items-center gap-1 text-xs tracking-wider uppercase transition-colors hover:text-primary ${clsIn(['collections', 'collection'],'text-primary','text-muted-foreground')}">
                        <span>Collections</span>
                        <i data-lucide="chevron-down" id="collections-chevron" class="w-3 h-3 transition-transform"></i>
                    </button>
                    <div id="collections-dropdown-menu" 
                         class="hidden absolute top-full mt-3 left-1/2 -translate-x-1/2 bg-background/95 backdrop-blur-md border border-border/50 rounded-sm shadow-lg min-w-[180px] py-2 z-50">
                        ${cats.map(c => `
                            <a href="/collection.html?id=${encodeURIComponent(c.id)}" 
                               class="block px-5 py-2.5 text-xs tracking-widest uppercase text-muted-foreground hover:text-primary hover:bg-primary/5 transition-colors">
                                ${esc(c.name)}
                            </a>
                        `).join('')}
                        <div class="border-t border-border/30 mt-2 pt-2">
                            <a href="/collections.html" 
                               class="block px-5 py-2.5 text-xs tracking-widest uppercase text-primary/70 hover:text-primary hover:bg-primary/5 transition-colors">
                                View All
                            </a>
                        </div>
                    </div>
                </div>

                <a href="/custom-orders.html" 
                   class="text-xs tracking-wider uppercase transition-all duration-300 hover:text-primary relative after:absolute after:bottom-[-4px] after:left-0 after:h-[1.5px] after:w-0 after:bg-gradient-to-r after:from-[#d4af37] after:via-[#e8729a] after:to-[#a78bfa] after:transition-all after:duration-500 hover:after:w-full ${cls('custom-orders','text-primary after:w-full','text-muted-foreground')}">
                    Bespoke Orders
                </a>

                <a href="/about.html" 
                   class="text-xs tracking-wider uppercase transition-all duration-300 hover:text-primary relative after:absolute after:bottom-[-4px] after:left-0 after:h-[1.5px] after:w-0 after:bg-gradient-to-r after:from-[#d4af37] after:via-[#e8729a] after:to-[#a78bfa] after:transition-all after:duration-500 hover:after:w-full ${cls('about','text-primary after:w-full','text-muted-foreground')}">
                    Our Story
                </a>

                <a href="/contact.html" 
                   class="text-xs tracking-wider uppercase transition-all duration-300 hover:text-primary relative after:absolute after:bottom-[-4px] after:left-0 after:h-[1.5px] after:w-0 after:bg-gradient-to-r after:from-[#d4af37] after:via-[#e8729a] after:to-[#a78bfa] after:transition-all after:duration-500 hover:after:w-full ${cls('contact','text-primary after:w-full','text-muted-foreground')}">
                    Contact
                </a>

                <!-- Cart Icon -->
                <button data-action="open-cart" 
                        class="relative text-muted-foreground hover:text-primary transition-all duration-300 hover:scale-125 active:scale-95 p-1" 
                        aria-label="Open cart">
                    <i data-lucide="shopping-bag" class="w-[18px] h-[18px]"></i>
                    <span id="cart-badge" 
                          class="hidden absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center text-black leading-none" 
                          style="background: linear-gradient(135deg, #d4af37, #e8729a)">
                        0
                    </span>
                </button>

                <a href="/custom-orders.html" 
                   class="border border-primary/50 text-primary hover:bg-primary hover:text-primary-foreground transition-all duration-500 hover:scale-105 hover:shadow-[0_0_20px_rgba(212,175,55,0.5)] active:scale-95 tracking-widest uppercase text-[10px] px-4 py-2 rounded-sm">
                    Commission
                </a>

                <!-- Admin Lock Shortcut -->
                <a href="/admin/" title="Admin Portal" 
                   class="text-muted-foreground/40 hover:text-primary transition-colors p-1">
                    <i data-lucide="lock" class="w-3.5 h-3.5"></i>
                </a>
            </nav>

            <!-- Mobile & Tablet Controls (Visible on mobile/tablet) -->
            <div class="md:hidden flex items-center gap-4 z-50">
                <button data-action="open-cart" 
                        class="relative text-muted-foreground hover:text-primary transition-all duration-300 hover:scale-125 active:scale-95 p-1" 
                        aria-label="Open cart">
                    <i data-lucide="shopping-bag" class="w-5 h-5"></i>
                    <span id="cart-badge-mobile" 
                          class="hidden absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center text-black leading-none" 
                          style="background: linear-gradient(135deg, #d4af37, #e8729a)">
                        0
                    </span>
                </button>

                <button id="mobile-menu-toggle" class="text-foreground hover:text-primary transition-colors p-1" aria-label="Toggle Menu">
                    <i data-lucide="menu" id="menu-icon-open" class="w-6 h-6"></i>
                    <i data-lucide="x" id="menu-icon-close" class="w-6 h-6 hidden"></i>
                </button>
            </div>
        </div>
    </header>

    <!-- Mobile Slide-over Drawer (Supreme Z-Index so it appears above all banners, hero & pictures) -->
    <!-- Backdrop -->
    <div id="mobile-backdrop" onclick="closeMobileMenu()" class="fixed inset-0 bg-black/85 z-[99998] backdrop-blur-md opacity-0 pointer-events-none transition-opacity duration-300"></div>

    <!-- Slide-over Menu Panel -->
    <div id="mobile-menu" class="fixed top-0 right-0 h-full w-full max-w-sm sm:max-w-md bg-[#0a0a0d] border-l border-white/10 z-[99999] flex flex-col shadow-[0_0_80px_rgba(0,0,0,0.95)] translate-x-full transition-transform duration-300 ease-in-out">
        
        <!-- Drawer Header -->
        <div class="flex items-center justify-between px-6 py-5 border-b border-white/10 shrink-0">
            <div class="flex items-center gap-3">
                <div class="w-8 h-8 rounded-full p-[1.5px]" style="background: linear-gradient(135deg, #d4af37, #e8729a, #60a5fa)">
                    <div class="w-full h-full rounded-full overflow-hidden bg-black">
                        <img src="/assets/images/WhatsApp_Image_2026-04-19_at_6.43.48_PM_(1)_1776668685304.jpeg" alt="" class="w-full h-full object-cover">
                    </div>
                </div>
                <h2 class="font-serif text-lg tracking-wide text-white">Menu & Studio</h2>
            </div>
            <button type="button" id="mobile-menu-close-btn" onclick="closeMobileMenu()" class="text-gray-400 hover:text-white transition-colors p-2 -mr-2" aria-label="Close menu">
                <i data-lucide="x" class="w-6 h-6"></i>
            </button>
        </div>

        <!-- Drawer Content Navigation -->
        <div class="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            <nav class="flex flex-col space-y-2">
                
                <!-- Home Link -->
                <a href="/" class="flex items-center justify-between text-base font-serif tracking-wider uppercase text-white hover:text-[#d4af37] py-2.5 border-b border-white/5 transition-colors">
                    <span>Home</span>
                    <i data-lucide="home" class="w-4 h-4 text-gray-500"></i>
                </a>

                <!-- Collections Accordion in Mobile Menu -->
                <div class="py-2.5 border-b border-white/5 space-y-3">
                    <div class="flex items-center justify-between text-xs uppercase tracking-widest text-[#d4af37] font-semibold">
                        <span>Collections</span>
                        <a href="/collections.html" class="text-[10px] text-gray-400 hover:text-white uppercase tracking-wider">Explore All →</a>
                    </div>
                    
                    <div class="grid grid-cols-1 gap-2 pl-2">
                        ${cats.map(c => `
                            <a href="/collection.html?id=${encodeURIComponent(c.id)}" 
                               class="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] text-xs tracking-wider uppercase text-gray-300 hover:text-white transition-colors">
                                <span class="w-1.5 h-1.5 rounded-full bg-[#d4af37]"></span>
                                <span>${esc(c.name)}</span>
                            </a>
                        `).join('')}
                    </div>
                </div>

                <!-- Main Pages -->
                <a href="/custom-orders.html" class="flex items-center justify-between text-sm tracking-wider uppercase text-gray-200 hover:text-[#d4af37] py-2.5 border-b border-white/5 transition-colors">
                    <span>Bespoke Orders</span>
                    <i data-lucide="sparkles" class="w-4 h-4 text-[#e8729a]"></i>
                </a>

                <a href="/about.html" class="flex items-center justify-between text-sm tracking-wider uppercase text-gray-200 hover:text-[#d4af37] py-2.5 border-b border-white/5 transition-colors">
                    <span>Our Story</span>
                    <i data-lucide="book-open" class="w-4 h-4 text-[#60a5fa]"></i>
                </a>

                <a href="/contact.html" class="flex items-center justify-between text-sm tracking-wider uppercase text-gray-200 hover:text-[#d4af37] py-2.5 border-b border-white/5 transition-colors">
                    <span>Contact</span>
                    <i data-lucide="send" class="w-4 h-4 text-[#34d399]"></i>
                </a>

                <!-- Admin Link -->
                <a href="/admin/" class="flex items-center justify-between text-xs uppercase tracking-widest text-[#d4af37]/80 hover:text-[#d4af37] py-2.5 transition-colors">
                    <span class="flex items-center gap-2">
                        <i data-lucide="shield-check" class="w-4 h-4 text-[#d4af37]"></i>
                        Admin Suite
                    </span>
                    <span class="text-[10px] text-gray-500 font-mono">Secure</span>
                </a>
            </nav>
        </div>

        <!-- Drawer Footer with Rainbow divider -->
        <div class="border-t border-white/10 px-6 py-5 space-y-3 bg-[#0a0a0d] shrink-0">
            <div class="w-full h-[1.5px] mb-2" style="background: linear-gradient(90deg, #d4af37, #e8729a, #a78bfa, #60a5fa, #34d399)"></div>

            <a href="/custom-orders.html" 
               class="block w-full py-3.5 text-center font-bold uppercase tracking-widest text-xs text-black transition-all active:scale-95 shadow-lg"
               style="background: linear-gradient(135deg, #d4af37, #e8729a, #a78bfa)">
                Commission Your Vision
            </a>
            <p class="text-center text-[10px] text-gray-500 tracking-widest uppercase">Karachi, Pakistan • Global Shipping</p>
        </div>
    </div>

    `;
  }
  function footerHTML() {
    return `<!-- Global Footer -->
    <footer class="bg-secondary py-20 mt-24 border-t border-border/30">
        <div class="container mx-auto px-6 md:px-12 grid grid-cols-1 md:grid-cols-4 gap-12">
            
            <div class="md:col-span-2">
                <a href="/" class="flex items-center gap-4 mb-6 group w-fit">
                    <div class="w-16 h-16 rounded-full overflow-hidden border-2 border-primary/60 group-hover:border-primary transition-colors shrink-0">
                        <img src="/assets/images/WhatsApp_Image_2026-04-19_at_6.43.48_PM_1776668676095.jpeg" 
                             alt="Shumail's Shizz Bliss Studio" 
                             class="w-full h-full object-cover"
                             onerror="this.src='/assets/images/hero.png'">
                    </div>
                    <div class="flex flex-col">
                        <span class="font-serif text-lg tracking-widest text-primary font-semibold uppercase leading-tight">
                            Shumail's Shizz Bliss Studio
                        </span>
                        <span class="text-[10px] tracking-[0.2em] text-muted-foreground uppercase font-light mt-0.5">
                            Premium Handcrafted Essentials
                        </span>
                    </div>
                </a>
                <p class="text-muted-foreground text-sm leading-relaxed max-w-sm mb-6 font-light">
                    Curating soul-stirring art and sensory experiences that transform everyday spaces into galleries of elegance. Based in Karachi, Pakistan — serving the world.
                </p>
                <p class="text-xs text-muted-foreground/60 uppercase tracking-widest font-mono">
                    Scented Candles &nbsp;|&nbsp; Resin Art &nbsp;|&nbsp; Vinyl Stickers
                </p>
                <p class="text-xs text-muted-foreground/50 uppercase tracking-widest font-mono mt-2">
                    Global Shipping • Art without borders
                </p>
            </div>

            <div>
                <h4 class="font-serif text-base text-foreground mb-6 tracking-wider">Collections</h4>
                <ul class="space-y-4">
                    <li><a href="/collection.html?id=resin-art" class="text-muted-foreground hover:text-primary transition-colors text-sm uppercase tracking-wider">Resin Art</a></li>
                    <li><a href="/collection.html?id=scented-candles" class="text-muted-foreground hover:text-primary transition-colors text-sm uppercase tracking-wider">Scented Candles</a></li>
                    <li><a href="/collection.html?id=vinyl-stickers" class="text-muted-foreground hover:text-primary transition-colors text-sm uppercase tracking-wider">Vinyl Stickers</a></li>
                    <li><a href="/collection.html?id=jewelry" class="text-muted-foreground hover:text-primary transition-colors text-sm uppercase tracking-wider">Jewelry</a></li>
                </ul>
            </div>

            <div>
                <h4 class="font-serif text-base text-foreground mb-6 tracking-wider">Studio</h4>
                <ul class="space-y-4">
                    <li><a href="/about.html" class="text-muted-foreground hover:text-primary transition-colors text-sm uppercase tracking-wider">Our Story</a></li>
                    <li><a href="/custom-orders.html" class="text-muted-foreground hover:text-primary transition-colors text-sm uppercase tracking-wider">Bespoke Orders</a></li>
                    <li><a href="/collections.html" class="text-muted-foreground hover:text-primary transition-colors text-sm uppercase tracking-wider">All Collections</a></li>
                    <li><a href="/contact.html" class="text-muted-foreground hover:text-primary transition-colors text-sm uppercase tracking-wider">Contact</a></li>
                </ul>
            </div>

        </div>

        <div class="container mx-auto px-6 md:px-12 mt-16 pt-8 border-t border-border/20 flex flex-col md:flex-row items-center justify-between">
            <p class="text-xs text-muted-foreground/60 tracking-wider">
                © ${new Date().getFullYear()} Shumail's Shizz Bliss Studio. All rights reserved.
            </p>
            <p class="text-xs text-muted-foreground/60 tracking-wider mt-4 md:mt-0">
                Crafted with reverence in Karachi, Pakistan.
            </p>
        </div>
    </footer>

    `;
  }
  function cartHTML() {
    return `<!-- Cart Backdrop -->
<div id="cart-backdrop" class="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm opacity-0 pointer-events-none transition-opacity duration-300"></div>

<!-- Slide-over Drawer -->
<div id="cart-drawer" class="fixed top-0 right-0 h-full w-full max-w-md bg-[#0f0f0f] border-l border-border/40 z-50 flex flex-col shadow-2xl translate-x-full transition-transform duration-300 ease-in-out">
    
    <!-- Header -->
    <div class="flex items-center justify-between px-6 py-5 border-b border-border/40">
        <div class="flex items-center gap-3">
            <i data-lucide="shopping-bag" class="w-5 h-5 text-primary"></i>
            <h2 class="font-serif text-lg tracking-wide text-foreground">Your Collection</h2>
            <span id="cart-drawer-badge" class="hidden text-xs rounded-full px-2 py-0.5 font-medium text-black" style="background: linear-gradient(135deg, #d4af37, #e8729a)">
                0
            </span>
        </div>
        <button id="cart-close-btn" class="text-muted-foreground hover:text-foreground transition-colors p-1" aria-label="Close cart">
            <i data-lucide="x" class="w-5 h-5"></i>
        </button>
    </div>

    <!-- Items List -->
    <div class="flex-1 overflow-y-auto py-4 px-6 space-y-5">
        <!-- Empty state -->
        <div id="cart-empty-state" class="flex flex-col items-center justify-center h-full text-center gap-4 py-20">
            <i data-lucide="shopping-bag" class="w-12 h-12 text-muted-foreground/30"></i>
            <p class="text-muted-foreground font-light text-sm">Your collection is empty.</p>
            <button onclick="closeCart()" class="text-xs uppercase tracking-widest text-primary border-b border-primary pb-0.5 hover:opacity-80 transition-opacity">
                Explore Collections
            </button>
        </div>

        <!-- Populated items -->
        <div id="cart-items-container" class="space-y-4"></div>
    </div>

    <!-- Footer -->
    <div id="cart-drawer-footer" class="border-t border-border/40 px-6 py-6 space-y-4 bg-[#0c0c0c] hidden">
        <!-- Rainbow divider -->
        <div class="w-full h-[1px]" style="background: linear-gradient(90deg, #d4af37, #e8729a, #a78bfa, #60a5fa, #34d399)"></div>

        <div class="flex items-center justify-between">
            <span class="text-sm uppercase tracking-widest text-muted-foreground">Order Total</span>
            <span id="cart-subtotal" class="font-serif text-2xl text-foreground">Rs. 0</span>
        </div>

        <p class="text-xs text-muted-foreground font-light leading-relaxed">
            Our team confirms your order within 24 hours. Free delivery across Karachi.
        </p>

        <!-- Confirm Order Button (primary) -->
        <button onclick="openOrderModal()"
           class="w-full h-14 rounded-none text-sm tracking-widest uppercase font-semibold flex items-center justify-center gap-3 text-black transition-all hover:opacity-95 active:scale-[0.98]"
           style="background: linear-gradient(135deg, #d4af37, #e8729a, #a78bfa)">
            <i data-lucide="package-check" class="w-5 h-5"></i>
            <span>Confirm My Order</span>
        </button>

        <!-- WhatsApp alternate -->
        <a id="cart-whatsapp-btn" href="#" target="_blank"
           class="w-full h-11 rounded-none text-xs tracking-widest uppercase font-semibold flex items-center justify-center gap-2 border border-[#25D366]/40 text-[#25D366] hover:bg-[#25D366]/10 transition-all">
            <i data-lucide="message-circle" class="w-4 h-4"></i>
            <span>Order via WhatsApp Instead</span>
        </a>

        <button onclick="clearCart()" class="w-full text-xs uppercase tracking-widest text-muted-foreground hover:text-red-400 transition-colors py-1">
            Clear Cart
        </button>
    </div>

</div>

<!-- ============================================================
     ORDER CONFIRMATION MODAL
     ============================================================ -->
<div id="order-modal" class="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 hidden">
    <!-- Backdrop -->
    <div onclick="closeOrderModal()" class="absolute inset-0 bg-black/75 backdrop-blur-sm"></div>

    <!-- Panel -->
    <div class="relative bg-[#0f0f0f] border border-white/10 w-full sm:max-w-lg sm:rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">

        <!-- Modal Header -->
        <div class="px-6 pt-6 pb-4 border-b border-white/10 flex items-center justify-between shrink-0">
            <div>
                <div class="h-[2px] w-10 mb-3" style="background: linear-gradient(90deg, #d4af37, #e8729a)"></div>
                <h3 class="font-serif text-xl text-white tracking-wide">Confirm Your Order</h3>
                <p class="text-xs text-gray-400 mt-1">We'll deliver it right to your door ✨</p>
            </div>
            <button onclick="closeOrderModal()" class="text-gray-500 hover:text-white transition p-1">
                <i data-lucide="x" class="w-5 h-5"></i>
            </button>
        </div>

        <!-- Order Summary (compact) -->
        <div id="modal-order-summary" class="px-6 py-3 bg-black/20 border-b border-white/5 text-xs text-gray-300 max-h-28 overflow-y-auto shrink-0">
            <!-- filled by JS -->
        </div>

        <!-- Form -->
        <form id="order-form" class="overflow-y-auto flex-1" onsubmit="submitOrder(event)">
            <div class="px-6 py-5 space-y-4">

                <div class="grid grid-cols-2 gap-4">
                    <div class="col-span-2">
                        <label class="block text-[10px] uppercase tracking-widest text-gray-400 mb-1.5">Full Name *</label>
                        <input type="text" id="order-name" required placeholder="e.g. Amna Malik"
                               class="w-full bg-[#1a1a1a] border border-white/10 text-white text-sm px-4 py-3 focus:outline-none focus:border-[#d4af37] placeholder-gray-600 transition">
                    </div>

                    <div class="col-span-2 sm:col-span-1">
                        <label class="block text-[10px] uppercase tracking-widest text-gray-400 mb-1.5">Phone / WhatsApp *</label>
                        <input type="tel" id="order-phone" required placeholder="+92 3XX XXXXXXX"
                               class="w-full bg-[#1a1a1a] border border-white/10 text-white text-sm px-4 py-3 focus:outline-none focus:border-[#d4af37] placeholder-gray-600 transition">
                    </div>

                    <div class="col-span-2 sm:col-span-1">
                        <label class="block text-[10px] uppercase tracking-widest text-gray-400 mb-1.5">City *</label>
                        <input type="text" id="order-city" required placeholder="e.g. Karachi"
                               class="w-full bg-[#1a1a1a] border border-white/10 text-white text-sm px-4 py-3 focus:outline-none focus:border-[#d4af37] placeholder-gray-600 transition">
                    </div>

                    <div class="col-span-2">
                        <label class="block text-[10px] uppercase tracking-widest text-gray-400 mb-1.5">Delivery Address *</label>
                        <textarea id="order-address" required rows="2" placeholder="House/Flat no., Street, Area..."
                                  class="w-full bg-[#1a1a1a] border border-white/10 text-white text-sm px-4 py-3 focus:outline-none focus:border-[#d4af37] placeholder-gray-600 transition resize-none"></textarea>
                    </div>

                    <div class="col-span-2">
                        <label class="block text-[10px] uppercase tracking-widest text-gray-400 mb-1.5">Special Instructions <span class="text-gray-600">(optional)</span></label>
                        <textarea id="order-notes" rows="2" placeholder="Any special requests, packaging notes, gift wrapping..."
                                  class="w-full bg-[#1a1a1a] border border-white/10 text-white text-sm px-4 py-3 focus:outline-none focus:border-[#d4af37] placeholder-gray-600 transition resize-none"></textarea>
                    </div>
                </div>

            </div>

            <!-- Modal Footer -->
            <div class="px-6 pb-6 space-y-3 shrink-0">
                <div class="flex items-center justify-between py-2 border-t border-white/5">
                    <span class="text-xs text-gray-400 uppercase tracking-widest">Total</span>
                    <span id="modal-total" class="font-serif text-lg text-white"></span>
                </div>

                <button type="submit" id="order-submit-btn"
                        class="w-full h-14 rounded-none text-sm tracking-widest uppercase font-bold flex items-center justify-center gap-3 text-black transition-all hover:opacity-95 active:scale-[0.98]"
                        style="background: linear-gradient(135deg, #d4af37, #e8729a, #a78bfa)">
                    <i data-lucide="check-circle" class="w-5 h-5"></i>
                    <span id="order-submit-text">Place My Order</span>
                </button>
                <p class="text-center text-[10px] text-gray-600">We'll confirm via WhatsApp or call within 24 hours</p>
            </div>
        </form>

    </div>
</div>

<!-- ============================================================
     ORDER SUCCESS MODAL
     ============================================================ -->
<div id="order-success-modal" class="fixed inset-0 z-[70] flex items-center justify-center p-4 hidden">
    <div class="absolute inset-0 bg-black/80 backdrop-blur-sm"></div>
    <div class="relative bg-[#0f0f0f] border border-white/10 sm:rounded-2xl p-8 max-w-sm w-full text-center space-y-5 shadow-2xl">
        <!-- Animated checkmark ring -->
        <div class="mx-auto w-20 h-20 rounded-full flex items-center justify-center" style="background: linear-gradient(135deg, #d4af37, #e8729a)">
            <div class="w-[74px] h-[74px] rounded-full bg-[#0f0f0f] flex items-center justify-center">
                <i data-lucide="package-check" class="w-8 h-8 text-[#d4af37]"></i>
            </div>
        </div>
        <div>
            <p class="text-[10px] uppercase tracking-widest text-[#d4af37] mb-1">Order Confirmed!</p>
            <h3 class="font-serif text-2xl text-white">Shukria! 🌸</h3>
            <p class="text-sm text-gray-400 mt-2 leading-relaxed">Your order has been received. We'll reach out within <strong class="text-white">24 hours</strong> to confirm your delivery.</p>
        </div>
        <div id="success-order-id" class="py-2 px-4 bg-white/5 border border-white/10 text-xs text-gray-300 font-mono"></div>
        <button onclick="closeSuccessModal()"
                class="w-full py-3 rounded-none text-xs uppercase tracking-widest font-bold text-black transition"
                style="background: linear-gradient(135deg, #d4af37, #e8729a)">
            Continue Exploring
        </button>
    </div>
</div>

<!-- Fly-to-cart animation element (injected dynamically) -->
<div id="fly-item" class="fixed pointer-events-none z-[999] hidden">
    <div class="w-16 h-16 rounded-full overflow-hidden border-2 border-[#d4af37] shadow-2xl">
        <img id="fly-item-img" src="" alt="" class="w-full h-full object-cover">
    </div>
</div>

<!-- Add-to-cart toast -->
<div id="cart-toast" class="fixed bottom-6 left-1/2 -translate-x-1/2 z-[80] hidden">
    <div class="flex items-center gap-3 bg-[#141414] border border-[#d4af37]/40 px-5 py-3 shadow-2xl text-sm text-white font-light">
        <i data-lucide="check" class="w-4 h-4 text-[#d4af37] shrink-0"></i>
        <span id="toast-text">Added to your collection</span>
    </div>
</div>
`;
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

  async function mountLayout() {
    let cats = [];
    try { cats = await getCategories(); } catch (e) {}
    const top = document.getElementById('site-header');
    const bot = document.getElementById('site-footer');
    if (top) top.outerHTML = headerHTML(cats);
    if (bot) bot.outerHTML = footerHTML() + cartHTML();
    if (window.lucide) window.lucide.createIcons();
    runSplash();
    document.dispatchEvent(new Event('layout:ready'));
  }

  document.addEventListener('DOMContentLoaded', mountLayout);
  window.SB = { esc, formatPrice, mediaUrl, getProducts, getCategories, WHATSAPP, mountLayout };
})();
