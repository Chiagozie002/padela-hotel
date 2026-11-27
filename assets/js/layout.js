/* ==========================================================================
   layout.js — builds the parts every page shares: navbar, mobile offcanvas
   and footer. In the PHP version these become includes/public/header.php and
   footer.php; the markup below can be pasted straight into them.

   Pages need: <div id="site-header"></div> and <div id="site-footer"></div>
   and <body data-page="home|inner">.
   ========================================================================== */
(function () {
  const S = window.PADELA_DEMO.settings;
  const onHome = document.body.dataset.page === 'home';
  const base = onHome ? '' : 'index.html';   // inner pages link back to the homepage sections

  // --- Inline SVG logo (icon + wordmark) --------------------------------------
  const logo = `
    <svg class="brand-svg" viewBox="0 0 190 48" role="img" aria-label="${S.hotel_name}">
      <path class="roof" d="M6 21 24 6l18 15" fill="none" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="leaf" d="M31 14c4-1 7 1 8 4-4 1-7-1-8-4z"/>
      <path class="p-ink" d="M17 42V24h9.5a6.5 6.5 0 0 1 0 13H17" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <text class="word" x="54" y="29" font-size="22">Padela</text>
      <text class="sub" x="54" y="43" font-size="10.5">HOTEL</text>
    </svg>`;

  // --- Navigation items (one source for desktop + offcanvas) ------------------
  const links = [
    ['home', 'Home', base + '#home'], ['about', 'About', base + '#about'], ['rooms', 'Rooms', base + '#rooms'],
    ['facilities', 'Facilities', base + '#facilities'], ['gallery', 'Gallery', base + '#gallery'],
    ['find-us', 'Find Us', base + '#find-us'], ['contact', 'Contact', base + '#contact'],
  ];
  const navItems = (cls) => links.map(([id, label, href]) =>
    `<a class="pd-nav-link ${cls}" data-section="${id}" href="${href || '#home'}">${label}</a>`).join('');

  // Offcanvas links: icon tile, label, arrow. --i staggers the slide-in animation.
  const icons = { home: 'fa-house', about: 'fa-circle-info', rooms: 'fa-bed', facilities: 'fa-bell-concierge', gallery: 'fa-images', 'find-us': 'fa-location-dot', contact: 'fa-envelope' };
  const ocItems = links.map(([id, label, href], i) =>
    `<a class="pd-nav-link oc-link" style="--i:${i}" data-section="${id}" href="${href}"><span class="oc-ico"><i class="fa-solid ${icons[id]}"></i></span><span>${label}</span><i class="fa-solid fa-chevron-right oc-arrow"></i></a>`).join('');
  const socialLinks = [['facebook', 'fa-facebook-f', 'Facebook'], ['instagram', 'fa-instagram', 'Instagram'], ['x_twitter', 'fa-x-twitter', 'X'], ['whatsapp', 'fa-whatsapp', 'WhatsApp']]
    .filter(([k]) => S[k]);

  // --- Header: desktop navbar + offcanvas -------------------------------------
  document.getElementById('site-header').innerHTML = `
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="pd-header ${onHome ? 'on-hero' : 'solid'}" id="pdHeader">
      <div class="container d-flex align-items-center justify-content-between gap-3">
        <a href="index.html" aria-label="Padela Hotel home">${logo}</a>
        <nav class="d-none d-lg-flex align-items-center gap-1" aria-label="Main">${navItems('')}</nav>
        <div class="d-flex align-items-center gap-2">
          <button class="theme-toggle" type="button"></button>
          <a href="reservation.html" class="btn-pd btn-sm-pd d-none d-lg-inline-flex">Book Now</a>
          <button class="nav-burger d-lg-none" type="button" data-bs-toggle="offcanvas" data-bs-target="#pdMenu" aria-controls="pdMenu" aria-label="Open menu"><i class="fa-solid fa-bars"></i></button>
        </div>
      </div>
    </header>

    <div class="offcanvas offcanvas-end pd-offcanvas" tabindex="-1" id="pdMenu" aria-labelledby="pdMenuLabel">
      <div class="offcanvas-header">
        <span id="pdMenuLabel">${logo}</span>
        <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close menu"></button>
      </div>
      <div class="offcanvas-body d-flex flex-column">
        <nav class="oc-nav" aria-label="Mobile">${ocItems}</nav>
        <div class="oc-contact">
          <a href="tel:${S.phone}"><i class="fa-solid fa-phone"></i>${S.phone}</a>
          <a href="mailto:${S.email}"><i class="fa-solid fa-envelope"></i>${S.email}</a>
        </div>
        <div class="oc-foot">
          <div class="oc-theme"><span>Appearance</span><button class="theme-toggle" type="button"></button></div>
          <a href="reservation.html" class="btn-pd"><i class="fa-solid fa-calendar-check"></i> Book Your Stay</a>
          <div class="oc-social">${socialLinks.map(([k, i, n]) => `<a href="${S[k]}" aria-label="${n}" rel="noopener"><i class="fa-brands ${i}"></i></a>`).join('')}</div>
        </div>
      </div>
    </div>`;

  // --- Footer -----------------------------------------------------------------
  const social = [['facebook', 'fa-facebook-f', 'Facebook'], ['instagram', 'fa-instagram', 'Instagram'], ['x_twitter', 'fa-x-twitter', 'X'], ['whatsapp', 'fa-whatsapp', 'WhatsApp']]
    .filter(([k]) => S[k]).map(([k, i, n]) => `<a href="${S[k]}" aria-label="${n}" rel="noopener"><i class="fa-brands ${i}"></i></a>`).join('');
  document.getElementById('site-footer').innerHTML = `
    <footer class="pd-footer">
      <div class="container">
        <div class="row g-4 g-lg-5">
          <div class="col-12 col-lg-5">
            <a href="index.html" aria-label="Padela Hotel home">${logo}</a>
            <p class="footer-slogan" data-setting="slogan"></p>
            <p class="mb-0" style="max-width:38ch" data-setting="short_description"></p>
          </div>
          <div class="col-12 col-sm-7 col-lg-4">
            <h4>Quick links</h4>
            <ul class="footer-links two-col">
              ${links.filter(([id]) => id !== 'find-us').map(([, l, h]) => `<li><a href="${h}">${l}</a></li>`).join('')}
            </ul>
          </div>
          <div class="col-12 col-sm-5 col-lg-3">
            <h4>Follow us</h4>
            <div class="social-links">${social}</div>
            <a class="footer-check" href="check-reservation.html"><i class="fa-solid fa-magnifying-glass"></i>Check a reservation</a>
          </div>
        </div>
        <div class="footer-bottom d-flex flex-wrap justify-content-between gap-2">
          <span>&copy; <span id="yr"></span> <span data-setting="hotel_name"></span>. All rights reserved.</span>
          <span data-setting="footer_credit"></span>
        </div>
      </div>
    </footer>`;
  document.getElementById('yr').textContent = new Date().getFullYear();

  // --- Bind site settings to any [data-setting] / [data-setting-href] element --
  document.querySelectorAll('[data-setting]').forEach((el) => { el.textContent = S[el.dataset.setting] || ''; });
  document.querySelectorAll('[data-setting-href]').forEach((el) => {
    const [key, prefix = ''] = el.dataset.settingHref.split('|');
    el.href = prefix + S[key];
  });

  window.PadelaTheme.syncButtons();

  // --- Header behaviour: solid after scrolling ---------------------------------
  const header = document.getElementById('pdHeader');
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 40);
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });

  // --- Offcanvas: close on link click, then jump to the section ----------------
  const menuEl = document.getElementById('pdMenu');
  const menu = new bootstrap.Offcanvas(menuEl);
  menuEl.querySelectorAll('.oc-link').forEach((a) => a.addEventListener('click', (e) => {
    const href = a.getAttribute('href');
    if (!href.startsWith('#')) { return; }       // other page: normal navigation
    e.preventDefault();
    menuEl.addEventListener('hidden.bs.offcanvas', () => {
      history.replaceState(null, '', href);
      document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
    }, { once: true });
    menu.hide();
  }));

  // --- Scrollspy (home page): highlight the link of the section in view --------
  if (onHome) {
    const ids = links.map(([id]) => id);
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        document.querySelectorAll('.pd-nav-link').forEach((l) => l.classList.toggle('active', l.dataset.section === en.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ids.forEach((id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
  }
})();
