(function () {
  const footerHTML = `
  <style>
    .site-footer {
      background: #0d3b3e;
      color: #fff;
      padding: 42px 26px 24px;
      font-family: Arial, Helvetica, sans-serif;
      margin-top: 40px;
    }
    .site-footer a { text-decoration: none; color: #fff; transition: opacity 0.2s; }
    .site-footer a:hover { opacity: 0.75; }
    .sf-top {
      max-width: 1050px;
      margin: 0 auto;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 24px;
    }
    .sf-brand-col { max-width: 260px; }
    .sf-logo {
      height: 46px;
      max-width: 190px;
      object-fit: contain;
      background: #fff;
      padding: 5px 9px;
      border-radius: 3px;
      display: block;
      margin-bottom: 18px;
    }
    .sf-socials { display: flex; gap: 16px; margin-bottom: 22px; align-items: center; }
    .sf-socials a svg { width: 20px; height: 20px; fill: #fff; display: block; }
    .sf-links a {
      display: block;
      font-size: 14px;
      margin: 10px 0;
      color: #e8eefc;
    }
    .sf-links a.gold { color: #f2b705; font-weight: bold; }
    .sf-track-btn {
      background: #e05a00;
      color: #fff !important;
      font-weight: bold;
      font-size: 15px;
      padding: 13px 24px;
      border-radius: 2px;
      display: inline-block;
      box-shadow: 0 4px 12px rgba(217,0,0,0.3);
      margin-top: 8px;
    }
    .sf-cols {
      max-width: 1050px;
      margin: 28px auto 0;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 30px;
    }
    .sf-cols h4 { font-size: 15px; margin-bottom: 12px; color: #fff; }
    .sf-cols a {
      display: block;
      font-size: 14px;
      margin: 9px 0;
      color: #e0f2f1;
      line-height: 1.4;
    }
    .sf-bottom {
      max-width: 1050px;
      margin: 30px auto 0;
      padding-top: 18px;
      border-top: 1px solid rgba(255,255,255,0.18);
      font-size: 12px;
      color: #cbd6f0;
      line-height: 1.7;
    }
    .sf-bottom a { text-decoration: underline; margin-right: 14px; color: #fff; }
    @media (max-width: 640px) {
      .sf-top { flex-direction: column; }
      .sf-cols { grid-template-columns: 1fr 1fr; gap: 18px; }
    }
  </style>

  <footer class="site-footer">
    <div class="sf-top">
      <div class="sf-brand-col">
        <img src="/images/logo.png" alt="FB Worldwide Express Delivery" class="sf-logo" onerror="this.style.display='none'">
        <div class="sf-socials">
          <!-- LinkedIn SVG -->
          <a href="#" aria-label="LinkedIn">
            <svg viewBox="0 0 24 24"><path d="M4.98 3.5C4.98 4.88 3.87 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5zM.5 8h4v12h-4V8zm7.5 0h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V20h-4v-5.5c0-1.3-.02-3-1.85-3-1.85 0-2.13 1.44-2.13 2.9V20H8V8z"/></svg>
          </a>
          <!-- Instagram SVG -->
          <a href="#" aria-label="Instagram">
            <svg viewBox="0 0 24 24"><path d="M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.3 1 .4 2.2.1 1.3.1 1.7.1 4.9s0 3.6-.1 4.9c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1 .3-2.2.4-1.3.1-1.7.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.8-.2-2.2-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.3-1-.4-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.9c.1-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1-.3 2.2-.4C8.4 2.2 8.8 2.2 12 2.2zm0 3.8a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm0 9.9a3.9 3.9 0 1 1 0-7.8 3.9 3.9 0 0 1 0 7.8zm6.2-10.1a1.4 1.4 0 1 1-2.8 0 1.4 1.4 0 0 1 2.8 0z"/></svg>
          </a>
          <!-- Twitter / X SVG -->
          <a href="#" aria-label="Twitter">
            <svg viewBox="0 0 24 24"><path d="M23 4.9c-.8.4-1.7.6-2.6.8a4.5 4.5 0 0 0 2-2.5c-.9.5-1.9.9-2.9 1.1a4.5 4.5 0 0 0-7.7 4.1A12.8 12.8 0 0 1 2.5 3.6a4.5 4.5 0 0 0 1.4 6 4.4 4.4 0 0 1-2-.6v.1a4.5 4.5 0 0 0 3.6 4.4 4.5 4.5 0 0 1-2 .1 4.5 4.5 0 0 0 4.2 3.1A9 9 0 0 1 1 18.6a12.7 12.7 0 0 0 6.9 2c8.3 0 12.8-6.9 12.8-12.8v-.6c.9-.6 1.6-1.4 2.3-2.3z"/></svg>
          </a>
        </div>
        <div class="sf-links">
          <a href="/about" class="gold">About Us</a>
          <a href="/contact">Contact Us</a>
          <a href="/faq">FAQ</a>
          <a href="/privacy">Accessibility Plan</a>
          <a href="/terms">Forced Labour Policy</a>
        </div>
        <a href="/track" class="sf-track-btn">Track Shipment</a>
      </div>
    </div>

    <div class="sf-cols">
      <div>
        <h4>Services</h4>
        <a href="/services">Air Freight Shipping</a>
        <a href="/services">Customs Clearance</a>
        <a href="/services">Cross-border eCommerce</a>
        <a href="/services">Time Critical</a>
        <a href="/services">Warehouse &amp; Fulfillment</a>
      </div>
      <div>
        <h4>Industries</h4>
        <a href="/industries">Aerospace</a>
        <a href="/industries">eCommerce &amp; Retail</a>
        <a href="/industries">Life Sciences &amp; Healthcare</a>
        <a href="/industries">Technology</a>
      </div>
    </div>

    <div class="sf-bottom">
      <div>&copy; 2026 FB Worldwide Express Delivery. All Rights Reserved.</div>
      <div style="margin-top:6px;">
        <a href="/privacy">Privacy Policy</a>
        <a href="/terms">Terms of Service</a>
      </div>
    </div>
  </footer>
  `;

  document.addEventListener('DOMContentLoaded', function () {
    const holder = document.createElement('div');
    holder.innerHTML = footerHTML;
    document.body.appendChild(holder.firstElementChild);
  });
})();
