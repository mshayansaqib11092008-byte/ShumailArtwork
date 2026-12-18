/* =============================================
   Shumail's Shizz Bliss Studio — Cart Engine
   ============================================= */

const WHATSAPP_NUMBER = "923238224001";
const CART_STORAGE_KEY = "shizz_cart_items";

/* ─── Utility ──────────────────────────────── */

function formatPrice(amount) {
  return "Rs. " + Number(amount).toLocaleString("en-PK");
}

function safeCartMedia(src) {
  const s = String(src || "").trim();
  if (!s) return "/assets/images/hero.png";
  if (/^(javascript|vbscript|data:text|data:application):/i.test(s)) return "/assets/images/hero.png";
  if (/^(https?:)?\/\//i.test(s) || s.startsWith("/") || s.startsWith("./") || s.startsWith("../") || /^data:image\//i.test(s)) {
    return s;
  }
  return "/" + s.replace(/^\/+/, "");
}

function escCartHtml(val) {
  return String(val ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));
}

/* ─── LocalStorage Cart ────────────────────── */

function getCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && (item.id || item.name))
      .map((item) => ({
        id:       String(item.id || ""),
        name:     String(item.name || "Artisan Piece"),
        price:    Math.max(0, Number(item.price) || 0),
        image:    safeCartMedia(item.image),
        quantity: Math.max(1, parseInt(item.quantity, 10) || 1),
      }));
  } catch (e) {
    return [];
  }
}

function saveCart(cart) {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch (e) {
    console.error("Failed to save cart", e);
  }
  updateCartUI();
}

/* ─── Cart Operations ───────────────────────── */

function addToCart(product, qty = 1, triggerEl = null) {
  if (!product || !product.id) return;
  const safeQty = Math.max(1, Math.min(99, parseInt(qty, 10) || 1));
  const safePrice = Math.max(0, Number(product.price) || 0);
  const safeImage = safeCartMedia(product.image);
  const cart = getCart();
  const existingIndex = cart.findIndex((item) => item.id === String(product.id));

  if (existingIndex > -1) {
    cart[existingIndex].quantity = Math.min(99, cart[existingIndex].quantity + safeQty);
  } else {
    cart.push({
      id:       String(product.id),
      name:     String(product.name || "Artisan Piece"),
      price:    safePrice,
      image:    safeImage,
      quantity: safeQty,
    });
  }

  saveCart(cart);

  // Fly-to-cart animation then open drawer
  if (triggerEl) {
    flyToCart(safeImage, triggerEl, () => {
      showToast("✨ " + String(product.name || "Piece") + " added to your collection");
      openCart();
    });
  } else {
    showToast("✨ " + String(product.name || "Piece") + " added to your collection");
    openCart();
  }
}

function updateCartQty(id, delta) {
  let cart = getCart();
  const targetId = String(id);
  const item = cart.find((i) => i.id === targetId);
  if (!item) return;

  item.quantity += delta;
  if (item.quantity <= 0) {
    cart = cart.filter((i) => i.id !== targetId);
  } else {
    item.quantity = Math.min(99, item.quantity);
  }
  saveCart(cart);
}

function removeFromCart(id) {
  const targetId = String(id);
  let cart = getCart();
  cart = cart.filter((i) => i.id !== targetId);
  saveCart(cart);
}

function clearCart() {
  saveCart([]);
}

/* ─── Fly-to-Cart Animation ─────────────────── */

function getVisibleCartTarget() {
  const candidates = [
    ...document.querySelectorAll("[data-action='open-cart']"),
    document.getElementById("cart-badge-mobile"),
    document.getElementById("cart-badge"),
  ].filter(Boolean);
  for (const el of candidates) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return candidates[0] || null;
}

function flyToCart(imgSrc, sourceEl, onComplete) {
  const flyEl  = document.getElementById("fly-item");
  const flyImg = document.getElementById("fly-item-img");
  const cartIcon = getVisibleCartTarget();

  if (!flyEl || !flyImg || !cartIcon || !sourceEl) {
    if (onComplete) onComplete();
    return;
  }

  // Position source
  const srcRect  = sourceEl.getBoundingClientRect();
  const destRect = cartIcon.getBoundingClientRect();

  if (destRect.width === 0 && destRect.height === 0) {
    if (onComplete) onComplete();
    return;
  }

  flyImg.src = safeCartMedia(imgSrc);

  // Start position: centre of source element
  const startX = srcRect.left + srcRect.width  / 2 - 32;
  const startY = srcRect.top  + srcRect.height / 2 - 32;

  // End position: centre of cart icon
  const endX = destRect.left + destRect.width  / 2 - 32;
  const endY = destRect.top  + destRect.height / 2 - 32;

  flyEl.style.cssText = `
    left: ${startX}px;
    top:  ${startY}px;
    transform: scale(1);
    opacity: 1;
    transition: none;
  `;
  flyEl.classList.remove("hidden");

  // Force reflow
  void flyEl.offsetWidth;

  flyEl.style.cssText = `
    position: fixed;
    left: ${endX}px;
    top:  ${endY}px;
    transform: scale(0.2);
    opacity: 0;
    transition: left 0.65s cubic-bezier(0.4,0,0.2,1),
                top  0.65s cubic-bezier(0.4,0,0.2,1),
                transform 0.65s ease,
                opacity 0.65s ease;
    pointer-events: none;
    z-index: 999;
  `;

  // Bounce cart badges
  setTimeout(() => {
    [document.getElementById("cart-badge"), document.getElementById("cart-badge-mobile")].forEach((badge) => {
      if (badge) {
        badge.classList.remove("is-popping");
        void badge.offsetWidth;
        badge.classList.add("is-popping");
        setTimeout(() => badge.classList.remove("is-popping"), 450);
      }
    });
  }, 600);

  setTimeout(() => {
    flyEl.classList.add("hidden");
    flyEl.style.cssText = "";
    if (onComplete) onComplete();
  }, 700);
}

/* ─── Toast Notification ────────────────────── */

let _toastTimer = null;

function showToast(text) {
  const toast    = document.getElementById("cart-toast");
  const toastTxt = document.getElementById("toast-text");
  if (!toast || !toastTxt) return;

  toastTxt.textContent = text;
  toast.classList.remove("hidden");
  toast.style.opacity = "1";

  if (_toastTimer) clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => toast.classList.add("hidden"), 300);
  }, 2800);
}

/* ─── Drawer Open / Close ───────────────────── */

function openCart() {
  const drawer   = document.getElementById("cart-drawer");
  const backdrop = document.getElementById("cart-backdrop");
  if (drawer && backdrop) {
    drawer.classList.remove("translate-x-full");
    backdrop.classList.remove("opacity-0", "pointer-events-none");
    backdrop.classList.add("opacity-100");
    document.body.style.overflow = "hidden";
  }
}

function closeCart() {
  const drawer   = document.getElementById("cart-drawer");
  const backdrop = document.getElementById("cart-backdrop");
  if (drawer && backdrop) {
    drawer.classList.add("translate-x-full");
    backdrop.classList.add("opacity-0", "pointer-events-none");
    backdrop.classList.remove("opacity-100");
    document.body.style.overflow = "";
  }
}

/* ─── WhatsApp URL Builder ───────────────────── */

function buildWhatsAppUrl(customer) {
  const cart = getCart();
  if (cart.length === 0) return "#";

  let total = 0;
  const lines = cart.map((item) => {
    const itemTotal = item.price * item.quantity;
    total += itemTotal;
    return `• ${item.name} × ${item.quantity} — ${formatPrice(itemTotal)}`;
  });

  const parts = [
    "🌸 *New Order — Shumail's Studio*",
    "",
    "*Order Details:*",
    ...lines,
    "",
    `*Total: ${formatPrice(total)}*`,
  ];

  if (customer && (customer.name || customer.phone || customer.city || customer.address)) {
    parts.push("", "*Delivery Details:*");
    if (customer.name) parts.push(`Name: ${customer.name}`);
    if (customer.phone) parts.push(`Phone: ${customer.phone}`);
    if (customer.city) parts.push(`City: ${customer.city}`);
    if (customer.address) parts.push(`Address: ${customer.address}`);
    if (customer.notes) parts.push(`Notes: ${customer.notes}`);
  }

  parts.push("", "Please confirm my order and share shipping details. Thank you! ✨");

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(parts.join("\n"))}`;
}

/* ─── Cart UI Render ────────────────────────── */

function updateCartUI() {
  const cart = getCart();
  const badge          = document.getElementById("cart-badge");
  const badgeMobile    = document.getElementById("cart-badge-mobile");
  const drawerBadge    = document.getElementById("cart-drawer-badge");
  const itemsContainer = document.getElementById("cart-items-container");
  const emptyState     = document.getElementById("cart-empty-state");
  const footerEl       = document.getElementById("cart-drawer-footer");
  const subtotalEl     = document.getElementById("cart-subtotal");
  const whatsappBtn    = document.getElementById("cart-whatsapp-btn");

  const totalCount  = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  // Badges
  [badge, badgeMobile].forEach((b) => {
    if (b) {
      b.textContent = totalCount;
      totalCount > 0 ? b.classList.remove("hidden") : b.classList.add("hidden");
    }
  });

  if (drawerBadge) {
    drawerBadge.textContent = totalCount;
    totalCount > 0 ? drawerBadge.classList.remove("hidden") : drawerBadge.classList.add("hidden");
  }

  // Items list
  if (itemsContainer && emptyState && footerEl && subtotalEl) {
    if (cart.length === 0) {
      itemsContainer.innerHTML = "";
      emptyState.classList.remove("hidden");
      footerEl.classList.add("hidden");
    } else {
      emptyState.classList.add("hidden");
      footerEl.classList.remove("hidden");
      subtotalEl.textContent = formatPrice(totalAmount);

      if (whatsappBtn) whatsappBtn.href = buildWhatsAppUrl();

      itemsContainer.innerHTML = cart.map((item) => {
        const idAttr = escCartHtml(item.id);
        const safeImg = escCartHtml(safeCartMedia(item.image));
        const safeName = escCartHtml(item.name);
        return `
        <div class="flex gap-4 pb-5 border-b border-border/30 last:border-0 animate-fadeIn">
          <div class="w-20 h-24 bg-muted overflow-hidden shrink-0">
            <img src="${safeImg}" alt="${safeName}" class="w-full h-full object-cover"
                 onerror="this.src='/assets/images/hero.png'">
          </div>
          <div class="flex-1 min-w-0">
            <h3 class="font-serif text-sm text-foreground leading-snug mb-1 truncate">${safeName}</h3>
            <p class="text-primary text-sm font-light mb-3">${formatPrice(item.price)}</p>
            <div class="flex items-center gap-2">
              <button type="button" data-cart-dec="${idAttr}" aria-label="Decrease quantity"
                      class="w-7 h-7 border border-border/60 flex items-center justify-center hover:border-primary transition-colors text-muted-foreground hover:text-foreground">
                <span class="text-xs">−</span>
              </button>
              <span class="text-sm w-6 text-center tabular-nums text-foreground">${item.quantity}</span>
              <button type="button" data-cart-inc="${idAttr}" aria-label="Increase quantity"
                      class="w-7 h-7 border border-border/60 flex items-center justify-center hover:border-primary transition-colors text-muted-foreground hover:text-foreground">
                <span class="text-xs">+</span>
              </button>
              <button type="button" data-cart-del="${idAttr}" aria-label="Remove item"
                      class="ml-auto text-muted-foreground hover:text-red-400 transition-colors p-1" title="Remove">
                <svg class="w-3.5 h-3.5 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                </svg>
              </button>
            </div>
          </div>
          <div class="text-right shrink-0">
            <span class="text-sm font-light tracking-wide text-foreground">${formatPrice(item.price * item.quantity)}</span>
          </div>
        </div>
      `;
      }).join("");
    }
  }

  if (typeof lucide !== "undefined") {
    lucide.createIcons();
  }
}

/* ─── Order Confirmation Modal ───────────────── */

function readOrderFormCustomer() {
  return {
    name:    (document.getElementById("order-name")?.value || "").trim(),
    phone:   (document.getElementById("order-phone")?.value || "").trim(),
    city:    (document.getElementById("order-city")?.value || "").trim(),
    address: (document.getElementById("order-address")?.value || "").trim(),
    notes:   (document.getElementById("order-notes")?.value || "").trim(),
  };
}

function showOrderFormError(message, showWhatsappFallback = false) {
  const errEl = document.getElementById("order-form-error");
  if (!errEl) return;
  const waHref = showWhatsappFallback ? buildWhatsAppUrl(readOrderFormCustomer()) : "";
  const fallbackHtml =
    showWhatsappFallback && waHref && waHref !== "#"
      ? ` <a href="${escCartHtml(waHref)}" target="_blank" rel="noopener noreferrer" class="order-modal-error-wa">Send Order via WhatsApp instead</a>`
      : "";
  errEl.innerHTML = `<span>${escCartHtml(message)}</span>${fallbackHtml}`;
  errEl.classList.remove("hidden");
}

function clearOrderFormError() {
  const errEl = document.getElementById("order-form-error");
  if (errEl) {
    errEl.classList.add("hidden");
    errEl.innerHTML = "";
  }
}

function openOrderModal() {
  const cart  = getCart();
  if (cart.length === 0) return;

  const modal   = document.getElementById("order-modal");
  if (!modal) return;
  const summary = document.getElementById("modal-order-summary");
  const totalEl = document.getElementById("modal-total");

  // Fill order summary
  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  if (summary) {
    summary.innerHTML = cart.map(item => `
      <div class="order-summary-row">
        <span class="order-summary-name">${escCartHtml(item.name)}<span class="order-summary-qty"> × ${Number(item.quantity) || 1}</span></span>
        <span class="order-summary-price">${formatPrice(item.price * item.quantity)}</span>
      </div>
    `).join("");
  }

  if (totalEl) {
    totalEl.textContent = formatPrice(total);
  }

  clearOrderFormError();

  // Reset form
  const form = document.getElementById("order-form");
  if (form) form.reset();

  closeCart();
  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";

  if (typeof lucide !== "undefined") lucide.createIcons();
}

function closeOrderModal() {
  const modal = document.getElementById("order-modal");
  if (modal) modal.classList.add("hidden");
  clearOrderFormError();
  document.body.style.overflow = "";
}

async function submitOrder(e) {
  e.preventDefault();
  clearOrderFormError();

  const btn     = document.getElementById("order-submit-btn");
  const btnText = document.getElementById("order-submit-text");
  const cart    = getCart();

  if (cart.length === 0) {
    showOrderFormError("Your cart is empty. Please add an item first.");
    return;
  }

  const { name, phone, city, address, notes } = readOrderFormCustomer();

  if (!name || !phone || !city || !address) {
    showOrderFormError("Please fill in your name, phone number, city, and delivery address.");
    return;
  }

  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  // Loading state
  if (btn) btn.disabled = true;
  if (btnText) btnText.textContent = "Placing Order…";

  try {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer: { name, phone, city, address, notes },
        items:    cart,
        total,
      }),
    });

    const raw = await res.text();
    let data = null;
    try {
      data = JSON.parse(raw);
    } catch {}

    if (res.ok && data && data.success) {
      closeOrderModal();
      clearCart();

      // Show success modal
      const successEl = document.getElementById("order-success-modal");
      const orderIdEl = document.getElementById("success-order-id");
      if (orderIdEl) orderIdEl.textContent = "Order ID: " + data.orderId;
      if (successEl) {
        successEl.classList.remove("hidden");
        document.body.style.overflow = "hidden";
      }
      if (typeof lucide !== "undefined") lucide.createIcons();
    } else {
      showOrderFormError(
        (data && data.error) ? `Could not place order: ${data.error}` : "Could not place order right now.",
        true
      );
    }
  } catch (err) {
    showOrderFormError("Network error while placing order.", true);
  } finally {
    if (btn) btn.disabled = false;
    if (btnText) btnText.textContent = "Place My Order";
  }
}

function closeSuccessModal() {
  const modal = document.getElementById("order-success-modal");
  if (modal) modal.classList.add("hidden");
  document.body.style.overflow = "";
}

/* ─── DOMContentLoaded Bootstrap ────────────── */

document.addEventListener("layout:ready", () => {
  updateCartUI();

  // Delegated qty/remove actions inside cart drawer
  const itemsContainer = document.getElementById("cart-items-container");
  if (itemsContainer) {
    itemsContainer.addEventListener("click", (e) => {
      const decBtn = e.target.closest("[data-cart-dec]");
      if (decBtn) { updateCartQty(decBtn.getAttribute("data-cart-dec"), -1); return; }
      const incBtn = e.target.closest("[data-cart-inc]");
      if (incBtn) { updateCartQty(incBtn.getAttribute("data-cart-inc"), 1); return; }
      const delBtn = e.target.closest("[data-cart-del]");
      if (delBtn) { removeFromCart(delBtn.getAttribute("data-cart-del")); }
    });
  }

  // Cart open buttons
  document.querySelectorAll("[data-action='open-cart']").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      openCart();
    });
  });

  // Close on X button
  const closeBtn = document.getElementById("cart-close-btn");
  if (closeBtn) closeBtn.addEventListener("click", closeCart);

  // Close on backdrop
  const backdrop = document.getElementById("cart-backdrop");
  if (backdrop) backdrop.addEventListener("click", closeCart);

  // Close order modal on Escape
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeOrderModal();
      closeSuccessModal();
    }
  });
});
