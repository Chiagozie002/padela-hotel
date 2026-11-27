/* ==========================================================================
   reservation.js — reservation form.
   - Pre-selects the room from ?room=<id> (only the id is trusted; the price
     and capacity are always read from the room data, never from the URL).
   - Shows a live summary: nights and estimated total.
   - Validates with the same rules the server will use (PadelaValidate).
   ========================================================================== */
(async function () {
  const { price, esc, date } = window.PadelaFmt;
  const V = window.PadelaValidate;
  const form = document.getElementById('resForm'), summary = document.getElementById('summary');
  const $ = (n) => form.elements[n];
  let rooms = [];

  /* ---- 1. Countries (short list; the real site can use a full list) --------- */
  const countries = ['Nigeria', 'Ghana', 'Cameroon', 'Benin', 'Togo', 'Niger', 'Chad', 'Senegal', 'Ivory Coast', 'Kenya', 'South Africa', 'Egypt',
    'United Kingdom', 'United States', 'Canada', 'Germany', 'France', 'Italy', 'Spain', 'Netherlands', 'China', 'India', 'United Arab Emirates', 'Other'];
  $('country').innerHTML = '<option value="">Choose country</option>' + countries.map((c) => `<option ${c === 'Nigeria' ? 'selected' : ''}>${c}</option>`).join('');

  /* ---- 2. Summary skeleton while rooms load ------------------------------------ */
  summary.innerHTML = `<div class="skeleton" style="aspect-ratio:16/9;border-radius:0"></div>
    <div class="sum-body"><div class="skeleton sk-line lg"></div><div class="skeleton sk-line mt-3"></div><div class="skeleton sk-line mt-2"></div><div class="skeleton sk-line mt-4"></div></div>`;

  /* ---- 3. Load rooms and pre-select ------------------------------------------- */
  try { rooms = await PadelaAPI.getRooms(); }
  catch { PadelaToast.error('Rooms could not be loaded. Please refresh the page.'); return; }

  const bookable = rooms.filter((r) => r.available > 0);
  $('roomId').innerHTML = '<option value="">Choose a room</option>' +
    bookable.map((r) => `<option value="${esc(r.id)}">${esc(r.name)} (${esc(r.category)}) - ${price(r.price)} / night</option>`).join('');
  const wanted = new URLSearchParams(location.search).get('room');
  if (wanted) {
    if (bookable.some((r) => r.id === wanted)) $('roomId').value = wanted;
    else PadelaToast.info('That room is not available to book right now. Please choose another.');
  }

  /* ---- 4. Date limits: no past check-in, check-out after check-in --------------- */
  const today = V.ymd(new Date());
  $('checkIn').min = today;
  const addDay = (s) => { const [y, m, d] = s.split('-').map(Number); return V.ymd(new Date(y, m - 1, d + 1)); };
  $('checkIn').addEventListener('change', () => {
    $('checkOut').min = $('checkIn').value ? addDay($('checkIn').value) : today;
    if ($('checkOut').value && $('checkOut').value <= $('checkIn').value) $('checkOut').value = '';
  });

  /* ---- 5. Live summary ------------------------------------------------------------ */
  function renderSummary() {
    const room = rooms.find((r) => r.id === $('roomId').value);
    if (!room) {
      summary.innerHTML = `<div class="sum-body text-center py-5"><i class="fa-solid fa-bed fs-2 text-muted mb-3"></i><h3 class="h5">Pick a room to see your price</h3><p class="text-muted mb-0">Your total updates as you choose dates.</p></div>`;
      return;
    }
    const ci = $('checkIn').value, co = $('checkOut').value;
    const n = ci && co && co > ci ? V.nights(ci, co) : 0;
    summary.innerHTML = `
      <img class="sum-img" src="${esc(room.image)}" alt="${esc(room.name)}" onerror="this.style.visibility='hidden'">
      <div class="sum-body">
        <span class="room-cat">${esc(room.category)}</span>
        <h3 class="h4 mb-1">${esc(room.name)}</h3>
        <p class="text-muted small">${esc(room.short)}</p>
        <div class="sum-row"><span>Price per night</span><strong>${price(room.price)}</strong></div>
        <div class="sum-row"><span>Maximum guests</span><strong>${room.maxGuests}</strong></div>
        <div class="sum-row"><span>Dates</span><strong>${n ? `${date(ci)} to ${date(co)}` : 'Not chosen yet'}</strong></div>
        <div class="sum-row"><span>Nights</span><strong>${n || '-'}</strong></div>
        <div class="sum-total"><span>Estimated total</span><strong>${n ? price(room.price * n) : '-'}</strong></div>
        <div class="pay-note"><i class="fa-solid fa-hand-holding-dollar"></i><span>You pay at the hotel. Your request stays <b>pending</b> until we approve it, and we will email you.</span></div>
      </div>`;
  }
  renderSummary();
  ['roomId', 'checkIn', 'checkOut'].forEach((n) => $(n).addEventListener('change', renderSummary));

  /* ---- 6. Validation display ---------------------------------------------------------- */
  const data = () => Object.fromEntries(new FormData(form));
  function showErrors(errors) {
    [...form.elements].forEach((el) => {
      if (!el.name) return;
      const msg = errors[el.name];
      el.classList.toggle('is-invalid', !!msg);
      const fb = el.parentElement.querySelector('.invalid-feedback'); if (fb) fb.textContent = msg || '';
    });
  }
  const check = () => V.reservation(data(), rooms.find((r) => r.id === $('roomId').value));
  // Re-check a field as soon as the visitor edits one that is already flagged
  form.addEventListener('input', (e) => { if (e.target.classList.contains('is-invalid')) { const err = check()[e.target.name]; if (!err) showErrors({ ...check(), [e.target.name]: '' }); } });
  form.addEventListener('change', (e) => { if (e.target.name === 'adults' || e.target.name === 'children') { const had = $('adults').classList.contains('is-invalid'); if (had) showErrors(check()); } });

  /* ---- 7. Submit ---------------------------------------------------------------------------- */
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errors = check(); showErrors(errors);
    if (Object.keys(errors).length) {
      PadelaToast.error('Please fix the highlighted fields.');
      form.querySelector('.is-invalid')?.focus(); return;
    }
    const btn = document.getElementById('resSubmit'), label = btn.innerHTML;
    btn.disabled = true; btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Sending request';
    try {
      const res = await PadelaAPI.submitReservation(data());
      location.href = `booking-success.html?ref=${encodeURIComponent(res.reference)}`;
    } catch (err) {
      if (err.fields) { showErrors(err.fields); PadelaToast.error('Please fix the highlighted fields.'); }
      else PadelaToast.error('We could not send your request. Please try again.');
      btn.disabled = false; btn.innerHTML = label;
    }
  });
})();
