/* ==========================================================================
   trash.js — recovery centre. Records are soft-deleted (deletedAt), so they
   can be restored with their history intact. Permanent deletion needs an
   extra confirmation and is refused when history depends on the record.
   ========================================================================== */
(function () {
  const { esc, date } = window.PadelaFmt, $ = (id) => document.getElementById(id), U = AdminUI;
  const KINDS = [['reservations', 'Reservations'], ['rooms', 'Rooms'], ['types', 'Room types'], ['categories', 'Categories'], ['messages', 'Messages']];
  let kind = 'reservations', rows = [];

  function tabs() {
    const c = AdminStore.trashCounts();
    $('trashTabs').innerHTML = KINDS.map(([k, l]) => `<button type="button" class="${k === kind ? 'active' : ''}" data-k="${k}">${l}<span class="count">${c[k]}</span></button>`).join('');
  }
  async function load() {
    tabs(); U.skeletonRows($('trashBody'), 4, 4); $('emptyBtn').disabled = true;
    try {
      rows = await AdminStore.listTrash(kind);
      $('trashBody').innerHTML = rows.length ? rows.map((r) => `<tr><td class="ref">${esc(r.title)}<span class="sub">${esc(r.sub)}</span></td><td class="nowrap">${date(r.deletedAt)}</td>
        <td>${r.blocked ? `<span class="small text-muted"><i class="fa-solid fa-lock me-1"></i>${esc(r.blocked)}</span>` : '<span class="small text-muted">Can be deleted</span>'}</td>
        <td><div class="row-actions"><button class="ra ok" data-act="restore" data-id="${r.id}" title="Restore" aria-label="Restore ${esc(r.title)}"><i class="fa-solid fa-rotate-left"></i></button>
        <button class="ra bad" data-act="purge" data-id="${r.id}" data-n="${esc(r.title)}" title="Delete permanently" aria-label="Delete ${esc(r.title)} permanently" ${r.blocked ? 'disabled style="opacity:.4"' : ''}><i class="fa-solid fa-fire"></i></button></div></td></tr>`).join('')
        : U.empty(4, 'fa-trash-can', 'Nothing in the trash here.');
      $('emptyBtn').disabled = !rows.length;
    } catch { $('trashBody').innerHTML = U.empty(4, 'fa-circle-exclamation', 'Trash could not be loaded.'); PadelaToast.error('Trash could not be loaded.'); }
  }
  $('trashTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) { kind = b.dataset.k; load(); } });

  $('trashBody').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const id = isNaN(+b.dataset.id) ? b.dataset.id : +b.dataset.id;
    try {
      if (b.dataset.act === 'restore') { await AdminStore.restore(kind, id); PadelaToast.success('Restored.'); load(); return; }
      const r = await PadelaConfirm.ask({ title: `Delete "${b.dataset.n}" permanently?`, message: 'This cannot be undone. The record is erased for good.', confirmText: 'Delete permanently' });
      if (r.confirmed) { await AdminStore.purge(kind, id); PadelaToast.success('Deleted permanently.'); load(); }
    } catch (err) { PadelaToast.error(err.message); }
  });

  // Empty trash only affects the tab you are looking at, and asks first
  $('emptyBtn').addEventListener('click', async () => {
    const label = KINDS.find((k) => k[0] === kind)[1].toLowerCase();
    const r = await PadelaConfirm.ask({ title: `Empty the ${label} trash?`, message: 'Everything here is erased for good. Records that history depends on are kept.', confirmText: 'Empty trash' });
    if (!r.confirmed) return;
    try { const o = await AdminStore.emptyTrash(kind); PadelaToast[o.deleted ? 'success' : 'info'](`${o.deleted} deleted${o.kept ? `, ${o.kept} kept to preserve history` : ''}.`); load(); } catch (err) { PadelaToast.error(err.message); }
  });
  load();
})();
