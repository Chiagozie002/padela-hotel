/* ==========================================================================
   admin-data.js — demo data layer for rooms, room types, categories,
   customers, messages, trash, settings and profile. Extends AdminStore from
   admin-demo.js. Each method matches an endpoint from the master prompt
   (api/admin/rooms/*, categories/*, customers/*, messages/*, trash/*,
   settings/*). The PHP versions repeat every validation rule shown here.
   ========================================================================== */
(function () {
  const C = AdminStore._ctx, st = () => C.state(), { wait, fail, save } = C;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const now = () => new Date().toISOString().slice(0, 19);
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/, URL_RE = /^https?:\/\/\S+$/i;
  const holds = (num) => st().reservations.some((r) => !r.deletedAt && r.roomNumber === num && C.BLOCKING.includes(r.status));   // a guest is booked in / staying

  const A = {};

  /* ====================== PHYSICAL ROOMS ====================== */
  const typeOf = (id) => st().types.find((t) => t.id === id);
  const catName = (id) => (st().categories.find((c) => c.id === id) || {}).name || '-';
  function roomView(r) {
    const t = typeOf(r.typeId) || {}, occ = st().reservations.some((x) => !x.deletedAt && x.status === 'checked_in' && x.roomNumber === r.number);
    return { ...r, typeName: t.name, categoryId: t.categoryId, categoryName: catName(t.categoryId), effectivePrice: r.priceOverride || t.price, effectiveMax: r.maxOverride || t.maxGuests,
      mainImage: r.image || t.image, state: !r.active ? 'inactive' : occ ? 'occupied' : r.status };
  }
  function checkRoom(d, ignoreId) {
    const e = {}, num = String(d.number || '').trim();
    if (!/^[A-Za-z0-9-]{1,10}$/.test(num)) e.number = 'Use 1-10 letters, numbers or dashes.';
    else if (st().rooms.some((r) => r.id !== ignoreId && r.number.toLowerCase() === num.toLowerCase())) e.number = 'This room number already exists (it may be in the trash).';
    const t = typeOf(d.typeId); if (!t || t.deletedAt) e.typeId = 'Choose a room type.';
    if (d.priceOverride !== '' && d.priceOverride != null && !(+d.priceOverride > 0)) e.priceOverride = 'Enter a price above 0, or leave blank to use the type price.';
    if (d.maxOverride !== '' && d.maxOverride != null && !(Number.isInteger(+d.maxOverride) && +d.maxOverride >= 1 && +d.maxOverride <= 12)) e.maxOverride = 'Enter a whole number from 1 to 12, or leave blank.';
    if (!['available', 'maintenance'].includes(d.status || 'available')) e.status = 'Invalid status.';
    if ((d.note || '').length > 300) e.note = 'Keep notes under 300 characters.';
    return e;
  }
  const throwFields = (e) => { const x = new Error('Please fix the highlighted fields.'); x.fields = e; throw x; };
  Object.assign(A, {
    async listRooms(f = {}) {
      await wait(400); const q = (f.q || '').toLowerCase();
      return clone(st().rooms.filter((r) => !r.deletedAt).map(roomView).filter((r) => (!q || r.number.toLowerCase().includes(q)) && (!f.typeId || f.typeId === 'all' || r.typeId === f.typeId)
        && (!f.state || f.state === 'all' || r.state === f.state)).sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true })));
    },
    async getRoom(id) { await wait(200); const r = st().rooms.find((x) => x.id === +id); if (!r) fail('Room not found.'); return clone(roomView(r)); },
    async addRoom(d) {
      await wait(700); const e = checkRoom(d); if (Object.keys(e).length) throwFields(e);
      const id = Math.max(0, ...st().rooms.map((r) => r.id)) + 1;
      st().rooms.push({ id, number: d.number.trim(), typeId: d.typeId, status: d.status || 'available', active: d.active !== false, priceOverride: d.priceOverride ? +d.priceOverride : null, maxOverride: d.maxOverride ? +d.maxOverride : null, note: (d.note || '').trim(), image: (d.images || [])[0] || null, images: (d.images || []).slice(1), amenities: d.amenities || [], deletedAt: null });
      save(); return id;
    },
    async updateRoom(id, d) {
      await wait(600); const r = st().rooms.find((x) => x.id === +id); if (!r) fail('Room not found.');
      const e = checkRoom(d, r.id); if (Object.keys(e).length) throwFields(e);
      // A room with a booked/staying guest cannot move type, go to maintenance or be switched off
      if (holds(r.number) && (d.typeId !== r.typeId || d.status === 'maintenance' || d.active === false)) fail(`Room ${r.number} has an approved or checked-in guest. Cancel or check them out first.`);
      Object.assign(r, { number: d.number.trim(), typeId: d.typeId, status: d.status, active: d.active !== false, priceOverride: d.priceOverride ? +d.priceOverride : null, maxOverride: d.maxOverride ? +d.maxOverride : null, note: (d.note || '').trim(), image: (d.images || [])[0] || null, images: (d.images || []).slice(1) });
      // Keep reservation records pointing at the renamed room
      save(); return true;
    },
    async setRoomStatus(id, status) {
      await wait(350); const r = st().rooms.find((x) => x.id === +id); if (!r) fail('Room not found.');
      if (status === 'maintenance' && holds(r.number)) fail(`Room ${r.number} has an approved or checked-in guest.`);
      r.status = status; save(); return true;
    },
    async trashRoom(id) {
      await wait(400); const r = st().rooms.find((x) => x.id === +id); if (!r) fail('Room not found.');
      if (holds(r.number)) fail(`Room ${r.number} has an approved or checked-in guest, so it cannot be moved to trash.`);
      r.deletedAt = now(); save(); return true;
    },
  });
  A.typesSync = () => clone(st().types.filter((t) => !t.deletedAt));
  A.amenities = () => window.PADELA_DEMO.AMENITIES;

  /* ====================== ROOM TYPES & CATEGORIES ====================== */
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  function checkType(d, ignoreId) {
    const e = {};
    if (!d.name || d.name.trim().length < 3) e.name = 'Enter a name (at least 3 characters).';
    else if (st().types.some((t) => t.id !== ignoreId && t.name.toLowerCase() === d.name.trim().toLowerCase())) e.name = 'A room type with this name already exists.';
    const c = st().categories.find((x) => x.id === +d.categoryId); if (!c || c.deletedAt) e.categoryId = 'Choose a category.';
    if (!(+d.price >= 1000)) e.price = 'Enter a price per night of at least 1,000.';
    if (!(Number.isInteger(+d.maxGuests) && +d.maxGuests >= 1 && +d.maxGuests <= 12)) e.maxGuests = 'Enter a whole number from 1 to 12.';
    if (!d.short || d.short.trim().length < 10) e.short = 'Add a short description (at least 10 characters).';
    if (!d.description || d.description.trim().length < 20) e.description = 'Add a fuller description (at least 20 characters).';
    return e;
  }
  Object.assign(A, {
    async listTypes() {
      await wait(400);
      return clone(st().types.filter((t) => !t.deletedAt).map((t) => ({ ...t, categoryName: catName(t.categoryId), rooms: st().rooms.filter((r) => !r.deletedAt && r.typeId === t.id).length })));
    },
    async saveType(d, id = null) {
      await wait(650); const e = checkType(d, id); if (Object.keys(e).length) throwFields(e);
      const body = { name: d.name.trim(), categoryId: +d.categoryId, price: +d.price, maxGuests: +d.maxGuests, beds: (d.beds || '').trim() || '1 bed', size: (d.size || '').trim() || '-', short: d.short.trim(), description: d.description.trim(), amenities: d.amenities || [] };
      if (id) { const t = typeOf(id); if (!t) fail('Room type not found.'); Object.assign(t, body); if (d.images && d.images.length) { t.image = d.images[0]; t.gallery = d.images.slice(); } }
      else {
        let sid = slug(body.name), n = 2; while (st().types.some((t) => t.id === sid)) sid = slug(body.name) + '-' + n++;
        const imgs = d.images && d.images.length ? d.images : ['https://picsum.photos/seed/padela-new/900/650'];
        st().types.push({ id: sid, ...body, image: imgs[0], gallery: imgs, active: true, deletedAt: null });
      }
      save(); return true;
    },
    async trashType(id) {
      await wait(400); const t = typeOf(id); if (!t) fail('Room type not found.');
      if (st().rooms.some((r) => !r.deletedAt && r.typeId === id)) fail('This room type still has physical rooms. Move those to trash first.');
      t.deletedAt = now(); save(); return true;
    },
    async listCategories() {
      await wait(350);
      return clone(st().categories.filter((c) => !c.deletedAt).map((c) => ({ ...c, types: st().types.filter((t) => !t.deletedAt && t.categoryId === c.id).length })));
    },
    async saveCategory(name, id = null) {
      await wait(450); name = (name || '').trim();
      if (name.length < 2 || name.length > 30) throwFields({ name: 'Enter a name of 2 to 30 characters.' });
      if (st().categories.some((c) => c.id !== id && c.name.toLowerCase() === name.toLowerCase())) throwFields({ name: 'This category already exists (it may be in the trash).' });
      if (id) st().categories.find((c) => c.id === id).name = name; else st().categories.push({ id: Math.max(0, ...st().categories.map((c) => c.id)) + 1, name, deletedAt: null });
      save(); return true;
    },
    async trashCategory(id) {
      await wait(400); const c = st().categories.find((x) => x.id === id); if (!c) fail('Category not found.');
      if (st().types.some((t) => !t.deletedAt && t.categoryId === id)) fail('This category still has room types. Move or trash them first.');
      c.deletedAt = now(); save(); return true;
    },
  });

  /* ====================== CUSTOMERS (built from reservations) ====================== */
  function customers() {
    const map = new Map();
    st().reservations.filter((r) => !r.deletedAt).forEach((r) => {
      const k = r.email.toLowerCase(); let c = map.get(k);
      if (!c) { c = { email: r.email, name: r.name, phone: r.phone, country: r.country, count: 0, last: r }; map.set(k, c); }
      c.count++; if (r.createdAt > c.last.createdAt) { c.last = r; c.name = r.name; c.phone = r.phone; c.country = r.country; }
    });
    return [...map.values()];
  }
  Object.assign(A, {
    async listCustomers(f = {}, page = 1, per = 10) {
      await wait(450); const q = (f.q || '').toLowerCase();
      let rows = customers().filter((c) => (!q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.phone.includes(q)) && (!f.country || f.country === 'all' || c.country === f.country));
      rows.sort((a, b) => (f.sort === 'count' ? b.count - a.count : b.last.createdAt.localeCompare(a.last.createdAt)));
      const pages = Math.max(1, Math.ceil(rows.length / per)); page = Math.min(Math.max(1, page), pages);
      return clone({ rows: rows.slice((page - 1) * per, page * per).map((c) => ({ ...c, last: { status: c.last.status, createdAt: c.last.createdAt, roomName: c.last.roomName } })), total: rows.length, page, pages, per });
    },
    customerCountries() { return [...new Set(customers().map((c) => c.country))].sort(); },
    async customerHistory(email) { await wait(300); return clone(st().reservations.filter((r) => !r.deletedAt && r.email.toLowerCase() === email.toLowerCase()).sort((a, b) => b.createdAt.localeCompare(a.createdAt))); },
  });

  /* ====================== MESSAGES ====================== */
  Object.assign(A, {
    async listMessages(f = {}, page = 1, per = 10) {
      await wait(400); const q = (f.q || '').toLowerCase();
      const rows = st().messages.filter((m) => !m.deletedAt && (!q || m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q) || m.subject.toLowerCase().includes(q) || m.message.toLowerCase().includes(q))
        && (!f.read || f.read === 'all' || (f.read === 'unread' ? !m.read : m.read))).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const pages = Math.max(1, Math.ceil(rows.length / per)); page = Math.min(Math.max(1, page), pages);
      return clone({ rows: rows.slice((page - 1) * per, page * per), total: rows.length, page, pages, per });
    },
    async viewMessage(id) { await wait(250); const m = st().messages.find((x) => x.id === +id); if (!m) fail('Message not found.'); m.read = true; save(); return clone(m); },
    async markMessage(id, read) { await wait(250); const m = st().messages.find((x) => x.id === +id); if (!m) fail('Message not found.'); m.read = !!read; save(); return true; },
    async trashMessage(id) { await wait(300); const m = st().messages.find((x) => x.id === +id); if (!m) fail('Message not found.'); m.deletedAt = now(); save(); return true; },
  });

  /* ====================== TRASH ====================== */
  const KINDS = { reservations: 'reservations', rooms: 'rooms', types: 'types', categories: 'categories', messages: 'messages' };
  const title = {
    reservations: (r) => [r.reference, `${r.name} · ${r.roomName}`], rooms: (r) => [`Room ${r.number}`, typeOf(r.typeId) ? typeOf(r.typeId).name : ''],
    types: (t) => [t.name, catName(t.categoryId)], categories: (c) => [c.name, 'Category'], messages: (m) => [m.subject, `${m.name} · ${m.email}`],
  };
  // Why a record cannot be permanently deleted (history must be preserved), or null if it can
  function blocker(kind, o) {
    if (kind === 'rooms' && st().reservations.some((r) => r.roomNumber === o.number)) return 'Kept because reservation history refers to this room.';
    if (kind === 'types' && st().reservations.some((r) => r.roomId === o.id)) return 'Kept because reservations were made for this room type.';
    if (kind === 'types' && st().rooms.some((r) => r.typeId === o.id)) return 'Physical rooms still belong to this room type.';
    if (kind === 'categories' && st().types.some((t) => t.categoryId === o.id)) return 'Room types still belong to this category.';
    return null;
  }
  const bucket = (kind) => ({ reservations: st().reservations, rooms: st().rooms, types: st().types, categories: st().categories, messages: st().messages }[kind]);
  Object.assign(A, {
    trashCounts() { const o = {}; Object.keys(KINDS).forEach((k) => { o[k] = bucket(k).filter((x) => x.deletedAt).length; }); return o; },
    async listTrash(kind) {
      await wait(400);
      return clone(bucket(kind).filter((x) => x.deletedAt).sort((a, b) => b.deletedAt.localeCompare(a.deletedAt)).map((o) => { const [t, s] = title[kind](o); return { id: o.id, title: t, sub: s, deletedAt: o.deletedAt, blocked: blocker(kind, o) }; }));
    },
    async restore(kind, id) {
      await wait(400); const o = bucket(kind).find((x) => x.id === id); if (!o) fail('Record not found.');
      if (kind === 'rooms') { const t = typeOf(o.typeId); if (!t || t.deletedAt) fail('Restore its room type first.'); }
      if (kind === 'types') { const c = st().categories.find((x) => x.id === o.categoryId); if (!c || c.deletedAt) fail('Restore its category first.'); }
      o.deletedAt = null; if (kind === 'reservations') C.log(o, 'Restored from trash'); save(); return true;
    },
    async purge(kind, id) {
      await wait(450); const arr = bucket(kind), i = arr.findIndex((x) => x.id === id); if (i < 0) fail('Record not found.');
      const why = blocker(kind, arr[i]); if (why) fail(why); arr.splice(i, 1); save(); return true;
    },
    async emptyTrash(kind) {
      await wait(600); const arr = bucket(kind); let deleted = 0, kept = 0;
      arr.filter((x) => x.deletedAt).forEach((o) => { if (blocker(kind, o)) kept++; else { arr.splice(arr.indexOf(o), 1); deleted++; } });
      save(); return { deleted, kept };
    },
  });

  /* ====================== SETTINGS & PROFILE ====================== */
  Object.assign(A, {
    async getSettings() { await wait(350); return clone(st().settings); },
    async saveSettings(patch) {
      await wait(700); const e = {}, S = { ...st().settings, ...patch };
      if (patch.hotel_name !== undefined && !S.hotel_name.trim()) e.hotel_name = 'Hotel name is required.';
      if (patch.slogan !== undefined && S.slogan.length > 100) e.slogan = 'Keep the slogan under 100 characters.';
      if (patch.email !== undefined && !EMAIL.test(S.email)) e.email = 'Enter a valid email address.';
      if (patch.phone !== undefined && !/^[+\d][\d\s()-]{6,19}$/.test(S.phone.trim())) e.phone = 'Enter a valid phone number.';
      if (patch.address !== undefined && !S.address.trim()) e.address = 'Address is required.';
      ['map_embed', 'directions_url', 'facebook', 'instagram', 'x_twitter', 'whatsapp'].forEach((k) => { if (patch[k] !== undefined && S[k] && S[k] !== '#' && !URL_RE.test(S[k])) e[k] = 'Enter a full link starting with https://'; });
      if (patch.map_embed !== undefined && S.map_embed && !/^https:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|www\.openstreetmap\.org)/i.test(S.map_embed)) e.map_embed = 'Use a Google Maps or OpenStreetMap embed link.';
      ['mail_from_email', 'admin_notify_email'].forEach((k) => { if (patch[k] !== undefined && !EMAIL.test(S[k])) e[k] = 'Enter a valid email address.'; });
      if (patch.facilities && patch.facilities.some((f) => !f.title.trim())) e.facilities = 'Every facility needs a title.';
      if (patch.hero && patch.hero.some((h) => !h.title.trim())) e.hero = 'Every hero slide needs a heading.';
      if (Object.keys(e).length) throwFields(e);
      st().settings = S; save(); return clone(S);
    },
    profile() { return clone(st().profile); },
    async saveProfile(d) {
      await wait(600); const p = st().profile, e = {};
      if (!d.name || d.name.trim().length < 2) e.name = 'Enter your name.';
      if (!EMAIL.test(d.email || '')) e.email = 'Enter a valid email address.';
      if (d.email && d.email.toLowerCase() !== p.email && d.currentPassword !== p.password) e.currentPassword = 'Enter your current password to change your email.';
      if (Object.keys(e).length) throwFields(e);
      p.name = d.name.trim(); p.email = d.email.trim().toLowerCase(); if (d.avatar !== undefined) p.avatar = d.avatar; save(); return clone(p);
    },
    async changePassword(cur, next) {
      await wait(700); const p = st().profile;
      if (cur !== p.password) throwFields({ current: 'Your current password is not correct.' });
      if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(next)) throwFields({ next: 'Use at least 8 characters with upper, lower case and a number.' });
      if (next === cur) throwFields({ next: 'Choose a password different from the current one.' });
      p.password = next; save(); return true;
    },
  });

  Object.assign(AdminStore, A);
})();
