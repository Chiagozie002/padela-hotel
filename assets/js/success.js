/* ==========================================================================
   success.js — booking success page.
   Sequence: ring draws -> tick draws -> check pops -> confetti bursts.
   The page says "received / pending", never "confirmed", because a new
   reservation has to be approved by the hotel first.
   ========================================================================== */
(async function () {
  const { price, esc, date } = window.PadelaFmt;
  const root = document.getElementById('successRoot');
  const ref = new URLSearchParams(location.search).get('ref');

  const booking = ref ? await PadelaAPI.getBooking(ref) : null;

  /* ---- No booking found: friendly fallback, no celebration -------------------- */
  if (!booking) {
    root.innerHTML = `<div class="success-card"><i class="fa-solid fa-circle-question fs-1 text-muted mb-3"></i>
      <h1 class="h3">We could not find that reservation</h1>
      <p class="text-muted">The link may be incomplete. If you just booked, check your email for your reference and look it up.</p>
      <a class="btn-pd" href="check-reservation.html">Check a reservation</a></div>`;
    return;
  }

  /* ---- Content -------------------------------------------------------------------- */
  root.innerHTML = `
    <div class="success-card">
      <div class="check-wrap">
        <svg class="check-anim" viewBox="0 0 120 120" role="img" aria-label="Reservation received">
          <circle class="ring-bg" cx="60" cy="60" r="52"/>
          <circle class="pulse" cx="60" cy="60" r="52"/>
          <circle class="ring" cx="60" cy="60" r="52"/>
          <path class="tick" d="M37 62l16 16 31-37"/>
        </svg>
      </div>
      <h1 class="h2">Reservation request received</h1>
      <p class="text-muted mb-0">Thank you, ${esc(booking.name.split(' ')[0])}. Keep your booking reference below.</p>
      <div class="ref-box"><code id="refCode">${esc(booking.reference)}</code>
        <button type="button" id="copyRef" aria-label="Copy booking reference"><i class="fa-regular fa-copy"></i></button></div>
      <div><span class="status-badge pending"><i class="fa-solid fa-hourglass-half"></i> Pending approval</span></div>

      <div class="pending-note"><i class="fa-solid fa-circle-info"></i>
        <span><b>This booking is not confirmed yet.</b> We are checking availability for your dates. We will email <b>${esc(booking.email)}</b> as soon as it is approved or declined. Payment is made at the hotel.</span></div>

      <div class="success-summary">
        <div class="sum-row"><span>Room</span><strong>${esc(booking.roomName)}</strong></div>
        <div class="sum-row"><span>Check-in</span><strong>${date(booking.checkIn)}</strong></div>
        <div class="sum-row"><span>Check-out</span><strong>${date(booking.checkOut)}</strong></div>
        <div class="sum-row"><span>Guests</span><strong>${booking.adults} adult${booking.adults > 1 ? 's' : ''}${booking.children ? `, ${booking.children} child${booking.children > 1 ? 'ren' : ''}` : ''}</strong></div>
        ${booking.total ? `<div class="sum-row"><span>Estimated total (${booking.nights} night${booking.nights > 1 ? 's' : ''})</span><strong>${price(booking.total)}</strong></div>` : ''}
      </div>

      <div class="d-flex flex-wrap gap-2 justify-content-center mt-4">
        <a class="btn-pd" href="check-reservation.html?ref=${encodeURIComponent(booking.reference)}"><i class="fa-solid fa-magnifying-glass"></i> Check status</a>
        <a class="btn-pd-outline" href="index.html">Back to home</a>
        <button class="btn-pd-outline" type="button" id="again"><i class="fa-solid fa-wand-magic-sparkles"></i> Celebrate again</button>
      </div>
    </div>`;

  /* ---- Copy reference ---------------------------------------------------------------- */
  document.getElementById('copyRef').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(booking.reference); PadelaToast.success('Booking reference copied.'); }
    catch { PadelaToast.info('Select the reference and copy it manually.'); }
  });

  /* ---- Effects: particles from the start, confetti once the tick has drawn ----------- */
  PadelaFX.particles(document.getElementById('stage'));
  setTimeout(PadelaFX.confetti, 1250);
  document.getElementById('again').addEventListener('click', PadelaFX.confetti);
})();
