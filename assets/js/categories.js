/* ==========================================================================
   categories.js — two lists on one page:
   1) Categories: the groups shown as filters on the public rooms section.
   2) Room types: the bookable rooms (name, price, guests, description).
   A new category appears in the public filters automatically.
   ========================================================================== */
(function () {
  const { price, esc } = window.PadelaFmt, $ = (id) => document.getElementById(id), U = AdminUI;
  let cats = [];

  /* ---- Tabs ------------------------------------------------------------------------------ */
  document.querySelectorAll('.admin-tabs button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.admin-tabs button').forEach((x) => x.classList.toggle('active', x === b));
    $('tabCats').hidden = b.dataset.tab !== 'cats'; $('tabTypes').hidden = b.dataset.tab !== 'types';
  }));

  /* ---- Categories ----------------------------------------------------------------------------- */
  async function loadCats() {
    U.skeletonRows($('catBody'), 3, 4);
    cats = await AdminStore.listCategories();
    $('catBody').innerHTML = cats.length ? cats.map((c) => `<tr><td class="ref">${esc(c.name)}</td><td>${c.types} room type${c.types === 1 ? '' : 's'}</td>
      <td><div class="row-actions"><button class="ra" data-act="editcat" data-id="${c.id}" aria-label="Edit ${esc(c.name)}" title="Edit"><i class="fa-solid fa-pen"></i></button>
      <button class="ra bad" data-act="trashcat" data-id="${c.id}" data-n="${esc(c.name)}" aria-label="Move ${esc(c.name)} to trash" title="Move to trash"><i class="fa-solid fa-trash-can"></i></button></div></td></tr>`).join('')
      : U.empty(3, 'fa-layer-group', 'No categories yet. Add your first one.');
    $('tCatsCount').textContent = cats.length;
    $('typeCat').innerHTML = cats.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
  }
  const cm = U.modal(`<div class="modal-header"><h2 class="h5 mb-0" id="cmTitle">Add category</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>
    <form id="catForm" novalidate><div class="modal-body" data-field><label class="form-label" for="catName">Category name</label><input class="form-control" id="catName" name="name" maxlength="30" placeholder="e.g. Executive"><div class="invalid-feedback"></div></div>
    <div class="modal-footer"><button type="button" class="btn-pd-outline btn-sm-pd" data-bs-dismiss="modal">Cancel</button><button class="btn-pd btn-sm-pd" type="submit" id="catSave">Save</button></div></form>`);
  const cf = cm.el.querySelector('#catForm'); let catId = null;
  const openCat = (c) => { catId = c ? c.id : null; cm.el.querySelector('#cmTitle').textContent = c ? 'Edit category' : 'Add category'; cf.elements.name.value = c ? c.name : ''; U.showErrors(cf, {}); cm.modal.show(); setTimeout(() => cf.elements.name.focus(), 300); };
  $('addCat').addEventListener('click', () => openCat(null));
  cf.addEventListener('submit', async (e) => {
    e.preventDefault(); const b = cm.el.querySelector('#catSave'); U.busy(b, true);
    try { await AdminStore.saveCategory(cf.elements.name.value, catId); cm.modal.hide(); PadelaToast.success(catId ? 'Category updated.' : 'Category added. It now shows in the public room filters.'); await loadCats(); loadTypes(); }
    catch (err) { U.showErrors(cf, err.fields || {}); if (!err.fields) PadelaToast.error(err.message); }
    U.busy(b, false);
  });
  $('catBody').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return; const id = +b.dataset.id;
    if (b.dataset.act === 'editcat') return openCat(cats.find((c) => c.id === id));
    const r = await PadelaConfirm.ask({ title: `Move "${b.dataset.n}" to trash?`, message: 'It disappears from the public filters. You can restore it from Trash.', confirmText: 'Move to trash' });
    if (r.confirmed) try { await AdminStore.trashCategory(id); PadelaToast.success('Category moved to trash.'); loadCats(); } catch (err) { PadelaToast.error(err.message); }
  });

  /* ---- Room types ------------------------------------------------------------------------------------- */
  let types = [];
  async function loadTypes() {
    U.skeletonRows($('typeBody'), 6, 5);
    types = await AdminStore.listTypes();
    $('typeBody').innerHTML = types.length ? types.map((t) => `<tr><td><img class="thumb" src="${esc(t.image)}" alt="" onerror="this.style.visibility='hidden'"></td>
      <td class="ref">${esc(t.name)}<span class="sub">${esc(t.categoryName)}</span></td><td class="nowrap">${price(t.price)}</td><td>${t.maxGuests}</td><td>${t.rooms}</td>
      <td><div class="row-actions"><button class="ra" data-act="edittype" data-id="${esc(t.id)}" aria-label="Edit ${esc(t.name)}" title="Edit"><i class="fa-solid fa-pen"></i></button>
      <button class="ra bad" data-act="trashtype" data-id="${esc(t.id)}" data-n="${esc(t.name)}" aria-label="Move ${esc(t.name)} to trash" title="Move to trash"><i class="fa-solid fa-trash-can"></i></button></div></td></tr>`).join('')
      : U.empty(6, 'fa-bed', 'No room types yet.');
    $('tTypesCount').textContent = types.length;
  }
  const tm = U.modal(`<div class="modal-header"><h2 class="h5 mb-0" id="tmTitle">Add room type</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>
    <form id="typeForm" novalidate><div class="modal-body"><div class="row g-3">
      <div class="col-sm-6" data-field><label class="form-label" for="typeName">Name</label><input class="form-control" id="typeName" name="name" maxlength="60"><div class="invalid-feedback"></div></div>
      <div class="col-sm-6" data-field><label class="form-label" for="typeCat">Category</label><select class="form-select" id="typeCat" name="categoryId"></select><div class="invalid-feedback"></div></div>
      <div class="col-sm-4" data-field><label class="form-label" for="typePrice">Price per night</label><input class="form-control" id="typePrice" name="price" type="number" min="1000"><div class="invalid-feedback"></div></div>
      <div class="col-sm-4" data-field><label class="form-label" for="typeMax">Max guests</label><input class="form-control" id="typeMax" name="maxGuests" type="number" min="1" max="12"><div class="invalid-feedback"></div></div>
      <div class="col-sm-4" data-field><label class="form-label" for="typeSize">Size</label><input class="form-control" id="typeSize" name="size" placeholder="e.g. 28 m2"><div class="invalid-feedback"></div></div>
      <div class="col-12" data-field><label class="form-label" for="typeBeds">Beds</label><input class="form-control" id="typeBeds" name="beds" placeholder="e.g. 1 queen bed"><div class="invalid-feedback"></div></div>
      <div class="col-12" data-field><label class="form-label" for="typeShort">Short description (shown on room cards)</label><input class="form-control" id="typeShort" name="short" maxlength="90"><div class="invalid-feedback"></div></div>
      <div class="col-12" data-field><label class="form-label" for="typeDesc">Full description</label><textarea class="form-control" id="typeDesc" name="description" rows="3"></textarea><div class="invalid-feedback"></div></div>
      <div class="col-12"><label class="form-label">Amenities</label><div id="typeAmen"></div></div>
      <div class="col-12"><label class="form-label">Photos (the first is the main image)</label><div id="typeImgs"></div></div>
    </div></div>
    <div class="modal-footer"><button type="button" class="btn-pd-outline btn-sm-pd" data-bs-dismiss="modal">Cancel</button><button class="btn-pd btn-sm-pd" type="submit" id="typeSave">Save room type</button></div></form>`, 'modal-lg');
  const tf = tm.el.querySelector('#typeForm'); let typeId = null, tAmen = U.amenities(tm.el.querySelector('#typeAmen')), tImgs = PadelaImages.picker(tm.el.querySelector('#typeImgs'), { max: 8 });
  function openType(t) {
    typeId = t ? t.id : null; tm.el.querySelector('#tmTitle').textContent = t ? `Edit ${t.name}` : 'Add room type'; U.showErrors(tf, {}); const f = tf.elements;
    f.name.value = t ? t.name : ''; f.categoryId.value = t ? t.categoryId : (cats[0] ? cats[0].id : ''); f.price.value = t ? t.price : ''; f.maxGuests.value = t ? t.maxGuests : '';
    f.size.value = t ? t.size : ''; f.beds.value = t ? t.beds : ''; f.short.value = t ? t.short : ''; f.description.value = t ? t.description : '';
    tAmen.set(t ? t.amenities : []); tImgs.set(t ? t.gallery.filter((g) => g.startsWith('data:')) : []); tm.modal.show();
  }
  $('addType').addEventListener('click', () => { if (!cats.length) { PadelaToast.error('Add a category first.'); return; } openType(null); });
  tf.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = tf.elements, b = tm.el.querySelector('#typeSave'); U.busy(b, true);
    try {
      await AdminStore.saveType({ name: f.name.value, categoryId: f.categoryId.value, price: f.price.value, maxGuests: f.maxGuests.value, size: f.size.value, beds: f.beds.value, short: f.short.value, description: f.description.value, amenities: tAmen.get(), images: tImgs.get() }, typeId);
      tm.modal.hide(); PadelaToast.success(typeId ? 'Room type updated.' : 'Room type added.'); await loadTypes(); loadCats();
    } catch (err) { U.showErrors(tf, err.fields || {}); PadelaToast.error(err.message); }
    U.busy(b, false);
  });
  tf.addEventListener('input', (e) => e.target.classList.remove('is-invalid'));
  $('typeBody').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return; const id = b.dataset.id;
    if (b.dataset.act === 'edittype') return openType(types.find((t) => t.id === id));
    const r = await PadelaConfirm.ask({ title: `Move "${b.dataset.n}" to trash?`, message: 'It is hidden from the public site. Existing reservations keep their history. You can restore it from Trash.', confirmText: 'Move to trash' });
    if (r.confirmed) try { await AdminStore.trashType(id); PadelaToast.success('Room type moved to trash.'); loadTypes(); loadCats(); } catch (err) { PadelaToast.error(err.message); }
  });

  loadCats().then(loadTypes);
})();
