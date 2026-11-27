/* ==========================================================================
   track.js — reservation tracking. Needs BOTH the booking reference and the
   email used to book. Customers can only look; there is no cancel button.
   The same "not found" message is used for a wrong reference and a wrong
   email, so nobody can discover which references exist.
   ========================================================================== */
(function () {
  const { esc, date, STATUS } = window.PadelaFmt;
  const form = document.getElementById('trackForm'), out = document.getElementById('trackResult');

  // Pre-fill the reference when arriving from the success page
  const pre = new URLSearchParams(location.search).get('ref');
  if (pre) { form.elements.ref.value = pre.toUpperCase(); form.elements.email.focus(); }

  function setError(name, msg) {
    const el = form.elements[name]; el.classList.toggle('is-invalid', !!msg);
    el.parentElement.querySelector('.invalid-feedback').textContent = msg || '';
  }
  form.addEventListener('input', (e) => setError(e.target.name, ''));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ref = form.elements.ref.value.trim(), email = form.elements.email.value.trim();
    // Frontend checks only; the PHP endpoint repeats them
    setError('ref', /^PD-[A-Z0-9]{6,14}$/i.test(ref) ? '' : 'Enter your booking reference, like PD-ABC123XYZ9.');
    setError('email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? '' : 'Enter a valid email address.');
    if (form.querySelector('.is-invalid')) return;

    const btn = document.getElementById('trackBtn'), label = btn.innerHTML;
    btn.disabled = true; btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Checking';
    // Skeleton that matches the result card
    out.innerHTML = `<div class="result-card" aria-hidden="true"><div class="skeleton sk-line lg"></div>
      <div class="row g-3 mt-2">${'<div class="col-6 col-md-4"><div class="skeleton sk-line sm"></div><div class="skeleton sk-line mt-2"></div></div>'.repeat(6)}</div></div>`;
    try {
      const b = await PadelaAPI.trackReservation(ref, email);
      const st = STATUS[b.status] || STATUS.pending;
      out.innerHTML = `
        <div class="result-card">
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div><small class="text-muted">Booking reference</small><div class="h4 m-0">${esc(b.reference)}</div></div>
            <span class="status-badge ${esc(b.status)}"><i class="fa-solid ${st.icon}"></i> ${st.label}</span>
          </div>
          <div class="detail-grid">
            <div><small>Guest</small><strong>${esc(b.name)}</strong></div>
            <div><small>Room</small><strong>${esc(b.roomName)}</strong></div>
            <div><small>Check-in</small><strong>${date(b.checkIn)}</strong></div>
            <div><small>Check-out</small><strong>${date(b.checkOut)}</strong></div>
            <div><small>Guests</small><strong>${b.adults} adult${b.adults > 1 ? 's' : ''}${b.children ? `, ${b.children} child${b.children > 1 ? 'ren' : ''}` : ''}</strong></div>
            <div><small>Submitted</small><strong>${date(b.createdAt)}</strong></div>
          </div>
          <div class="status-note"><i class="fa-solid ${st.icon} me-2"></i>${st.text}</div>
        </div>`;
    } catch (err) {
      out.innerHTML = '';
      if (err.tooMany) PadelaToast.error('Too many attempts. Please wait a few minutes and try again.', { title: 'Slow down' });
      else PadelaToast.error('We could not find a reservation with those details. Check the reference and email, then try again.');
    }
    btn.disabled = false; btn.innerHTML = label;
  });
})();
