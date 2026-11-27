/* ==========================================================================
   reservations.js — reservation management.
   List with search, filters and pagination; view details; approve (assign a
   physical room), reject, cancel, check-in, check-out, trash and restore.
   Every sensitive action asks for confirmation first (PadelaConfirm).
   ========================================================================== */
(function () {
  const { price, esc, date, STATUS } = window.PadelaFmt, $ = (id) => document.getElementById(id);
  const state = { page: 1 };

  /* ---- 1. Category filter options come from the data ------------------------------------- */
  $('fcat').innerHTML = '<option value="all">All categories</option>' + AdminStore.categoriesSync().map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('');

  const filters = () => ({ q: $('fq').value.trim(), status: $('fstatus').value, categoryId: $('fcat').value, from: $('ffrom').value, to: $('fto').value });

  /* ---- 2. Table ------------------------------------------------------------------------------ */
  const badge = (s) => `<span class="status-badge ${s}"><i class="fa-solid ${STATUS[s].icon}"></i>${STATUS[s].label}</span>`;
  const btn = (act, id, icon, label, cls = '') => `<button class="ra ${cls}" type="button" data-act="${act}" data-id="${id}" title="${label}" aria-label="${label}"><i class="fa-solid ${icon}"></i></button>`;
  function actionsFor(r) {
    if (r.deletedAt) return btn('view', r.id, 'fa-eye', 'View details') + btn('restore', r.id, 'fa-rotate-left', 'Restore from trash', 'ok');
    let a = btn('view', r.id, 'fa-eye', 'View details');
    if (r.status === 'pending') a += btn('approve', r.id, 'fa-check', 'Approve and assign room', 'ok') + btn('reject', r.id, 'fa-xmark', 'Reject', 'bad');
    if (r.status === 'approved') a += btn('checkin', r.id, 'fa-key', 'Check in', 'ok') + btn('cancel', r.id, 'fa-ban', 'Cancel reservation', 'bad');
    if (r.status === 'checked_in') a += btn('checkout', r.id, 'fa-door-open', 'Check out', 'ok');
    return a + btn('trash', r.id, 'fa-trash-can', 'Move to trash', 'bad');
  }
  function skeleton() { $('resBody').innerHTML = Array.from({ length: 6 }, () => `<tr><td colspan="8"><div class="skeleton sk-row" style="margin:0"></div></td></tr>`).join(''); $('pager').innerHTML = ''; }

  async function load(page = state.page) {
    skeleton();
    try {
      const d = await AdminStore.list(filters(), page); state.page = d.page;
      $('resBody').innerHTML = d.rows.length ? d.rows.map((r) => `
        <tr>
          <td class="ref">${esc(r.reference)}</td>
          <td>${esc(r.name)}<span class="sub">${esc(r.email)}</span></td>
          <td>${esc(r.roomName)}<span class="sub">${r.roomNumber ? 'Room ' + esc(r.roomNumber) : 'No room assigned'}</span></td>
          <td class="nowrap">${date(r.checkIn)}<span class="sub">to ${date(r.checkOut)} (${r.nights}n)</span></td>
          <td class="nowrap">${price(r.total)}</td>
          <td>${badge(r.status)}</td>
          <td class="nowrap">${date(r.createdAt)}</td>
          <td><div class="row-actions">${actionsFor(r)}</div></td></tr>`).join('')
        : `<tr><td colspan="8"><div class="empty-state"><i class="fa-regular fa-folder-open"></i>No reservations match these filters.</div></td></tr>`;
      pager(d);
    } catch { $('resBody').innerHTML = '<tr><td colspan="8"><div class="empty-state">Reservations could not be loaded.</div></td></tr>'; PadelaToast.error('Reservations could not be loaded.'); }
  }
  function pager(d) {
    if (!d.total) { $('pager').innerHTML = ''; return; }
    const from = (d.page - 1) * d.per + 1, to = Math.min(d.total, d.page * d.per);
    let nums = ''; for (let p = 1; p <= d.pages; p++) if (p === 1 || p === d.pages || Math.abs(p - d.page) <= 1) nums += `<button class="${p === d.page ? 'on' : ''}" data-p="${p}">${p}</button>`; else if (Math.abs(p - d.page) === 2) nums += '<span class="px-1">...</span>';
    $('pager').innerHTML = `<span>Showing ${from}-${to} of ${d.total}</span><div class="pages"><button data-p="${d.page - 1}" ${d.page === 1 ? 'disabled' : ''} aria-label="Previous page"><i class="fa-solid fa-chevron-left"></i></button>${nums}<button data-p="${d.page + 1}" ${d.page === d.pages ? 'disabled' : ''} aria-label="Next page"><i class="fa-solid fa-chevron-right"></i></button></div>`;
  }
  $('pager').addEventListener('click', (e) => { const b = e.target.closest('button[data-p]'); if (b && !b.disabled) load(+b.dataset.p); });

  /* ---- 3. Filters: search is debounced, everything else applies at once -------------------------- */
  let t; $('fq').addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => load(1), 300); });
  ['fstatus', 'fcat', 'ffrom', 'fto'].forEach((id) => $(id).addEventListener('change', () => load(1)));
  $('fclear').addEventListener('click', () => { $('fq').value = ''; $('fstatus').value = 'all'; $('fcat').value = 'all'; $('ffrom').value = ''; $('fto').value = ''; load(1); });

  /* ---- 4. Details modal ------------------------------------------------------------------------------ */
  let detailEl, detail;
  async function view(id) {
    if (!detailEl) {
      detailEl = document.createElement('div'); detailEl.className = 'modal fade detail-modal'; detailEl.tabIndex = -1;
      detailEl.innerHTML = '<div class="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg"><div class="modal-content"></div></div>'; document.body.appendChild(detailEl); detail = new bootstrap.Modal(detailEl);
    }
    const box = detailEl.querySelector('.modal-content');
    box.innerHTML = '<div class="modal-body"><div class="skeleton sk-row"></div><div class="skeleton sk-row"></div><div class="skeleton sk-row"></div></div>'; detail.show();
    try {
      const r = await AdminStore.get(id);
      box.innerHTML = `
        <div class="modal-header"><div><small class="text-muted">Reservation</small><h2 class="h5 mb-0">${esc(r.reference)}</h2></div>
          <div class="d-flex align-items-center gap-3">${r.deletedAt ? '<span class="status-badge cancelled">In trash</span>' : badge(r.status)}<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div></div>
        <div class="modal-body">
          <div class="detail-grid mt-0">
            <div><small>Guest</small><strong>${esc(r.name)}</strong></div><div><small>Email</small><strong class="text-break">${esc(r.email)}</strong></div>
            <div><small>Phone</small><strong>${esc(r.phone)}</strong></div><div><small>Country</small><strong>${esc(r.country)}</strong></div>
            <div><small>Room type</small><strong>${esc(r.roomName)} (${esc(r.category)})</strong></div><div><small>Assigned room</small><strong>${r.roomNumber ? 'Room ' + esc(r.roomNumber) : 'Not assigned'}</strong></div>
            <div><small>Check-in</small><strong>${date(r.checkIn)}</strong></div><div><small>Check-out</small><strong>${date(r.checkOut)}</strong></div>
            <div><small>Guests</small><strong>${r.adults} adult${r.adults > 1 ? 's' : ''}${r.children ? `, ${r.children} child` : ''}</strong></div><div><small>Total (${r.nights} night${r.nights > 1 ? 's' : ''})</small><strong>${price(r.total)}</strong></div>
          </div>
          ${r.requests ? `<div class="status-note"><b>Special requests:</b> ${esc(r.requests)}</div>` : ''}
          <h3 class="h6 mt-4 mb-3">History</h3>
          <ul class="timeline">${r.history.slice().reverse().map((h) => `<li>${esc(h.text)}<small>${date(h.at)}</small></li>`).join('')}</ul>
        </div>
        <div class="modal-footer"><button class="btn-pd-outline btn-sm-pd" data-bs-dismiss="modal">Close</button></div>`;
    } catch (e) { detail.hide(); PadelaToast.error(e.message); }
  }

  /* ---- 5. Approve: choose a free physical room for the booked dates ---------------------------------------- */
  let apEl, ap, apId;
  async function approve(id) {
    if (!apEl) {
      apEl = document.createElement('div'); apEl.className = 'modal fade detail-modal'; apEl.tabIndex = -1;
      apEl.innerHTML = `<div class="modal-dialog modal-dialog-centered"><div class="modal-content">
        <div class="modal-header"><h2 class="h5 mb-0">Approve reservation</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>
        <div class="modal-body" id="apBody"></div>
        <div class="modal-footer"><button class="btn-pd-outline btn-sm-pd" data-bs-dismiss="modal">Cancel</button><button class="btn-pd btn-sm-pd" id="apOk" disabled><i class="fa-solid fa-check"></i> Approve</button></div></div></div>`;
      document.body.appendChild(apEl); ap = new bootstrap.Modal(apEl);
      $('apOk').addEventListener('click', async () => {
        const num = $('apRoom') && $('apRoom').value; if (!num) return;
        const b = $('apOk'), l = b.innerHTML; b.disabled = true; b.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Approving';
        try { await AdminStore.approve(apId, num); ap.hide(); PadelaToast.success(`Approved. Room ${num} is reserved. The guest will be emailed.`); load(); }
        catch (e) { PadelaToast.error(e.message); b.disabled = false; b.innerHTML = l; if (/no longer free/.test(e.message)) approve(apId); }
      });
    }
    apId = id; $('apOk').disabled = true; $('apBody').innerHTML = '<div class="skeleton sk-row"></div><div class="skeleton sk-row"></div>'; ap.show();
    try {
      const [r, rooms] = await Promise.all([AdminStore.get(id), AdminStore.availableRooms(id)]);
      $('apBody').innerHTML = `<p class="mb-1"><b>${esc(r.name)}</b> · ${esc(r.roomName)}</p><p class="text-muted small">${date(r.checkIn)} to ${date(r.checkOut)} (${r.nights} night${r.nights > 1 ? 's' : ''}) · ${esc(r.reference)}</p>` +
        (rooms.length ? `<label class="form-label fw-semibold" for="apRoom">Assign a room</label><select class="form-select" id="apRoom">${rooms.map((n) => `<option>${esc(n)}</option>`).join('')}</select>
           <p class="small text-muted mt-2 mb-0">Only rooms free for these dates are listed.</p>`
          : '<div class="status-note mt-0"><i class="fa-solid fa-triangle-exclamation me-2 text-warning"></i>No room of this type is free for these dates, so this reservation cannot be approved.</div>');
      $('apOk').disabled = !rooms.length;
    } catch (e) { ap.hide(); PadelaToast.error(e.message); }
  }

  /* ---- 6. Row actions ---------------------------------------------------------------------------------------- */
  async function run(fn, msg) { try { await fn(); PadelaToast.success(msg); await load(); } catch (e) { PadelaToast.error(e.message); load(); } }
  $('resBody').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const id = +b.dataset.id, act = b.dataset.act;
    if (act === 'view') return view(id);
    if (act === 'approve') return approve(id);
    const C = (o) => PadelaConfirm.ask(o);
    if (act === 'reject') { const r = await C({ title: 'Reject this reservation?', message: 'The guest will be told their request was declined.', confirmText: 'Reject', reason: { label: 'Reason (shared with the guest)', placeholder: 'e.g. No availability for those dates', required: false } }); if (r.confirmed) run(() => AdminStore.reject(id, r.reason), 'Reservation rejected. The guest will be emailed.'); }
    if (act === 'cancel') { const r = await C({ title: 'Cancel this approved reservation?', message: 'The assigned room is released and the guest is notified.', confirmText: 'Cancel reservation', reason: { label: 'Reason', placeholder: 'Why is it being cancelled?', required: true } }); if (r.confirmed) run(() => AdminStore.cancel(id, r.reason), 'Reservation cancelled and the room released.'); }
    if (act === 'checkin') { const r = await C({ title: 'Check this guest in?', message: 'The room will be marked as occupied.', confirmText: 'Check in', tone: 'primary' }); if (r.confirmed) run(() => AdminStore.checkIn(id), 'Guest checked in.'); }
    if (act === 'checkout') { const r = await C({ title: 'Check this guest out?', message: 'The room becomes available for new bookings.', confirmText: 'Check out', tone: 'primary' }); if (r.confirmed) run(() => AdminStore.checkOut(id), 'Guest checked out. The room is available again.'); }
    if (act === 'trash') { const r = await C({ title: 'Move to trash?', message: 'The reservation is hidden from the list but its history is kept. You can restore it any time.', confirmText: 'Move to trash' }); if (r.confirmed) run(() => AdminStore.trash(id), 'Moved to trash.'); }
    if (act === 'restore') run(() => AdminStore.restore(id), 'Reservation restored.');
  });

  load(1);
})();
