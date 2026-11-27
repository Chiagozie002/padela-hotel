/* ==========================================================================
   rooms.js — builds room cards and skeletons (PUBLIC site).
   Used by the homepage grid and the "similar rooms" row on the details page.
   (The admin's Room Management page lives in admin-rooms.js.)
   ========================================================================== */
(function () {
  const { price, esc } = window.PadelaFmt;
  const A = window.PADELA_DEMO.AMENITIES;

  // Availability indicator shown on the photo
  function availability(n) {
    if (n === 0) return { cls: 'none', text: 'Fully booked' };
    if (n <= 2) return { cls: 'low', text: `Only ${n} left` };
    return { cls: '', text: 'Available' };
  }

  // One card. Book Now / View Details pass the room's unique id, never a price.
  function cardHTML(r) {
    const av = availability(r.available);
    const chips = r.amenities.slice(0, 3).map((k) => `<span title="${esc(A[k].label)}"><i class="fa-solid ${A[k].icon}"></i></span>`).join('');
    return `
      <article class="room-card">
        <a class="room-media" href="room-details.html?id=${esc(r.id)}" tabindex="-1" aria-hidden="true">
          <img src="${esc(r.image)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
          <span class="badge-avail ${av.cls}">${av.text}</span>
        </a>
        <div class="room-body">
          <span class="room-cat">${esc(r.category)}</span>
          <h3>${esc(r.name)}</h3>
          <p class="room-desc">${esc(r.short)}</p>
          <div class="room-meta">
            <span><i class="fa-solid fa-user-group"></i>Up to ${r.maxGuests}</span>
            <span class="d-flex gap-2">${chips}</span>
          </div>
          <div class="room-price">${price(r.price)} <small>/ night</small></div>
          <div class="room-actions">
            <a class="btn-pd-outline" href="room-details.html?id=${esc(r.id)}">View Details</a>
            <a class="btn-pd ${r.available === 0 ? 'disabled' : ''}" href="reservation.html?room=${esc(r.id)}" ${r.available === 0 ? 'aria-disabled="true"' : ''}>Book Now</a>
          </div>
        </div>
      </article>`;
  }

  // Skeleton with the same layout as a real card
  const skeletonCard = () => `
    <div class="sk-card" aria-hidden="true">
      <div class="skeleton sk-img"></div>
      <div class="sk-body">
        <div class="skeleton sk-line sm"></div><div class="skeleton sk-line lg"></div>
        <div class="skeleton sk-line"></div><div class="skeleton sk-line"></div>
        <div class="skeleton sk-line lg"></div>
      </div>
    </div>`;

  // Wraps cards in the responsive grid columns (2 mobile / 3 tablet / 4 desktop)
  const col = (inner, cls = '', attrs = '') => `<div class="col ${cls}" ${attrs}>${inner}</div>`;

  window.PadelaRooms = { cardHTML, skeletonCard, col };
})();
