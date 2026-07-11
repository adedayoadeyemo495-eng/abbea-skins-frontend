/* ===== Currency ===== */
function getCurrency() {
  return localStorage.getItem('abbea_currency') || 'ZAR';
}
function setCurrency(code) {
  localStorage.setItem('abbea_currency', code);
  document.dispatchEvent(new CustomEvent('currencyChanged', { detail: code }));
}
function currencySymbol(code) {
  return code === 'NGN' ? '₦' : 'R';
}
function formatPrice(amount, currency) {
  const symbol = currencySymbol(currency);
  return `${symbol}${Number(amount).toLocaleString('en-ZA', { minimumFractionDigits: 0 })}`;
}
function priceField(currency) {
  return currency === 'NGN' ? 'priceNGN' : 'priceZAR';
}

/* ===== Cart (persisted locally on the shopper's device) ===== */
function getCart() {
  try {
    return JSON.parse(localStorage.getItem('abbea_cart') || '[]');
  } catch {
    return [];
  }
}
function saveCart(cart) {
  localStorage.setItem('abbea_cart', JSON.stringify(cart));
  document.dispatchEvent(new CustomEvent('cartChanged'));
}
/* ===== Login gate — Abbéa Skins requires an account before shopping ===== */
function requireLoginOrRedirect() {
  if (!isLoggedIn()) {
    showToast('Please log in or create an account to continue');
    setTimeout(() => {
      const returnTo = window.location.pathname + window.location.search;
      window.location.href = `/account/login.html?redirect=${encodeURIComponent(returnTo)}`;
    }, 900);
    return false;
  }
  return true;
}

function addToCart(product, quantity) {
  if (!requireLoginOrRedirect()) return false;
  const cart = getCart();
  const existing = cart.find((l) => l.productId === product._id);
  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.push({
      productId: product._id,
      name: product.name,
      slug: product.slug,
      image: (product.images && product.images[0]) || null,
      quantity,
    });
  }
  saveCart(cart);
  return true;
}
function removeFromCart(productId) {
  saveCart(getCart().filter((l) => l.productId !== productId));
}
function updateCartQuantity(productId, quantity) {
  const cart = getCart();
  const line = cart.find((l) => l.productId === productId);
  if (line) {
    line.quantity = Math.max(1, quantity);
    saveCart(cart);
  }
}
function clearCart() {
  saveCart([]);
}
function cartCount() {
  return getCart().reduce((sum, l) => sum + l.quantity, 0);
}

/* ===== Wishlist (persisted locally on the shopper's device) ===== */
function getWishlist() {
  try {
    return JSON.parse(localStorage.getItem('abbea_wishlist') || '[]');
  } catch {
    return [];
  }
}
function saveWishlist(list) {
  localStorage.setItem('abbea_wishlist', JSON.stringify(list));
  document.dispatchEvent(new CustomEvent('wishlistChanged'));
}
function isWishlisted(productId) {
  return getWishlist().includes(productId);
}
function toggleWishlist(productId) {
  if (!requireLoginOrRedirect()) return null;
  const list = getWishlist();
  const idx = list.indexOf(productId);
  if (idx === -1) {
    list.push(productId);
  } else {
    list.splice(idx, 1);
  }
  saveWishlist(list);

  // Best-effort background sync — the local list is the source of truth for
  // instant UI feedback; this just keeps the account copy current so it's
  // there next time they log in on another device.
  if (isLoggedIn()) {
    customerApi(`/customers/me/wishlist/${productId}`, { method: 'POST' }).catch(() => {});
  }

  return idx === -1; // true if it was just added
}
function wishlistCount() {
  return getWishlist().length;
}

/* ===== Customer accounts ===== */
function getCustomerToken() {
  return localStorage.getItem('abbea_customer_token');
}
function setCustomerSession(token, customer) {
  localStorage.setItem('abbea_customer_token', token);
  localStorage.setItem('abbea_customer', JSON.stringify(customer));
}
function getCustomer() {
  try {
    return JSON.parse(localStorage.getItem('abbea_customer') || 'null');
  } catch {
    return null;
  }
}
function isLoggedIn() {
  return !!getCustomerToken();
}
function logoutCustomer() {
  localStorage.removeItem('abbea_customer_token');
  localStorage.removeItem('abbea_customer');
  // Clear locally-cached wishlist too, so the next person on this device
  // (or the same person logged out) doesn't see someone else's saved items.
  localStorage.removeItem('abbea_wishlist');
  document.dispatchEvent(new CustomEvent('authChanged'));
  document.dispatchEvent(new CustomEvent('wishlistChanged'));
}
async function customerApi(path, options = {}) {
  const token = getCustomerToken();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    logoutCustomer();
  }
  if (!res.ok) throw new Error(data.message || 'Request failed.');
  return data;
}

// Called right after a successful login/register: pulls the account's saved
// wishlist down, merges it with whatever was saved locally as a guest, and
// pushes the merged set back up — so nothing gets lost either direction.
async function syncWishlistOnLogin() {
  try {
    const localIds = getWishlist();
    const merged = await customerApi('/customers/me/wishlist', {
      method: 'PUT',
      body: JSON.stringify({ productIds: localIds }),
    });
    const mergedIds = merged.map((p) => p._id);
    saveWishlist(mergedIds);
  } catch {
    /* non-fatal — local wishlist still works even if sync fails */
  }
}

/* ===== API helper ===== */
async function api(path, options = {}) {
  const token = getCustomerToken();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message || `Request failed: ${res.status}`);
  }
  return res.json();
}

/* ===== Toast ===== */
function showToast(message) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 2400);
}

/* ===== Shared UI: header currency toggle + cart drawer ===== */
function bindSharedUI() {
  const toggle = document.getElementById('currencyToggle');
  if (toggle) {
    const syncActive = () => {
      const current = getCurrency();
      toggle.querySelectorAll('button').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.currency === current);
      });
    };
    toggle.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => setCurrency(btn.dataset.currency));
    });
    syncActive();
    document.addEventListener('currencyChanged', syncActive);
  }

  const accountLink = document.getElementById('accountLink');
  if (accountLink) {
    const syncAccountLink = () => {
      accountLink.href = isLoggedIn() ? '/account/dashboard.html' : '/account/login.html';
      accountLink.title = isLoggedIn() ? `Account (${getCustomer()?.name || ''})` : 'Log in';
    };
    syncAccountLink();
    document.addEventListener('authChanged', syncAccountLink);
  }

  const cartBtn = document.getElementById('cartBtn');
  const cartOverlay = document.getElementById('cartOverlay');
  const cartDrawer = document.getElementById('cartDrawer');
  const closeCart = document.getElementById('closeCart');

  function openCart() {
    renderCartDrawerContents();
    cartOverlay.classList.add('open');
    cartDrawer.classList.add('open');
  }
  function closeCartFn() {
    cartOverlay.classList.remove('open');
    cartDrawer.classList.remove('open');
  }
  if (cartBtn) cartBtn.addEventListener('click', openCart);
  if (closeCart) closeCart.addEventListener('click', closeCartFn);
  if (cartOverlay) cartOverlay.addEventListener('click', closeCartFn);

  function syncCartCount() {
    const el = document.getElementById('cartCount');
    if (el) el.textContent = cartCount();
  }
  syncCartCount();
  document.addEventListener('cartChanged', syncCartCount);
  document.addEventListener('cartChanged', renderCartDrawerContents);
  document.addEventListener('currencyChanged', renderCartDrawerContents);

  /* ---- Wishlist drawer ---- */
  const wishBtn = document.getElementById('wishBtn');
  const wishOverlay = document.getElementById('wishOverlay');
  const wishDrawer = document.getElementById('wishDrawer');
  const closeWish = document.getElementById('closeWish');

  function openWish() {
    renderWishlistDrawerContents();
    wishOverlay.classList.add('open');
    wishDrawer.classList.add('open');
  }
  function closeWishFn() {
    wishOverlay.classList.remove('open');
    wishDrawer.classList.remove('open');
  }
  if (wishBtn) wishBtn.addEventListener('click', openWish);
  if (closeWish) closeWish.addEventListener('click', closeWishFn);
  if (wishOverlay) wishOverlay.addEventListener('click', closeWishFn);

  function syncWishCount() {
    const el = document.getElementById('wishCount');
    if (el) el.textContent = wishlistCount();
  }
  syncWishCount();
  document.addEventListener('wishlistChanged', syncWishCount);
  document.addEventListener('wishlistChanged', renderWishlistDrawerContents);
  document.addEventListener('currencyChanged', renderWishlistDrawerContents);
}

async function renderWishlistDrawerContents() {
  const itemsEl = document.getElementById('wishItems');
  if (!itemsEl) return;

  const list = getWishlist();
  const currency = getCurrency();

  if (!list.length) {
    itemsEl.innerHTML = `<p style="text-align:center; color:#857e6f; padding:40px 0;">Nothing saved yet. Tap the heart on any product.</p>`;
    return;
  }

  let products = [];
  try {
    products = await api('/products');
  } catch {
    /* if API is unreachable, drawer just stays empty-ish */
  }

  itemsEl.innerHTML = list
    .map((id) => {
      const product = products.find((p) => p._id === id);
      if (!product) return '';
      const price = product[priceField(currency)];
      const img = product.images && product.images[0];
      return `
        <div class="cart-line">
          <div class="thumb-sm">${img ? `<img src="${img}" alt="${product.name}">` : ''}</div>
          <div class="cart-line-info">
            <h4>${product.name}</h4>
            <div style="font-size:0.85rem; color:#857e6f;">${formatPrice(price, currency)}</div>
            <div style="display:flex; gap:14px; margin-top:6px;">
              <span class="remove-line" data-wish-add="${product._id}" style="color: var(--gold-deep);">Add to Bag</span>
              <span class="remove-line" data-wish-remove="${product._id}">Remove</span>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  itemsEl.querySelectorAll('[data-wish-remove]').forEach((el) => {
    el.addEventListener('click', () => toggleWishlist(el.dataset.wishRemove));
  });
  itemsEl.querySelectorAll('[data-wish-add]').forEach((el) => {
    el.addEventListener('click', async () => {
      const products = await api('/products');
      const product = products.find((p) => p._id === el.dataset.wishAdd);
      if (product) {
        const added = addToCart(product, 1);
        if (!added) return; // blocked — not logged in, already redirecting
        showToast(`${product.name} added to your bag`);
      }
    });
  });
}

async function renderCartDrawerContents() {
  const itemsEl = document.getElementById('cartItems');
  const subtotalEl = document.getElementById('cartSubtotal');
  if (!itemsEl) return;

  const cart = getCart();
  const currency = getCurrency();

  if (!cart.length) {
    itemsEl.innerHTML = `<p style="text-align:center; color:#857e6f; padding:40px 0;">Your bag is empty.</p>`;
    if (subtotalEl) subtotalEl.textContent = formatPrice(0, currency);
    return;
  }

  // fetch live product data so prices/stock stay accurate
  let products = [];
  try {
    products = await api('/products');
  } catch {
    /* if API is unreachable, fall back to cached names only */
  }

  let subtotal = 0;
  itemsEl.innerHTML = cart
    .map((line) => {
      const product = products.find((p) => p._id === line.productId);
      const price = product ? product[priceField(currency)] : 0;
      subtotal += price * line.quantity;
      const img = product && product.images && product.images[0];
      return `
        <div class="cart-line">
          <div class="thumb-sm">${img ? `<img src="${img}" alt="${line.name}">` : ''}</div>
          <div class="cart-line-info">
            <h4>${line.name}</h4>
            <div style="font-size:0.85rem; color:#857e6f;">${formatPrice(price, currency)} × ${line.quantity}</div>
            <span class="remove-line" data-remove="${line.productId}">Remove</span>
          </div>
        </div>
      `;
    })
    .join('');

  itemsEl.querySelectorAll('[data-remove]').forEach((el) => {
    el.addEventListener('click', () => removeFromCart(el.dataset.remove));
  });

  if (subtotalEl) subtotalEl.textContent = formatPrice(subtotal, currency);
}

document.addEventListener('partialsReady', bindSharedUI);
