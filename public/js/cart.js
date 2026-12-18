/* =============================================
   Shumail's Shizz Bliss Studio — Cart Engine
   ============================================= */

const WHATSAPP_NUMBER = "923238224001";
const CART_STORAGE_KEY = "shizz_cart_items";

/* ─── Utility ──────────────────────────────── */

function formatPrice(amount) {
  return "Rs. " + Number(amount).toLocaleString("en-PK");
}

/* ─── LocalStorage Cart ────────────────────── */

function getCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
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
  const cart = getCart();
  const existingIndex = cart.findIndex((item) => item.id === product.id);

  if (existingIndex > -1) {
    cart[existingIndex].quantity += qty;
  } else {
    cart.push({
      id:       product.id,
      name:     product.name,
      price:    Number(product.price),
      image:    product.image || "/assets/images/hero.png",
      quantity: qty,
    });
  }

  saveCart(cart);

  // Fly-to-cart animation then open drawer
  if (triggerEl) {
    flyToCart(product.image || "/assets/images/hero.png", triggerEl, () => {
      showToast("✨ " + product.name + " added to your collection");
      openCart();
    });
  } else {
    showToast("✨ " + product.name + " added to your collection");
    openCart();
  }
}

function updateCartQty(id, delta) {
  let cart = getCart();
  const item = cart.find((i) => i.id === id);
  if (!item) return;

  item.quantity += delta;
  if (item.quantity <= 0) {
    cart = cart.filter((i) => i.id !== id);
  }
  saveCart(cart);
}

function removeFromCart(id) {
  let cart = getCart();
  cart = cart.filter((i) => i.id !== id);
  saveCart(cart);
}

function clearCart() {
  saveCart([]);
}

/* ─── Fly-to-Cart Animation ─────────────────── */

function flyToCart(imgSrc, sourceEl, onComplete) {
  const flyEl  = document.getElementById("fly-item");
  const flyImg = document.getElementById("fly-item-img");
  const cartIcon = document.querySelector("[data-action='open-cart']") ||
                   document.getElementById("cart-badge");

  if (!flyEl || !flyImg || !cartIcon) {
    if (onComplete) onComplete();
    return;
  }

  // Position source
  const srcRect  = sourceEl.getBoundingClientRect();
  const destRect = cartIcon.getBoundingClientRect();

  flyImg.src = imgSrc;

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

function buildWhatsAppUrl() {
  const cart = getCart();
  if (cart.length === 0) return "#";

  let total = 0;
  const lines = cart.map((item) => {
    const itemTotal = item.price * item.quantity;
    total += itemTotal;
    return `• ${item.name} × ${item.quantity} — ${formatPrice(itemTotal)}`;
  });

  const message = [
    "🌸 *New Order — Shumail's Studio*",
    "",
    "*Order Details:*",
    ...lines,
    "",
    `*Total: ${formatPrice(total)}*`,
    "",
    "Please confirm my order and share shipping details. Thank you! ✨",
  ].join("\n");

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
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

      itemsContainer.innerHTML = cart.map((item) => `
        <div class="flex gap-4 pb-5 border-b border-border/30 last:border-0 animate-fadeIn">
          <div class="w-20 h-24 bg-muted overflow-hidden shrink-0">
            <img src="${item.image}" alt="${item.name}" class="w-full h-full object-cover"
                 onerror="this.src='/assets/images/hero.png'">
          </div>
          <div class="flex-1 min-w-0">
            <h3 class="font-serif text-sm text-foreground leading-snug mb-1 truncate">${item.name}</h3>
            <p class="text-primary text-sm font-light mb-3">${formatPrice(item.price)}</p>
            <div class="flex items-center gap-2">
              <button onclick="updateCartQty('${item.id}', -1)"
                      class="w-7 h-7 border border-border/60 flex items-center justify-center hover:border-primary transition-colors text-muted-foreground hover:text-foreground">
                <span class="text-xs">−</span>
              </button>
              <span class="text-sm w-6 text-center tabular-nums text-foreground">${item.quantity}</span>
              <button onclick="updateCartQty('${item.id}', 1)"
                      class="w-7 h-7 border border-border/60 flex items-center justify-center hover:border-primary transition-colors text-muted-foreground hover:text-foreground">
                <span class="text-xs">+</span>
              </button>
              <button onclick="removeFromCart('${item.id}')"
                      class="ml-auto text-muted-foreground hover:text-red-400 transition-colors p-1" title="Remove">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
      `).join("");
    }
  }

  if (typeof lucide !== "undefined") {
    lucide.createIcons();
  }
}

/* ─── Order Confirmation Modal ───────────────── */

function escCartHtml(val) {
  return String(val ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));
}

function showOrderFormError(message, showWhatsappFallback = false) {
  const errEl = document.getElementById("order-form-error");
  if (!errEl) return;
  const waHref = showWhatsappFallback ? buildWhatsAppUrl() : "";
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

  const name    = document.getElementById("order-name").value.trim();
  const phone   = document.getElementById("order-phone").value.trim();
  const city    = document.getElementById("order-city").value.trim();
  const address = document.getElementById("order-address").value.trim();
  const notes   = document.getElementById("order-notes").value.trim();

  if (!name || !phone || !city || !address) {
    showOrderFormError("Please fill in your name, phone number, city, and delivery address.");
    return;
  }

  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  // Loading state
  btn.disabled = true;
  btnText.textContent = "Placing Order…";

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
    btn.disabled = false;
    btnText.textContent = "Place My Order";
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
