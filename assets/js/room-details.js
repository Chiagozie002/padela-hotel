/* ==========================================================================
   room-details.js — room details page. Reads ?id=<room id> from the URL and
   asks PadelaAPI for that room (later: api/public/get-room-details.php).
   The browser only ever sends the id; price and capacity always come from
   the data source, never from the URL.
   ========================================================================== */
(async function () {
  const { price, esc } = window.PadelaFmt;
  const A = window.PADELA_DEMO.AMENITIES;
  const root = document.getElementById('detailRoot');
  const id = new URLSearchParams(location.search).get('id');

  /* ---- Skeleton that mirrors the final layout --------------------------------- */
  root.innerHTML = `
    <div class="row g-4 g-lg-5" aria-hidden="true">
      <div class="col-lg-8">
        <div class="skeleton" style="aspect-ratio:16/10;border-radius:26px"></div>
        <div class="row g-2 mt-1">${'<div class="col-3"><div class="skeleton" style="aspect-ratio:4/3;border-radius:12px"></div></div>'.repeat(4)}</div>
        <div class="skeleton sk-line lg mt-4"></div><div class="skeleton sk-line mt-3"></div><div class="skeleton sk-line mt-2"></div>
      </div>
      <div class="col-lg-4"><div class="skeleton" style="height:320px;border-radius:26px"></div></div>
    </div>`;

  /* ---- Load the room -------------------------------------------------------------- */
  let data;
  try { data = await PadelaAPI.getRoomDetails(id); }
  catch {
    // Not found: friendly message instead of a broken page
    document.getElementById('roomTitle').textContent = 'Room not found';
    document.getElementById('crumbName').textContent = 'Not found';
    root.innerHTML = `<div class="text-center py-5"><h2>We could not find that room</h2>
      <p class="text-muted">It may have been removed or the link is incorrect.</p>
      <a href="index.html#rooms" class="btn-pd">Browse all rooms</a></div>`;
    PadelaToast.error('That room could not be found.');
    return;
  }
  const r = data.room;
  document.title = `${r.name} | Padela Hotel`;
  document.getElementById('roomTitle').textContent = r.name;
  document.getElementById('crumbName').textContent = r.name;

  const full = r.available === 0;
  const availText = full ? 'Fully booked right now' : r.available <= 2 ? `Only ${r.available} left` : 'Available';

  /* ---- Page content --------------------------------------------------------------- */
  root.innerHTML = `
    <div class="row g-4 g-lg-5">
      <div class="col-lg-8">
        <!-- Gallery: main image + thumbnails; clicking the main image opens the lightbox -->
        <div class="detail-gallery">
          <img class="main-img" id="mainImg" src="${esc(r.gallery[0])}" alt="${esc(r.name)}" tabindex="0" role="button" aria-label="Open image viewer">
          <div class="detail-thumbs" id="thumbs">
            ${r.gallery.map((g, i) => `<button type="button" class="${i === 0 ? 'active' : ''}" data-i="${i}" aria-label="Show photo ${i + 1}"><img src="${esc(g)}" alt="" loading="lazy"></button>`).join('')}
          </div>
        </div>

        <div class="d-flex flex-wrap align-items-center gap-2 mt-4">
          <span class="room-cat">${esc(r.category)}</span>
          <span class="badge rounded-pill text-bg-success">${availText}</span>
        </div>
        <h2 class="mt-2">About this room</h2>
        <p class="text-muted">${esc(r.description)}</p>

        <h3 class="h5 mt-4 mb-3">Room details</h3>
        <ul class="spec-list">
          <li><small>Guests</small><strong>Up to ${r.maxGuests}</strong></li>
          <li><small>Beds</small><strong>${esc(r.beds)}</strong></li>
          <li><small>Size</small><strong>${esc(r.size)}</strong></li>
          <li><small>Category</small><strong>${esc(r.category)}</strong></li>
        </ul>

        <h3 class="h5 mt-4 mb-3">Amenities</h3>
        <div class="d-flex flex-wrap gap-2">
          ${r.amenities.map((k) => `<span class="amenity-chip"><i class="fa-solid ${A[k].icon}"></i>${esc(A[k].label)}</span>`).join('')}
        </div>
      </div>

      <div class="col-lg-4">
        <aside class="booking-card">
          <small class="text-muted">From</small>
          <div class="price">${price(r.price)} <small class="fs-6 fw-normal text-muted">/ night</small></div>
          <ul class="list-unstyled my-3 small text-muted d-grid gap-2">
            <li><i class="fa-solid fa-user-group me-2 text-success"></i>Up to ${r.maxGuests} guests</li>
            <li><i class="fa-solid fa-hand-holding-dollar me-2 text-success"></i>Pay at the hotel, no card needed</li>
            <li><i class="fa-solid fa-clock me-2 text-success"></i>We confirm your booking by email</li>
          </ul>
          <a class="btn-pd w-100 ${full ? 'disabled' : ''}" href="reservation.html?room=${esc(r.id)}" ${full ? 'aria-disabled="true"' : ''}>
            <i class="fa-solid fa-calendar-check"></i> Book Now</a>
          ${full ? '<p class="small text-muted mt-2 mb-0">This room is fully booked at the moment. Check similar rooms below.</p>' : ''}
        </aside>
      </div>
    </div>`;

  /* ---- Gallery behaviour ------------------------------------------------------------ */
  const items = r.gallery.map((src, i) => ({ src, caption: `${r.name}, photo ${i + 1}` }));
  const mainImg = document.getElementById('mainImg');
  let current = 0;
  document.getElementById('thumbs').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    current = +b.dataset.i; mainImg.src = r.gallery[current];
    document.querySelectorAll('#thumbs button').forEach((t) => t.classList.toggle('active', t === b));
  });
  const openLb = () => PadelaLightbox.open(items, current);
  mainImg.addEventListener('click', openLb);
  mainImg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(); } });

  /* ---- Similar rooms ------------------------------------------------------------------ */
  if (data.similar.length) {
    document.getElementById('similarGrid').innerHTML = data.similar.map((s) => PadelaRooms.col(PadelaRooms.cardHTML(s))).join('');
    document.getElementById('similarSection').hidden = false;
  }
})();
