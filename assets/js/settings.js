/* ==========================================================================
   settings.js — Website Settings, one tab per area: General, Location,
   Social links, Hero slides, Facilities, Gallery, Email.
   Each tab saves on its own and is validated (here now, in PHP later).
   SMTP passwords are NOT editable here: they stay in the server .env file.
   ========================================================================== */
(async function () {
  const { esc } = window.PadelaFmt, $ = (id) => document.getElementById(id), U = AdminUI;
  const ICONS = ['fa-wifi', 'fa-utensils', 'fa-bell-concierge', 'fa-snowflake', 'fa-square-parking', 'fa-shirt', 'fa-bolt', 'fa-people-roof', 'fa-person-swimming', 'fa-dumbbell', 'fa-martini-glass', 'fa-spa', 'fa-tv', 'fa-shield-halved', 'fa-car', 'fa-baby'];
  let S, heroPickers = [], galPicker;

  /* ---- Tabs ------------------------------------------------------------------------------ */
  document.querySelectorAll('.admin-tabs button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.admin-tabs button').forEach((x) => x.classList.toggle('active', x === b));
    document.querySelectorAll('.set-pane').forEach((p) => { p.hidden = p.id !== 'pane-' + b.dataset.tab; });
  }));

  // Saves a section: validates server-style, shows field errors, toasts the result
  async function save(form, patch, okMsg) {
    const btn = form.querySelector('[type=submit]'); U.busy(btn, true);
    try { S = await AdminStore.saveSettings(patch); PadelaToast.success(okMsg); }
    catch (err) { U.showErrors(form, err.fields || {}); PadelaToast.error(err.fields && err.fields.facilities ? err.fields.facilities : err.fields && err.fields.hero ? err.fields.hero : err.message); }
    U.busy(btn, false);
  }
  const simple = (formId, keys, msg) => {
    const form = $(formId); keys.forEach((k) => { if (form.elements[k]) form.elements[k].value = S[k] || ''; });
    form.addEventListener('input', (e) => e.target.classList.remove('is-invalid'));
    form.addEventListener('submit', (e) => { e.preventDefault(); const patch = {}; keys.forEach((k) => { patch[k] = form.elements[k].value.trim(); }); save(form, patch, msg); });
  };

  /* ---- Load, then fill every tab -------------------------------------------------------------- */
  document.querySelectorAll('.set-pane').forEach((p) => p.classList.add('opacity-50'));
  try { S = await AdminStore.getSettings(); } catch { PadelaToast.error('Settings could not be loaded.'); return; }
  document.querySelectorAll('.set-pane').forEach((p) => p.classList.remove('opacity-50'));

  simple('formGeneral', ['hotel_name', 'slogan', 'short_description', 'about_title', 'about_text', 'address', 'phone', 'email', 'hours'], 'General information saved.');
  simple('formLocation', ['map_embed', 'directions_url'], 'Location saved.');
  simple('formSocial', ['facebook', 'instagram', 'x_twitter', 'whatsapp'], 'Social links saved.');
  simple('formMail', ['mail_from_name', 'mail_from_email', 'admin_notify_email'], 'Email settings saved.');

  /* ---- Hero slides: heading, text and a background photo each ------------------------------------- */
  $('heroList').innerHTML = S.hero.map((h, i) => `<div class="panel mb-3" data-i="${i}"><div class="row g-3">
    <div class="col-md-7"><label class="form-label">Slide ${i + 1} heading</label><input class="form-control mb-2" data-k="title" value="${esc(h.title)}" maxlength="80"><label class="form-label">Supporting text</label><textarea class="form-control" data-k="text" rows="2" maxlength="200">${esc(h.text)}</textarea></div>
    <div class="col-md-5"><label class="form-label">Background photo</label><div class="hero-pick"></div></div></div></div>`).join('');
  heroPickers = [...document.querySelectorAll('#heroList .hero-pick')].map((el, i) => PadelaImages.picker(el, { max: 1, values: [S.hero[i].image], label: 'Change photo' }));
  $('formHero').addEventListener('submit', (e) => {
    e.preventDefault();
    const hero = [...document.querySelectorAll('#heroList [data-i]')].map((box, i) => ({ title: box.querySelector('[data-k=title]').value, text: box.querySelector('[data-k=text]').value, image: heroPickers[i].get()[0] || S.hero[i].image }));
    save($('formHero'), { hero }, 'Hero slides saved.');
  });

  /* ---- Facilities: add / edit / remove rows --------------------------------------------------------- */
  const facRow = (f = { icon: ICONS[0], title: '', text: '' }) => `<div class="fac-row"><select class="form-select" data-k="icon" aria-label="Icon">${ICONS.map((i) => `<option value="${i}" ${i === f.icon ? 'selected' : ''}>${i.replace('fa-', '').replace(/-/g, ' ')}</option>`).join('')}</select>
    <input class="form-control" data-k="title" placeholder="Title" value="${esc(f.title)}" maxlength="40" aria-label="Facility title"><input class="form-control" data-k="text" placeholder="Short description" value="${esc(f.text)}" maxlength="100" aria-label="Facility description">
    <button type="button" class="ra bad" data-rm aria-label="Remove facility"><i class="fa-solid fa-trash-can"></i></button></div>`;
  $('facList').innerHTML = S.facilities.map(facRow).join('');
  $('addFac').addEventListener('click', () => $('facList').insertAdjacentHTML('beforeend', facRow()));
  $('facList').addEventListener('click', (e) => { const b = e.target.closest('[data-rm]'); if (b) b.closest('.fac-row').remove(); });
  $('formFac').addEventListener('submit', (e) => {
    e.preventDefault();
    const facilities = [...document.querySelectorAll('#facList .fac-row')].map((r) => ({ icon: r.querySelector('[data-k=icon]').value, title: r.querySelector('[data-k=title]').value, text: r.querySelector('[data-k=text]').value }));
    save($('formFac'), { facilities }, 'Facilities saved. Only facilities listed here show on the website.');
  });

  /* ---- Gallery photos -------------------------------------------------------------------------------- */
  galPicker = PadelaImages.picker($('galPick'), { max: 24, values: S.gallery.map((g) => g.src), label: 'Add photos' });
  $('formGal').addEventListener('submit', (e) => {
    e.preventDefault(); const srcs = galPicker.get();
    save($('formGal'), { gallery: srcs.map((src, i) => ({ src, caption: (S.gallery.find((g) => g.src === src) || {}).caption || 'Hotel photo', wide: i === 0 || i === 5 })) }, 'Gallery saved.');
  });
})();
