/* ==========================================================================
   add-room.js — the separate Add Room page: room type, number, pricing and
   occupancy overrides, amenities, notes, a main photo and extra photos with
   previews. Validated here and again by the server later.
   ========================================================================== */
(function () {
  const { price, esc } = window.PadelaFmt, $ = (id) => document.getElementById(id), U = AdminUI;
  const form = $('addForm'), f = form.elements, types = AdminStore.typesSync();

  f.typeId.innerHTML = '<option value="">Choose a room type</option>' + types.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('');
  const amen = U.amenities($('amenBox'));
  const main = PadelaImages.picker($('mainImg'), { max: 1, label: 'Main photo' });
  const extra = PadelaImages.picker($('extraImgs'), { max: 8, label: 'Add photos' });

  // If a room type is chosen, show what the room inherits
  f.typeId.addEventListener('change', () => {
    const t = types.find((x) => x.id === f.typeId.value);
    $('inheritHint').textContent = t ? `Inherits ${price(t.price)} per night and up to ${t.maxGuests} guests from ${t.name}. Fill the boxes below only to override.` : 'Choose a room type to see the price and guest limit it uses.';
    if (t && !amen.get().length) amen.set(t.amenities);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault(); const btn = $('addBtn'); U.busy(btn, true, 'Adding room');
    try {
      await AdminStore.addRoom({ number: f.number.value, typeId: f.typeId.value, status: f.status.value, active: f.active.checked, priceOverride: f.priceOverride.value, maxOverride: f.maxOverride.value,
        note: f.note.value, amenities: amen.get(), images: main.get().concat(extra.get()) });
      sessionStorage.setItem('pd-flash', JSON.stringify({ type: 'success', msg: `Room ${f.number.value.trim()} was added.` })); location.href = 'rooms.html';
    } catch (err) { U.showErrors(form, err.fields || {}); PadelaToast.error(err.message); U.busy(btn, false); }
  });
  form.addEventListener('input', (e) => e.target.classList.remove('is-invalid'));
})();
