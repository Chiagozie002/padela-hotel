/* ==========================================================================
   customers.js — guest records built from reservations (no separate sign-up).
   Search, country filter, sorting, pagination and a history modal.
   ========================================================================== */
(function () {
  const { price, esc, date, STATUS } = window.PadelaFmt, $ = (id) => document.getElementById(id), U = AdminUI;
  let page = 1;
  $('fcountry').innerHTML = '<option value="all">All countries</option>' + AdminStore.customerCountries().map((c) => `<option>${esc(c)}</option>`).join('');
  const filters = () => ({ q: $('fq').value.trim(), country: $('fcountry').value, sort: $('fsort').value });

  async function load(p = page) {
    U.skeletonRows($('custBody'), 6, 6);
    try {
      const d = await AdminStore.listCustomers(filters(), p); page = d.page;
      $('custBody').innerHTML = d.rows.length ? d.rows.map((c) => `<tr>
        <td class="ref">${esc(c.name)}<span class="sub">${esc(c.email)}</span></td><td class="nowrap">${esc(c.phone)}</td><td>${esc(c.country)}</td><td>${c.count}</td>
        <td>${esc(c.last.roomName)}<span class="sub">${date(c.last.createdAt)} · ${STATUS[c.last.status].label}</span></td>
        <td><div class="row-actions"><button class="ra" data-email="${esc(c.email)}" data-name="${esc(c.name)}" title="View history" aria-label="View history for ${esc(c.name)}"><i class="fa-solid fa-clock-rotate-left"></i></button></div></td></tr>`).join('')
        : U.empty(6, 'fa-user-slash', 'No customers match these filters.');
      U.pager($('pager'), d, load);
    } catch { $('custBody').innerHTML = U.empty(6, 'fa-circle-exclamation', 'Customers could not be loaded.'); PadelaToast.error('Customers could not be loaded.'); }
  }
  let t; $('fq').addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => load(1), 300); });
  ['fcountry', 'fsort'].forEach((id) => $(id).addEventListener('change', () => load(1)));
  $('fclear').addEventListener('click', () => { $('fq').value = ''; $('fcountry').value = 'all'; $('fsort').value = 'recent'; load(1); });

  const m = U.modal('<div class="modal-header"><div><small class="text-muted">Guest history</small><h2 class="h5 mb-0" id="chName"></h2></div><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div><div class="modal-body" id="chBody"></div>');
  $('custBody').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-email]'); if (!b) return;
    m.el.querySelector('#chName').textContent = b.dataset.name; m.el.querySelector('#chBody').innerHTML = '<div class="skeleton sk-row"></div><div class="skeleton sk-row"></div>'; m.modal.show();
    try {
      const rows = await AdminStore.customerHistory(b.dataset.email);
      m.el.querySelector('#chBody').innerHTML = `<div class="table-wrap"><table class="admin-table"><thead><tr><th>Reference</th><th>Room</th><th>Stay</th><th>Total</th><th>Status</th></tr></thead><tbody>${rows.map((r) => `<tr><td class="ref">${esc(r.reference)}</td><td>${esc(r.roomName)}</td><td class="nowrap">${date(r.checkIn)} to ${date(r.checkOut)}</td><td>${price(r.total)}</td><td><span class="status-badge ${r.status}">${STATUS[r.status].label}</span></td></tr>`).join('')}</tbody></table></div>`;
    } catch (err) { m.modal.hide(); PadelaToast.error(err.message); }
  });
  load(1);
})();
