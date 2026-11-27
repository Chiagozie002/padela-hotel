/* ==========================================================================
   home.js — homepage sections. Content comes from PadelaAPI, so swapping in
   real endpoints later does not change this file.
   ========================================================================== */
(async function () {
  const D = window.PADELA_DEMO;
  const { esc } = window.PadelaFmt;
  const $ = (id) => document.getElementById(id);

  /* ---- 1. HERO: text carousel over background photos ----------------------- */
  const slides = D.hero;
  $('heroInner').innerHTML = slides.map((s, i) => `
    <div class="carousel-item ${i === 0 ? 'active' : ''}" data-bs-interval="6500">
      <div class="hero-slide" style="background-image:url('${esc(s.image)}')">
        <div class="container">
          <h1>${esc(s.title)}</h1>
          <p>${esc(s.text)}</p>
          <div class="hero-actions">
            <a href="#rooms" class="btn-pd">Explore Rooms</a>
            <a href="reservation.html" class="btn-pd-light">Book Your Stay</a>
          </div>
          <ul class="hero-chips"><li><i class="fa-solid fa-hand-holding-dollar"></i>Pay at the hotel</li><li><i class="fa-solid fa-envelope-circle-check"></i>Confirmation by email</li><li><i class="fa-solid fa-bolt"></i>Book in minutes</li></ul>
        </div>
      </div>
    </div>`).join('');
  $('heroDots').innerHTML = slides.map((_, i) => `<button type="button" class="${i === 0 ? 'active' : ''}" data-bs-target="#heroCarousel" data-bs-slide-to="${i}" aria-label="Slide ${i + 1}"></button>`).join('');
  const heroEl = $('heroCarousel');
  heroEl.addEventListener('slid.bs.carousel', (e) => {
    $('heroDots').querySelectorAll('button').forEach((b, i) => b.classList.toggle('active', i === e.to));
  });
  // Respect reduced motion: don't auto-rotate
  new bootstrap.Carousel(heroEl, { ride: matchMedia('(prefers-reduced-motion: reduce)').matches ? false : 'carousel', pause: false });

  /* ---- 2. ABOUT highlights --------------------------------------------------- */
  $('aboutHighlights').innerHTML = D.highlights.map((h) => `
    <li><i class="fa-solid ${h.icon}"></i><div><strong>${esc(h.title)}</strong><span>${esc(h.text)}</span></div></li>`).join('');

  /* ---- 3. FACILITIES --------------------------------------------------------- */
  $('facilityGrid').innerHTML = D.facilities.map((f) => `
    <div class="col-6 col-lg-3 reveal">
      <div class="facility"><i class="fa-solid ${f.icon}"></i><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></div>
    </div>`).join('');

  /* ---- 4. GALLERY (opens the shared lightbox) ------------------------------- */
  $('galleryGrid').innerHTML = D.gallery.map((g, i) => `
    <button type="button" class="gallery-item reveal ${g.wide ? 'wide' : ''}" data-i="${i}" aria-label="View photo: ${esc(g.caption)}">
      <img src="${esc(g.src)}" alt="${esc(g.caption)}" loading="lazy" onerror="this.style.visibility='hidden'">
    </button>`).join('');
  $('galleryGrid').addEventListener('click', (e) => {
    const b = e.target.closest('.gallery-item'); if (b) PadelaLightbox.open(D.gallery, +b.dataset.i);
  });

  /* ---- 5. MAP + contact details --------------------------------------------- */
  const s = await PadelaAPI.getSettings();
  $('mapFrame').src = s.map_embed;

  /* ---- 6. ROOMS: skeleton -> data -> category filters ----------------------- */
  const grid = $('roomGrid'), filters = $('roomFilters');
  grid.innerHTML = Array.from({ length: 8 }, () => PadelaRooms.col(PadelaRooms.skeletonCard())).join('');

  try {
    const [cats, rooms] = await Promise.all([PadelaAPI.getRoomCategories(), PadelaAPI.getRooms()]);

    // Filter buttons are generated from the categories, never hardcoded.
    // A new category added by the admin appears here automatically.
    const only = cats.filter((c) => rooms.some((r) => r.categoryId === c.id));
    filters.innerHTML = [`<button class="filter-btn active" data-cat="all">All Rooms</button>`]
      .concat(only.map((c) => `<button class="filter-btn" data-cat="${c.id}">${esc(c.name)}</button>`)).join('');

    grid.innerHTML = rooms.map((r) => PadelaRooms.col(PadelaRooms.cardHTML(r), 'room-col', `data-cat="${r.categoryId}"`)).join('');

    filters.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-btn'); if (!btn) return;
      filters.querySelectorAll('.filter-btn').forEach((b) => b.classList.toggle('active', b === btn));
      const cat = btn.dataset.cat;
      // Fade out non-matching cards, then remove them from the layout
      grid.querySelectorAll('.room-col').forEach((c) => {
        const show = cat === 'all' || c.dataset.cat === cat;
        if (show) { c.hidden = false; requestAnimationFrame(() => c.classList.remove('hiding')); }
        else { c.classList.add('hiding'); setTimeout(() => { if (c.classList.contains('hiding')) c.hidden = true; }, 330); }
      });
    });
  } catch (err) {
    grid.innerHTML = '<p class="text-center text-muted">We could not load the rooms. Please refresh the page.</p>';
    PadelaToast.error('Rooms could not be loaded. Please try again.');
  }

  /* ---- 7. CONTACT FORM (demo: validates, then shows a success toast) --------- */
  const form = $('contactForm');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    form.classList.add('was-validated');
    let ok = true;
    // Frontend validation only; the PHP endpoint will repeat all checks.
    form.querySelectorAll('[required]').forEach((f) => {
      const bad = !f.value.trim() || (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value)) ||
                  (f.name === 'phone' && f.value && !/^[+\d][\d\s()-]{6,17}$/.test(f.value));
      f.classList.toggle('is-invalid', bad); if (bad) ok = false;
    });
    const phone = form.elements.phone;
    if (phone.value && !/^[+\d][\d\s()-]{6,17}$/.test(phone.value)) { phone.classList.add('is-invalid'); ok = false; } else phone.classList.remove('is-invalid');
    if (!ok) { PadelaToast.error('Please fix the highlighted fields and try again.'); return; }

    const btn = form.querySelector('button[type=submit]'), label = btn.innerHTML;
    btn.disabled = true; btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Sending';
    try {
      await PadelaAPI.submitContact(Object.fromEntries(new FormData(form)));
      PadelaToast.success('Thank you. We will reply as soon as we can.', { title: 'Message sent' });
      form.reset(); form.classList.remove('was-validated');
    } catch { PadelaToast.error('Your message was not sent. Please try again.'); }
    btn.disabled = false; btn.innerHTML = label;
  });
  form.addEventListener('input', (e) => e.target.classList.remove('is-invalid'));

  PadelaUI.reveal();
})();
