function renderHeader() {
  return `
  <header class="site-header">
    <div class="wrap">
      <a href="/index.html" class="logo-mark"><img src="/images/abbea-logo-header.png" alt="Abbéa Skins" class="logo-img"></a>
      <nav class="main-nav">
        <a href="/shop.html">Shop</a>
        <a href="/shop.html?category=body-butter">Body Butters</a>
        <a href="/shop.html?category=body-oil">Body Oils</a>
        <a href="/about.html">Our Story</a>
      </nav>
      <div class="header-actions">
        <div class="currency-toggle" id="currencyToggle">
          <button data-currency="ZAR">ZAR</button>
          <button data-currency="NGN">NGN</button>
        </div>
        <a href="#" class="icon-btn" id="accountLink" title="Account">👤</a>
        <div class="icon-btn" id="wishBtn" title="Wishlist">
          ♡<span class="icon-count" id="wishCount">0</span>
        </div>
        <div class="icon-btn cart-btn" id="cartBtn" title="Cart">
          🛍<span class="icon-count" id="cartCount">0</span>
        </div>
      </div>
    </div>
  </header>
  `;
}

function renderFooter() {
  return `
  <footer class="site-footer">
    <div class="wrap">
      <div class="footer-grid">
        <div>
          <a href="/index.html" class="logo-mark"><img src="/images/abbea-logo-header.png" alt="Abbéa Skins" class="logo-img"></a>
          <p style="margin-top:16px; max-width:320px;">Luxury body butters and oils, formulated for skin that deserves the good stuff. Shipping to South Africa and Nigeria.</p>
          <div class="social-row">
            <a href="https://instagram.com/abbea_body_care" target="_blank" rel="noopener" title="Instagram">IG</a>
            <a href="mailto:abbeaskins@gmail.com" title="Email">✉</a>
          </div>
        </div>
        <div>
          <h4>Shop</h4>
          <ul>
            <li><a href="/shop.html?category=body-butter">Body Butters</a></li>
            <li><a href="/shop.html?category=body-oil">Body Oils</a></li>
          </ul>
        </div>
        <div>
          <h4>Company</h4>
          <ul>
            <li><a href="/about.html">About Us</a></li>
            <li><a href="/privacy-policy.html">Privacy Policy</a></li>
            <li><a href="/return-policy.html">Returns &amp; Refunds</a></li>
          </ul>
        </div>
        <div>
          <h4>Get in touch</h4>
          <ul>
            <li><a href="mailto:abbeaskins@gmail.com">abbeaskins@gmail.com</a></li>
            <li><a href="tel:+27835218666">+27 83 521 8666</a></li>
            <li><a href="https://instagram.com/abbea_body_care" target="_blank" rel="noopener">@abbea_body_care</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>&copy; ${new Date().getFullYear()} Abbéa Skins. All rights reserved.</span>
        <span>Johannesburg, South Africa · Shipping to SA &amp; Nigeria</span>
      </div>
    </div>
  </footer>
  `;
}

function renderCartDrawer() {
  return `
  <div class="cart-overlay" id="cartOverlay"></div>
  <aside class="cart-drawer" id="cartDrawer">
    <div class="cart-header">
      <h3 style="margin:0;">Your Bag</h3>
      <button class="close-btn" id="closeCart">&times;</button>
    </div>
    <div class="cart-items" id="cartItems"></div>
    <div class="cart-footer">
      <div class="cart-row"><span>Subtotal</span><span id="cartSubtotal">—</span></div>
      <p style="font-size:0.78rem; color:#857e6f;">Delivery calculated at checkout</p>
      <a href="/checkout.html" class="btn btn-primary btn-block">Checkout</a>
    </div>
  </aside>

  <div class="cart-overlay" id="wishOverlay"></div>
  <aside class="cart-drawer" id="wishDrawer">
    <div class="cart-header">
      <h3 style="margin:0;">Wishlist</h3>
      <button class="close-btn" id="closeWish">&times;</button>
    </div>
    <div class="cart-items" id="wishItems"></div>
  </aside>
  `;
}

document.addEventListener('DOMContentLoaded', () => {
  const headerSlot = document.getElementById('headerSlot');
  const footerSlot = document.getElementById('footerSlot');
  const cartSlot = document.getElementById('cartSlot');
  if (headerSlot) headerSlot.innerHTML = renderHeader();
  if (footerSlot) footerSlot.innerHTML = renderFooter();
  if (cartSlot) cartSlot.innerHTML = renderCartDrawer();

  // fire a custom event so store.js knows the DOM is ready to bind to
  document.dispatchEvent(new CustomEvent('partialsReady'));
});
