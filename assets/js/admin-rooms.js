/* ==========================================================================
   rooms.js — Room Management: the physical rooms (101, 102 ...).
   Adding happens on its own page (add-room.html); editing is a modal that
   loads the room, saves without reloading the page and updates the table.
   ========================================================================== */
(function () {
  const { price, esc } = window.PadelaFmt, $ = (id) => document.getElementById(id), U = AdminUI;
  const STATE = { available: 'Available', occupied: 'Occupied', maintenance: 'Maintenance', inactive: 'Inactive' };

  /* ---- Filters: room types come from the data ------------------------------------------ */
  $('ftype').innerHTML = '<option value="all">All room types</option>' + AdminStore.typesSync().map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('');
  const filters = () => ({ q: $('fq').value.trim(), typeId: $('ftype').value, state: $('fstate').value });

  /* ---- Table -------------------------------------------------------------------------------- */
  async function load() {
    U.skeletonRows($('roomBody'), 8);
    try {
      const rows = await AdminStore.listRooms(filters());
      $('roomBody').innerHTML = rows.length ? rows.map((r) => `<tr>
        <td><img class="thumb" src="${esc(r.mainImage)}" alt="" onerror="this.style.visibility='hidden'"></td>
        <td class="ref">Room ${esc(r.number)}</td>
        <td>${esc(r.typeName)}<span class="sub">${esc(r.categoryName)}</span></td>
        <td class="nowrap">${price(r.effectivePrice)}${r.priceOverride ? '<span class="sub">custom price</span>' : '<span class="sub">type price</span>'}</td>
        <td>${r.effectiveMax}</td>
        <td><span class="status-badge ${r.state}">${STATE[r.state]}</span></td>
        <td><div class="row-actions"><button class="ra" data-act="edit" data-id="${r.id}" title="Edit room" aria-label="Edit room ${esc(r.number)}"><i class="fa-solid fa-pen"></i></button>
          <button class="ra bad" data-act="trash" data-id="${r.id}" data-n="${esc(r.number)}" title="Move to trash" aria-label="Move room ${esc(r.number)} to trash"><i class="fa-solid fa-trash-can"></i></button></div></td></tr>`).join('')
        : U.empty(7, 'fa-folder-open', 'No rooms match these filters.');
      $('roomCount').textContent = `${rows.length} room${rows.length === 1 ? '' : 's'}`;
    } catch { $('roomBody').innerHTML = U.empty(7, 'fa-circle-exclamation', 'Rooms could not be loaded.'); PadelaToast.error('Rooms could not be loaded.'); }
  }
  let t; $('fq').addEventListener('input', () => { clearTimeout(t); t = setTimeout(load, 300); });
  ['ftype', 'fstate'].forEach((id) => $(id).addEventListener('change', load));
  $('fclear').addEventListener('click', () => { $('fq').value = ''; $('ftype').value = 'all'; $('fstate').value = 'all'; load(); });

  /* ---- Edit modal -------------------------------------------------------------------------------- */
  const m = U.modal(`
    <div class="modal-header"><h2 class="h5 mb-0" id="emTitle">Edit room</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>
    <form id="editForm" novalidate><div class="modal-body"><div id="emLoad" class="skeleton sk-row"></div><div id="emFields" hidden>
      <div class="row g-3">
        <div class="col-sm-6" data-field><label class="form-label" for="emNumber">Room number</label><input class="form-control" id="emNumber" name="number" maxlength="10"><div class="invalid-feedback"></div></div>
        <div class="col-sm-6" data-field><label class="form-label" for="emType">Room type</label><select class="form-select" id="emType" name="typeId"></select><div class="invalid-feedback"></div></div>
        <div class="col-sm-6" data-field><label class="form-label" for="emStatus">Room status</label><select class="form-select" id="emStatus" name="status"><option value="available">Available</option><option value="maintenance">Maintenance</option></select><div class="invalid-feedback"></div></div>
        <div class="col-sm-6 d-flex align-items-end"><div class="form-check form-switch mb-2"><input class="form-check-input" type="checkbox" role="switch" id="emActive" name="active"><label class="form-check-label" for="emActive">Active (can be booked)</label></div></div>
        <div class="col-sm-6" data-field><label class="form-label" for="emPrice">Custom price per night (optional)</label><input class="form-control" id="emPrice" name="priceOverride" type="number" min="1" placeholder="Uses the type price"><div class="invalid-feedback"></div></div>
        <div class="col-sm-6" data-field><label class="form-label" for="emMax">Custom guest limit (optional)</label><input class="form-control" id="emMax" name="maxOverride" type="number" min="1" max="12" placeholder="Uses the type limit"><div class="invalid-feedback"></div></div>
        <div class="col-12" data-field><label class="form-label" for="emNote">Room notes</label><textarea class="form-control" id="emNote" name="note" rows="2" maxlength="300"></textarea><div class="invalid-feedback"></div></div>
        <div class="col-12"><label class="form-label">Photos (the first is the main image)</label><div id="emImages"></div><small class="text-muted">JPG, PNG or WebP, up to 4 MB each. Without photos the room type image is used.</small></div>
      </div></div></div>
      <div class="modal-footer"><button type="button" class="btn-pd-outline btn-sm-pd" data-bs-dismiss="modal">Cancel</button><button class="btn-pd btn-sm-pd" type="submit" id="emSave" disabled><i class="fa-solid fa-floppy-disk"></i> Save changes</button></div></form>`, 'modal-lg');
  const form = m.el.querySelector('#editForm'); let editId = null, imgs;
  m.el.querySelector('#emType').innerHTML = AdminStore.typesSync().map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('');
  async function edit(id) {
    editId = id; m.el.querySelector('#emLoad').hidden = false; m.el.querySelector('#emFields').hidden = true; m.el.querySelector('#emSave').disabled = true; U.showErrors(form, {}); m.modal.show();
    try {
      const r = await AdminStore.getRoom(id), f = form.elements;
      m.el.querySelector('#emTitle').textContent = `Edit Room ${r.number}`;
      f.number.value = r.number; f.typeId.value = r.typeId; f.status.value = r.status; f.active.checked = r.active;
      f.priceOverride.value = r.priceOverride || ''; f.maxOverride.value = r.maxOverride || ''; f.note.value = r.note || '';
      const own = [r.image].concat(r.images || []).filter(Boolean);
      imgs = imgs ? (imgs.set(own), imgs) : PadelaImages.picker(m.el.querySelector('#emImages'), { max: 9, values: own });
      m.el.querySelector('#emLoad').hidden = true; m.el.querySelector('#emFields').hidden = false; m.el.querySelector('#emSave').disabled = false;
    } catch (e) { m.modal.hide(); PadelaToast.error(e.message); }
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = form.elements, btn = m.el.querySelector('#emSave'); U.busy(btn, true);
    try {
      await AdminStore.updateRoom(editId, { number: f.number.value, typeId: f.typeId.value, status: f.status.value, active: f.active.checked, priceOverride: f.priceOverride.value, maxOverride: f.maxOverride.value, note: f.note.value, images: imgs.get() });
      m.modal.hide(); PadelaToast.success('Room updated.'); await load();
    } catch (err) { if (err.fields) U.showErrors(form, err.fields); PadelaToast.error(err.message); }
    U.busy(btn, false);
  });
  form.addEventListener('input', (e) => e.target.classList.remove('is-invalid'));

  /* ---- Row actions ------------------------------------------------------------------------------------ */
  $('roomBody').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return; const id = +b.dataset.id;
    if (b.dataset.act === 'edit') return edit(id);
    const r = await PadelaConfirm.ask({ title: `Move Room ${b.dataset.n} to trash?`, message: 'It disappears from the active list and from new bookings. Past reservations keep their history, and you can restore it from Trash.', confirmText: 'Move to trash' });
    if (!r.confirmed) return;
    try { await AdminStore.trashRoom(id); PadelaToast.success(`Room ${b.dataset.n} moved to trash.`); load(); } catch (err) { PadelaToast.error(err.message); }
  });
  load();
})();
