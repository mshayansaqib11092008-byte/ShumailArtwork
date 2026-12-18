/* Shizz Bliss — client-side page renderers (replace the PHP loops). */
(function () {
  'use strict';
  const { esc, formatPrice, mediaUrl, getProducts, getCategories, getCovers } = window.SB;

  const CAT_ACCENT = {
    'resin-art': { color: '#e879f9', glow: 'rgba(232,121,249,0.25)' },
    'scented-candles': { color: '#f5b841', glow: 'rgba(245,184,65,0.22)' },
    'vinyl-stickers': { color: '#22d3ee', glow: 'rgba(34,211,238,0.22)' },
    'jewelry': { color: '#8b5cf6', glow: 'rgba(139,92,246,0.24)' },
    'creators-studio': { color: '#38bdf8', glow: 'rgba(56,189,248,0.20)' },
  };
  const DEFAULT_ACCENT = { color: '#38bdf8', glow: 'rgba(56,189,248,0.22)' };
  const PROMISES = [
    { numeral: 'I.', label: 'Global Shipping', text: 'Art without borders. Delivering our masterpieces safely to discerning collectors worldwide.', color: '#22d3ee' },
    { numeral: 'II.', label: 'Bespoke Custom Orders', text: 'Every vision deserves its own masterpiece. Commission works tailored to your space and soul.', color: '#e879f9' },
    { numeral: 'III.', label: 'Hand-crafted Quality', text: 'Made by hand, made to last generations. Unhurried, tactile, and deeply rare craftsmanship.', color: '#f1f5f9' },
  ];

  const $ = (id) => document.getElementById(id);
  const icons = () => { if (window.lucide) window.lucide.createIcons(); };
  const onReady = (fn) => document.addEventListener('layout:ready', fn);
  const HERO_ERR = "this.src='/assets/images/hero.png'";
  const safeMediaUrl = (p) => {
    const raw = mediaUrl(p);
    if (/^(javascript|vbscript|data:text|data:application):/i.test(raw)) return '/assets/images/hero.png';
    return raw;
  };

  const cartPayload = (p) => esc(JSON.stringify({ id: p.id, name: p.name, price: p.price, image: safeMediaUrl(p.image) }));

  function productCard(p) {
    const badge = p.isCustom ? 'Bespoke' : (p.video ? 'Video' : 'Artisan');
    const href = '/product.html?id=' + encodeURIComponent(p.id);
    return `
<div class="eco-product-card group" data-reveal data-tilt="subtle">
  <div class="eco-img-box">
    <span class="eco-badge-pill">${badge}</span>
    <a href="${href}" class="block w-full h-full">
      <img src="${esc(mediaUrl(p.image))}" alt="${esc(p.name)}" loading="lazy"
           class="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" onerror="${HERO_ERR}">
    </a>
    <div class="eco-gradient-line"></div>
  </div>
  <div class="flex items-center gap-1 sm:gap-1.5 mb-1.5 sm:mb-2 px-0.5">
    <span class="eco-swatch-dot" style="background:linear-gradient(135deg,#0f172a,#64748b);" title="Obsidian Chrome"></span>
    <span class="eco-swatch-dot" style="background:#22d3ee;" title="Iridescent Cyan"></span>
    <span class="eco-swatch-dot" style="background:#e879f9;" title="Prism Magenta"></span>
    <span class="eco-swatch-dot" style="background:#e5be63;" title="Champagne Gold"></span>
  </div>
  <a href="${href}" class="block mb-1 sm:mb-1.5 px-0.5 flex-1"><h3 class="eco-title">${esc(p.name)}</h3></a>
  <div class="flex items-center justify-between pt-1.5 sm:pt-2 border-t border-white/5 mt-auto px-0.5">
    <span class="eco-price text-[11px] sm:text-xs md:text-sm tracking-tight">${formatPrice(p.price)}</span>
    <button type="button" data-cart="${cartPayload(p)}" class="eco-btn-cart active:scale-95" aria-label="Add ${esc(p.name)} to Cart">
      <i data-lucide="plus" class="w-3 h-3 sm:w-3.5 sm:h-3.5"></i><span>Cart</span>
    </button>
  </div>
</div>`;
  }

  // Smooth scroll buttons (prevents location.hash changes from reloading preview routes)
  document.addEventListener('click', (e) => {
    const scrollBtn = e.target.closest('[data-scroll-target]');
    if (scrollBtn) {
      const target = document.getElementById(scrollBtn.getAttribute('data-scroll-target'));
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const btn = e.target.closest('[data-cart]');
    if (!btn) return;
    try { window.addToCart(JSON.parse(btn.getAttribute('data-cart')), 1, btn); } catch (err) { console.error(err); }
  });

  /* ---------- Home ---------- */
  async function renderHome() {
    const [cats, products, covers] = await Promise.all([
      getCategories(),
      getProducts(),
      typeof getCovers === 'function' ? getCovers().catch(() => null) : Promise.resolve(null),
    ]);
    if (covers) {
      const desktopSource = document.querySelector('.hero-atelier-picture source');
      const mobileImg = $('hero-atelier-img');
      if (desktopSource && covers.homeDesktopHero) {
        const nextDesktop = mediaUrl(covers.homeDesktopHero);
        if (desktopSource.getAttribute('srcset') !== nextDesktop) {
          desktopSource.setAttribute('srcset', nextDesktop);
        }
      }
      if (mobileImg && covers.homeMobileHero) {
        const nextMobile = mediaUrl(covers.homeMobileHero);
        if (mobileImg.getAttribute('src') !== nextMobile) {
          mobileImg.setAttribute('src', nextMobile);
        }
      }
    }
    $('promises').innerHTML = PROMISES.map((p, idx) => `
      <div class="promise-card-item" data-reveal style="--reveal-delay:${idx * 75}ms">
        <span class="font-serif italic text-2xl mb-4" style="color:${p.color}">${p.numeral}</span>
        <div class="w-8 h-[2px] rounded-full mb-5" style="background:${p.color}"></div>
        <h3 class="uppercase tracking-widest text-sm mb-4 text-foreground">${p.label}</h3>
        <p class="text-muted-foreground font-light text-sm max-w-xs mx-auto">${p.text}</p>
      </div>`).join('');

    $('home-categories').innerHTML = cats.map((c, idx) => {
      return `
      <a href="/collection.html?id=${encodeURIComponent(c.id)}" data-reveal data-tilt="card" style="--reveal-delay:${(idx % 2) * 90}ms" class="interactive-cat-card group relative overflow-hidden aspect-[4/3] bg-muted block">
        <img src="${esc(mediaUrl(c.image))}" alt="${esc(c.name)}" loading="lazy" class="cat-card-img absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105" onerror="${HERO_ERR}">
        <div class="cat-card-scrim" aria-hidden="true"></div>
        <div class="cat-card-prism-bar" aria-hidden="true"></div>
        <div class="cat-card-content">
          <span class="cat-card-kicker">Curated Atelier</span>
          <h3 class="cat-card-title">${esc(c.name)}</h3>
          <p class="cat-card-desc">${esc(c.description)}</p>
          <span class="cat-card-cta">
            <span>Shop the Collection</span>
            <span class="cat-card-arrow" aria-hidden="true">&rarr;</span>
          </span>
        </div>
      </a>`;
    }).join('');

    $('featured-products').innerHTML = products.slice(0, 4).map(productCard).join('');
    icons();
    if (window.StudioFX && typeof window.StudioFX.refresh === 'function') window.StudioFX.refresh();
  }

  /* ---------- All collections ---------- */
  async function renderCollections() {
    const cats = await getCategories();
    $('collections-list').innerHTML = cats.map((c, i) => {
      const color = (CAT_ACCENT[c.id] || DEFAULT_ACCENT).color;
      const rev = i % 2 === 1;
      const href = '/collection.html?id=' + encodeURIComponent(c.id);
      return `
      <div data-reveal class="flex flex-col ${rev ? 'md:flex-row-reverse' : 'md:flex-row'} items-center gap-12 md:gap-24">
        <div class="w-full md:w-1/2 aspect-[4/5] overflow-hidden bg-muted relative group rounded-xl border border-white/10" data-tilt="subtle">
          <a href="${href}">
            <img src="${esc(mediaUrl(c.image))}" alt="${esc(c.name)}" class="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105" onerror="${HERO_ERR}">
            <div class="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors duration-500"></div>
            <div class="absolute bottom-0 left-0 w-full h-[4px] scale-x-0 group-hover:scale-x-100 transition-transform duration-700 origin-left" style="background:${color}"></div>
          </a>
        </div>
        <div class="w-full md:w-1/2 flex flex-col items-start">
          <div class="flex items-center gap-2 mb-4">
            <div class="w-2 h-2 rounded-full" style="background:${color}"></div>
            <span class="text-xs tracking-widest uppercase font-light" style="color:${color}">Collection</span>
          </div>
          <h2 class="text-3xl md:text-5xl font-serif text-foreground mb-6">${esc(c.name)}</h2>
          <div class="w-12 h-[2px] mb-6 rounded-full" style="background:${color}"></div>
          <p class="text-muted-foreground font-light leading-relaxed mb-10 text-lg">${esc(c.description)}</p>
          <a href="${href}" class="group/link inline-flex items-center gap-4 text-sm uppercase tracking-widest transition-colors" style="color:${color}">
            <span>Explore Collection</span>
            <span class="w-12 h-[1px] block transition-all duration-300 group-hover/link:w-20" style="background:${color}"></span>
          </a>
        </div>
      </div>`;
    }).join('');
    if (window.StudioFX && typeof window.StudioFX.refresh === 'function') window.StudioFX.refresh();
  }

  /* ---------- Single collection or Shop All ---------- */
  async function renderCollection() {
    const id = new URLSearchParams(location.search).get('id') || 'all';
    const [cats, products, covers] = await Promise.all([
      getCategories(),
      getProducts(),
      typeof getCovers === 'function' ? getCovers().catch(() => null) : Promise.resolve(null),
    ]);
    const isAll = id === 'all';
    const cat = isAll ? null : cats.find((c) => c.id === id);
    if (!isAll && !cat) { location.replace('/collections.html'); return; }
    document.title = (isAll ? 'Shop All Pieces' : cat.name) + " | Shumail's Studio";
    $('cat-name').textContent = isAll ? 'Shop All Creations' : cat.name;
    const descText = isAll
      ? 'Explore our complete artisanal catalog — sculptural candles, resin art, calligraphic vinyl stickers, and heirloom jewelry.'
      : cat.description;
    $('cat-desc').textContent = descText;

    const HERO_BANNERS = {
      'resin-art': {
        ariaLabel: 'Resin Collection Hero Banner',
        bannerClass: 'resin-hero-banner resin-hero-banner--satin',
        desktopImg: safeMediaUrl(covers?.resinArtDesktopBanner || '/assets/aistudio/Gemini_Generated_Image_8mf03h8mf03h8mf0_6ca93586.jpeg'),
        mobileImg: safeMediaUrl(covers?.resinArtMobileBanner || '/assets/aistudio/Gemini_Generated_Image_9uu5ct9uu5ct9uu5_0115c534.jpeg'),
        alt: "Shumail's Studio Resin Collection Showcase",
        kicker: 'RESIN ATELIER',
        titleTop: 'Resin',
        titleScript: 'Masterpieces',
        subtitle: 'Crystal-clear resin infused with time, botanicals & gold.',
        ctaText: 'EXPLORE RESIN COLLECTION',
        subbarLabel: 'Resin Masterpieces',
      },
      'scented-candles': {
        ariaLabel: 'Scented Candles Collection Hero Banner',
        bannerClass: 'resin-hero-banner resin-hero-banner--satin',
        desktopImg: safeMediaUrl(covers?.scentedCandlesDesktopBanner || '/assets/aistudio/Gemini_Generated_Image_dtomb4dtomb4dtom_e744d628.jpeg'),
        mobileImg: safeMediaUrl(covers?.scentedCandlesMobileBanner || '/assets/aistudio/Gemini_Generated_Image_i9gubii9gubii9gu_0430c214.jpeg'),
        alt: "Shumail's Studio Scented Candles Collection Showcase",
        kicker: 'CANDLE ATELIER',
        titleTop: 'Scented',
        titleScript: 'Candles',
        subtitle: 'Sculptural soy wax infused with botanicals, warmth & gold.',
        ctaText: 'EXPLORE CANDLE COLLECTION',
        subbarLabel: 'Scented Candles',
      },
      'vinyl-stickers': {
        ariaLabel: 'Vinyl Stickers Collection Hero Banner',
        bannerClass: 'resin-hero-banner resin-hero-banner--satin resin-hero-banner--vinyl',
        desktopImg: safeMediaUrl(covers?.vinylStickersDesktopBanner || '/assets/aistudio/Gemini_Generated_Image_53jioe53jioe53ji_9af138e6.jpeg'),
        mobileImg: safeMediaUrl(covers?.vinylStickersMobileBanner || '/assets/aistudio/Gemini_Generated_Image_r34modr34modr34m_8ee57650.jpeg'),
        alt: "Shumail's Studio Vinyl Stickers Collection Showcase",
        kicker: 'VINYL ATELIER',
        titleTop: 'Vinyl',
        titleScript: 'Stickers',
        subtitle: 'Weatherproof calligraphic decals crafted with gold foil & bold precision.',
        ctaText: 'EXPLORE VINYL STICKERS',
        subbarLabel: 'Vinyl Stickers',
      },
      'jewelry': {
        ariaLabel: 'Jewelry Collection Hero Banner',
        bannerClass: 'resin-hero-banner resin-hero-banner--satin',
        desktopImg: safeMediaUrl(covers?.jewelryDesktopBanner || '/assets/aistudio/Gemini_Generated_Image_j0ubkzj0ubkzj0ub_59f8f28b.jpeg'),
        mobileImg: safeMediaUrl(covers?.jewelryMobileBanner || '/assets/aistudio/Gemini_Generated_Image_wa2jb6wa2jb6wa2j_fac91d27.jpeg'),
        alt: "Shumail's Studio Jewelry Collection Showcase",
        kicker: 'JEWELRY ATELIER',
        titleTop: 'Artisanal',
        titleScript: 'Jewelry',
        subtitle: 'Heirloom beads, luminous pearls & gold accents crafted by hand.',
        ctaText: 'EXPLORE JEWELRY COLLECTION',
        subbarLabel: 'Artisanal Jewelry',
      },
    };

    document.body.classList.toggle('has-light-top', id === 'resin-art' || id === 'scented-candles' || id === 'vinyl-stickers' || id === 'jewelry');
    document.body.classList.remove('has-light-top-desktop');
    const bannerCfg = HERO_BANNERS[id];
    const customBanner = $('collection-custom-banner');
    const defaultHeader = $('collection-default-header');
    const subbar = $('collection-subbar');
    const resinSubbar = $('resin-grid-subbar');
    const resinSubbarLabel = $('resin-grid-subbar-label');

    if (bannerCfg && customBanner) {
      if (defaultHeader) defaultHeader.classList.add('hidden');
      if (subbar) subbar.classList.add('hidden');
      if (resinSubbar) resinSubbar.classList.remove('hidden');
      if (resinSubbarLabel) resinSubbarLabel.textContent = bannerCfg.subbarLabel;
      customBanner.innerHTML = `
        <section class="${esc(bannerCfg.bannerClass)}" aria-label="${esc(bannerCfg.ariaLabel)}">
          <picture class="resin-hero-picture">
            <source media="(min-width: 768px)" srcset="${esc(bannerCfg.desktopImg)}">
            <img src="${esc(bannerCfg.mobileImg)}"
                 alt="${esc(bannerCfg.alt)}"
                 class="resin-hero-img">
          </picture>
          <div class="resin-hero-scrim" aria-hidden="true"></div>
          <div class="resin-hero-content">
            <div class="hero-atelier-kicker hero-stagger-1">
              <span class="hero-rule" aria-hidden="true"></span>
              <span>${esc(bannerCfg.kicker)}</span>
              <span class="hero-rule" aria-hidden="true"></span>
            </div>
            <h1 class="resin-hero-heading hero-stagger-2">
              <span class="resin-heading-top">${esc(bannerCfg.titleTop)}</span>
              <span class="resin-heading-script">
                ${esc(bannerCfg.titleScript)}<span class="hero-sparkle-glow" aria-hidden="true"></span>
              </span>
            </h1>
            <div class="hero-diamond-divider hero-stagger-3" aria-hidden="true">
              <span></span><i></i><span></span><i></i><span></span>
            </div>
            <p class="resin-hero-subtitle hero-stagger-3">
              ${esc(bannerCfg.subtitle)}
            </p>
            <div class="hero-cta-row hero-stagger-4">
              <button type="button"
                      data-scroll-target="resin-collection-grid"
                      class="resin-btn-primary">
                <span>${esc(bannerCfg.ctaText)}</span>
                <i data-lucide="arrow-right" class="w-4 h-4 shrink-0"></i>
              </button>
              <a href="/custom-orders.html" class="resin-btn-secondary">
                COMMISSION YOUR VISION
              </a>
            </div>
          </div>
          <div class="resin-scroll-wrap">
            <button type="button" data-scroll-target="resin-collection-grid" class="hero-scroll-cue group" aria-label="Scroll to explore products">
              <span class="hero-scroll-label">SCROLL TO EXPLORE</span>
              <span class="hero-scroll-chevron-box">
                <i data-lucide="chevron-down" class="w-4 h-4 text-[#38bdf8] hero-scroll-chevron"></i>
              </span>
            </button>
          </div>
        </section>`;
    } else if (defaultHeader) {
      defaultHeader.classList.remove('hidden');
      if (customBanner) customBanner.innerHTML = '';
      if (subbar) subbar.classList.add('hidden');
      if (resinSubbar) resinSubbar.classList.add('hidden');
    }

    const list = isAll ? products : products.filter((p) => (p.categoryId || '') === id);
    $('cat-products').innerHTML = list.length
      ? `<div class="eco-product-grid">${list.map(productCard).join('')}</div>`
      : '<div class="text-center py-20"><p class="text-muted-foreground font-light">No pieces currently available in this collection.</p></div>';
    icons();
    if (window.StudioFX && typeof window.StudioFX.refresh === 'function') window.StudioFX.refresh();
  }

  /* ---------- Product detail ---------- */
  function youtubeId(url) {
    const m = String(url).match(/(?:youtube(?:-nocookie)?\.com\/(?:shorts\/|[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/ ]{11})/i);
    return m ? m[1] : '';
  }

  async function renderProduct() {
    const id = new URLSearchParams(location.search).get('id') || '';
    const [cats, products] = await Promise.all([getCategories(), getProducts()]);
    const p = products.find((x) => x.id === id);
    if (!p) { location.replace('/collections.html'); return; }
    document.title = p.name + " | Shumail's Studio";
    const cat = cats.find((c) => c.id === p.categoryId);
    const images = (p.images && p.images.length) ? p.images : [p.image];
    const hasVideo = !!p.video;
    const price = formatPrice(p.price);
    const waText = `Assalamu Alaikum Shumail! I would like to order: *${p.name}* (${price}). Please share confirmation and delivery details.`;

    let videoHTML = '';
    if (hasVideo) {
      const yt = /youtube\.com|youtu\.be/.test(p.video) ? youtubeId(p.video) : '';
      videoHTML = `<div id="video-wrapper" class="hidden w-full h-full flex flex-col items-center justify-center relative" style="background:#000">` + (yt
        ? `<iframe class="w-full h-full" src="https://www.youtube.com/embed/${esc(yt)}?rel=0" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`
        : `<video id="product-video-element" src="${esc(mediaUrl(p.video))}" controls playsinline preload="metadata" style="width:100%;height:100%;object-fit:contain;background:#000"></video><div id="video-error-msg" class="hidden absolute inset-x-4 bottom-14 bg-black/85 border border-white/15 rounded-lg p-3 text-center text-xs text-gray-200">Unable to play this video in your browser. <a href="${esc(mediaUrl(p.video))}" target="_blank" rel="noopener" class="text-primary underline ml-1">Open video directly</a></div>`) + `</div>`;
    }

    const playOverlay = hasVideo ? `<button type="button" id="watch-video-pill" class="absolute bottom-4 right-4 z-10 flex items-center gap-2 px-3.5 py-2 rounded-full text-xs uppercase tracking-wider font-semibold text-white border border-white/20 backdrop-blur-md transition-transform hover:scale-105" style="background:rgba(10,10,14,0.78)"><i data-lucide="play-circle" class="w-4 h-4 text-primary"></i><span>Watch Video</span></button>` : '';

    const thumbs = (images.length > 1 || hasVideo) ? `
      <div class="grid grid-cols-4 gap-4">
        ${images.map((img, i) => `<button data-media="image" data-src="${esc(mediaUrl(img))}" class="thumb-btn aspect-square overflow-hidden border-2 transition-colors ${i === 0 ? 'border-primary' : 'border-transparent'}"><img src="${esc(mediaUrl(img))}" alt="" class="w-full h-full object-cover" onerror="${HERO_ERR}"></button>`).join('')}
        ${hasVideo ? `<button data-media="video" class="thumb-btn aspect-square overflow-hidden border-2 border-transparent hover:border-primary transition-colors bg-secondary flex flex-col items-center justify-center text-primary" title="Watch Video"><i data-lucide="play" class="w-6 h-6"></i><span class="text-[9px] uppercase tracking-wider font-semibold mt-1">Video</span></button>` : ''}
      </div>` : '';

    const features = (p.features && p.features.length) ? `
      <div class="space-y-4 mb-12">
        <h4 class="text-sm uppercase tracking-widest text-foreground font-medium mb-4">The Details</h4>
        <ul class="space-y-3">${p.features.map((f) => `<li class="flex items-start gap-3 text-sm text-muted-foreground font-light"><i data-lucide="check" class="w-4 h-4 text-primary shrink-0 mt-0.5"></i><span>${esc(f)}</span></li>`).join('')}</ul>
      </div>` : '';

    const cta = p.isCustom
      ? `<a href="/custom-orders.html?piece=${encodeURIComponent(p.name)}" class="w-full btn-luxury rounded-none h-16 text-sm tracking-widest uppercase font-semibold flex items-center justify-center transition-colors">Commission Your Vision</a>`
      : `<div class="flex items-stretch gap-3">
           <div class="inline-flex items-center border border-white/15 bg-white/[0.04] h-16 px-1 shrink-0" aria-label="Quantity">
             <button type="button" id="product-qty-dec" class="w-10 h-full flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors text-base" aria-label="Decrease quantity">−</button>
             <span id="product-qty-val" class="w-8 text-center text-sm tabular-nums font-medium text-foreground">1</span>
             <button type="button" id="product-qty-inc" class="w-10 h-full flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors text-base" aria-label="Increase quantity">+</button>
           </div>
           <button id="add-to-cart-btn" class="flex-1 btn-luxury rounded-none h-16 text-sm tracking-widest uppercase transition-all active:scale-[0.98] text-[#05060b] font-semibold flex items-center justify-center gap-2" style="background:linear-gradient(135deg,#ffffff 0%,#bae6fd 52%,#e9d5ff 100%)"><span>Bring Art Home</span></button>
         </div>`;

    $('product-root').innerHTML = `
<div class="pt-32 pb-12"><div class="container mx-auto px-6 md:px-12">
  <nav class="flex items-center gap-2 text-xs tracking-widest uppercase text-muted-foreground mb-12 flex-wrap">
    <a href="/" class="hover:text-primary transition-colors">Home</a><span>/</span>
    <a href="/collections.html" class="hover:text-primary transition-colors">Collections</a>
    ${cat ? `<span>/</span><a href="/collection.html?id=${encodeURIComponent(cat.id)}" class="hover:text-primary transition-colors">${esc(cat.name)}</a>` : ''}
    <span>/</span><span class="text-foreground truncate max-w-xs">${esc(p.name)}</span>
  </nav>
  <div class="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24">
    <div class="space-y-6">
      <div class="aspect-[4/5] bg-muted overflow-hidden relative rounded-lg border border-white/10 shadow-2xl" id="main-viewport">
        <img id="main-product-img" src="${esc(safeMediaUrl(p.image))}" alt="${esc(p.name)}" class="w-full h-full object-cover animate-in fade-in duration-500 transition-transform duration-700 hover:scale-[1.03]" onerror="${HERO_ERR}">
        ${playOverlay}
        ${videoHTML}
      </div>
      ${thumbs}
    </div>
    <div class="flex flex-col pt-4 lg:pt-10">
      ${p.isCustom ? '<span class="text-primary text-xs uppercase tracking-widest mb-4 inline-block font-medium">Bespoke Commission</span>' : ''}
      <h1 class="text-4xl md:text-5xl font-serif text-foreground mb-4 leading-tight">${esc(p.name)}</h1>
      ${p.tagline ? `<p class="text-xl text-primary font-serif italic mb-8">${esc(p.tagline)}</p>` : ''}
      <div class="text-2xl tracking-wider font-light mb-10 border-b border-border/50 pb-8">${price}</div>
      <div class="prose prose-invert prose-p:font-light prose-p:leading-relaxed prose-p:text-muted-foreground mb-12 max-w-none"><p>${esc(p.description || '').replace(/\n/g, '<br>')}</p></div>
      ${features}
      <div class="mt-auto flex flex-col gap-4">
        ${cta}
        <a href="https://wa.me/${window.SB.WHATSAPP}?text=${encodeURIComponent(waText)}" target="_blank" rel="noopener" class="text-xs text-center text-muted-foreground hover:text-primary transition-colors tracking-widest uppercase py-2 flex items-center justify-center gap-2">
          <i data-lucide="message-circle" class="w-3.5 h-3.5 text-[#25D366]"></i><span>Order Directly on WhatsApp</span>
        </a>
        <div class="flex items-center justify-center gap-6 mt-6 text-xs text-muted-foreground uppercase tracking-widest">
          <span>Global Shipping</span><span class="w-1 h-1 rounded-full bg-border"></span><span>Artisanal Quality</span><span class="w-1 h-1 rounded-full bg-border"></span><span>Secure Payment</span>
        </div>
      </div>
    </div>
  </div>
</div></div>`;

    let selectedQty = 1;
    const qtyValEl = $('product-qty-val');
    const qtyDecBtn = $('product-qty-dec');
    const qtyIncBtn = $('product-qty-inc');
    if (qtyDecBtn && qtyValEl) qtyDecBtn.addEventListener('click', () => { selectedQty = Math.max(1, selectedQty - 1); qtyValEl.textContent = String(selectedQty); });
    if (qtyIncBtn && qtyValEl) qtyIncBtn.addEventListener('click', () => { selectedQty = Math.min(99, selectedQty + 1); qtyValEl.textContent = String(selectedQty); });

    const addBtn = $('add-to-cart-btn');
    if (addBtn) addBtn.addEventListener('click', () => {
      window.addToCart({ id: p.id, name: p.name, price: p.price, image: safeMediaUrl(p.image) }, selectedQty, addBtn);
      addBtn.innerHTML = '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg> Added to Collection ✨';
      addBtn.style.background = 'linear-gradient(135deg,#ffffff,#38bdf8,#34d399)';
      setTimeout(() => { addBtn.innerHTML = '<span>Bring Art Home</span>'; addBtn.style.background = 'linear-gradient(135deg,#ffffff 0%,#bae6fd 52%,#e9d5ff 100%)'; }, 2000);
    });

    const vidEl = $('product-video-element');
    if (vidEl) {
      vidEl.addEventListener('error', () => {
        const errBox = $('video-error-msg');
        if (errBox) errBox.classList.remove('hidden');
      });
    }

    const switchToVideo = () => {
      const img = $('main-product-img'), vw = $('video-wrapper'), vid = $('product-video-element'), overlay = $('watch-video-pill');
      document.querySelectorAll('.thumb-btn').forEach((b) => {
        const isVid = b.dataset.media === 'video';
        b.classList.toggle('border-primary', isVid);
        b.classList.toggle('border-transparent', !isVid);
      });
      if (img) img.classList.add('hidden');
      if (overlay) overlay.classList.add('hidden');
      if (vw) vw.classList.remove('hidden');
      if (vid) {
        if (vid.readyState === 0) vid.load();
        vid.play().catch(() => {});
      }
    };

    const watchPill = $('watch-video-pill');
    if (watchPill) watchPill.addEventListener('click', switchToVideo);

    document.querySelectorAll('.thumb-btn').forEach((btn) => btn.addEventListener('click', () => {
      if (btn.dataset.media === 'video') {
        switchToVideo();
        return;
      }
      const img = $('main-product-img'), vw = $('video-wrapper'), vid = $('product-video-element'), overlay = $('watch-video-pill');
      document.querySelectorAll('.thumb-btn').forEach((b) => { b.classList.remove('border-primary'); b.classList.add('border-transparent'); });
      btn.classList.add('border-primary'); btn.classList.remove('border-transparent');
      if (vid) vid.pause();
      if (vw) vw.classList.add('hidden');
      if (img) { img.classList.remove('hidden'); img.src = btn.dataset.src; }
      if (overlay) overlay.classList.remove('hidden');
    }));
    icons();
    if (window.StudioFX && typeof window.StudioFX.refresh === 'function') window.StudioFX.refresh();
  }

  const page = document.body.dataset.page;
  const fn = { home: renderHome, collections: renderCollections, collection: renderCollection, product: renderProduct }[page];
  if (fn) {
    onReady(() => {
      Promise.resolve(fn())
        .catch((err) => console.error('Page render failed', err))
        .finally(() => {
          if (window.SB && typeof window.SB.markPageReady === 'function') {
            window.SB.markPageReady();
          }
        });
    });
  }
})();
