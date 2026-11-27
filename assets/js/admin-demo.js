/* ==========================================================================
   admin-demo.js — DEMO data + business rules for the admin, kept in this
   browser's localStorage so actions (approve, check-in, trash...) persist.
   Each AdminStore method maps to a PHP endpoint from the master prompt
   (api/admin/reservations/*.php etc.). When the backend exists, this file is
   replaced by fetch() calls; the admin pages do not change.
   ========================================================================== */
(function () {
  const D = window.PADELA_DEMO, V = window.PadelaValidate;
  const KEY = 'padela-admin-demo-v2', wait = (ms = 380) => new Promise((r) => setTimeout(r, ms));
  const ymd = V.ymd, today = () => ymd(new Date());
  const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return ymd(new Date(y, m - 1, d + n)); };
  const BLOCKING = ['approved', 'checked_in'];          // statuses that hold a physical room

  /* ---- 1. Seed data (deterministic, relative to today) ------------------------ */
  function seed() {
    let sd = 2026; const r = () => { sd = (sd * 1664525 + 1013904223) % 4294967296; return sd / 4294967296; };
    // Physical rooms: every room type gets numbered rooms (e.g. Standard Single -> 101..105)
    const rooms = []; let id = 0;
    D.rooms.forEach((t, ti) => { for (let i = 1; i <= Math.max(t.available + 2, 3); i++) rooms.push({ id: ++id, number: String((ti + 1) * 100 + i), typeId: t.id, status: 'available', active: true, priceOverride: null, maxOverride: null, note: '', image: null, images: [], deletedAt: null }); });
    rooms[4].status = 'maintenance';

    const first = ['Ada', 'Chinedu', 'Ngozi', 'Emeka', 'Amaka', 'Tunde', 'Zainab', 'Ifeanyi', 'Blessing', 'Kelechi', 'Funke', 'Obinna', 'Halima', 'Uche', 'Mary', 'John', 'Esther', 'David'];
    const last = ['Okafor', 'Eze', 'Nwosu', 'Obi', 'Adeyemi', 'Bello', 'Okeke', 'Umeh', 'Mensah', 'Smith', 'Ibrahim', 'Nnamdi'];
    const countries = ['Nigeria', 'Nigeria', 'Nigeria', 'Ghana', 'Cameroon', 'United Kingdom', 'United States'];
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const res = [], t0 = today();
    const free = (num, ci, co) => !res.some((x) => x.roomNumber === num && ['approved', 'checked_in', 'checked_out'].includes(x.status) && ci < x.checkOut && co > x.checkIn);

    for (let i = 0; i < 58; i++) {
      const t = D.rooms[Math.floor(r() * D.rooms.length)];
      const created = addDays(t0, -Math.floor(r() * r() * 90));
      const ci = addDays(created, 1 + Math.floor(r() * 18)), n = 1 + Math.floor(r() * 5), co = addDays(ci, n), roll = r();
      let status;
      if (co <= t0) status = roll < .55 ? 'checked_out' : roll < .7 ? 'cancelled' : roll < .85 ? 'rejected' : 'auto_cancelled';
      else if (ci <= t0) status = 'checked_in';
      else status = roll < .4 ? 'pending' : roll < .78 ? 'approved' : roll < .9 ? 'rejected' : 'cancelled';
      let roomNumber = null;
      if (['approved', 'checked_in', 'checked_out'].includes(status)) {
        const pick = rooms.find((x) => x.typeId === t.id && x.status === 'available' && free(x.number, ci, co));
        if (pick) roomNumber = pick.number; else status = co <= t0 ? 'cancelled' : 'pending';
      }
      const name = `${first[Math.floor(r() * first.length)]} ${last[Math.floor(r() * last.length)]}`;
      const adults = 1 + Math.floor(r() * Math.min(3, t.maxGuests)), children = adults < t.maxGuests && r() < .3 ? 1 : 0;
      const ref = 'PD-' + Array.from({ length: 10 }, () => chars[Math.floor(r() * chars.length)]).join('');
      const at = `${created}T${String(8 + Math.floor(r() * 12)).padStart(2, '0')}:${String(Math.floor(r() * 60)).padStart(2, '0')}:00`;
      const history = [{ at, text: 'Reservation submitted by guest' }];
      const later = (h) => new Date(new Date(at).getTime() + h * 36e5).toISOString().slice(0, 19);
      if (['approved', 'checked_in', 'checked_out'].includes(status)) history.push({ at: later(3), text: `Approved, Room ${roomNumber} assigned` });
      if (['checked_in', 'checked_out'].includes(status)) history.push({ at: ci + 'T14:00:00', text: 'Guest checked in' });
      if (status === 'checked_out') history.push({ at: co + 'T11:00:00', text: 'Guest checked out' });
      if (status === 'rejected') history.push({ at: later(5), text: 'Rejected: no suitable availability' });
      if (status === 'cancelled') history.push({ at: later(6), text: 'Cancelled by administrator' });
      if (status === 'auto_cancelled') history.push({ at: addDays(ci, 1) + 'T00:30:00', text: 'Automatically cancelled: guest did not check in' });
      res.push({
        id: i + 1, reference: ref, name, email: name.toLowerCase().replace(' ', '.') + '@example.com', phone: '+234 80' + (10000000 + Math.floor(r() * 89999999)),
        country: countries[Math.floor(r() * countries.length)], adults, children, checkIn: ci, checkOut: co, nights: n,
        roomId: t.id, roomName: t.name, categoryId: t.categoryId, category: t.category, pricePerNight: t.price, total: t.price * n,
        requests: r() < .25 ? 'Quiet room please, arriving late in the evening.' : '', status, roomNumber, createdAt: at, deletedAt: null, history,
      });
    }
    // A few already in the trash so the "Trashed" filter has something to show
    res.filter((x) => ['rejected', 'cancelled'].includes(x.status)).slice(0, 2).forEach((x) => { x.deletedAt = t0 + 'T09:00:00'; });
    // Room types (what the public site lists), categories (the filter groups), messages, settings and profile
    const types = D.rooms.map((t) => ({ id: t.id, name: t.name, categoryId: t.categoryId, price: t.price, maxGuests: t.maxGuests, beds: t.beds, size: t.size, short: t.short, description: t.description, amenities: t.amenities.slice(), image: t.image, gallery: t.gallery.slice(), active: true, deletedAt: null }));
    const categories = D.categories.map((c) => ({ ...c, deletedAt: null }));
    const msgs = [['Ngozi Umeh', 'ngozi@example.com', '+234 803 111 2222', 'Group booking', 'We are 12 colleagues visiting in December. Can you offer a group rate?', 0, false], ['Tunde Bello', 'tunde.b@example.com', '', 'Airport pickup', 'Do you arrange pickup from Enugu airport? What is the price?', 1, false],
      ['Mary Johnson', 'mary.j@example.com', '+44 7700 900123', 'Conference hall', 'Please send details and prices for your meeting space for 40 people.', 2, false], ['Emeka Obi', 'emeka@example.com', '+234 802 555 7788', 'Late check-out', 'Is a 2pm check-out possible on Sunday?', 4, true],
      ['Halima Ibrahim', 'halima@example.com', '', 'Lost item', 'I think I left a charger in room 203 last week.', 6, true], ['David Smith', 'david.s@example.com', '+1 555 010 2030', 'Breakfast times', 'What time is breakfast served?', 9, true]]
      .map((m, i) => ({ id: i + 1, name: m[0], email: m[1], phone: m[2], subject: m[3], message: m[4], createdAt: addDays(t0, -m[5]) + 'T10:15:00', read: m[6], deletedAt: null }));
    const settings = { ...D.settings, hero: D.hero.map((h) => ({ ...h })), facilities: D.facilities.map((f) => ({ ...f })), gallery: D.gallery.map((g) => ({ ...g })), mail_from_name: 'Padela Hotel', mail_from_email: 'no-reply@padelahotel.com', admin_notify_email: 'info@padelahotel.com' };
    return { rooms, reservations: res, types, categories, messages: msgs, settings, profile: { name: 'Administrator', email: 'admin@padela.test', avatar: null, password: 'Padela@2026' } };
  }

  let S;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage blocked */ } };
  function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.reservations) return s; } catch { /* fall through */ } const s = seed(); S = s; save(); return s; }
  S = load();

  /* ---- 2. Business rules -------------------------------------------------------- */
  // A room is free for [ci, co) when no OTHER approved/checked-in booking overlaps.
  // Overlap test: A.start < B.end AND A.end > B.start. Check-out day is free for a new guest.
  const roomFree = (num, ci, co, ignoreId) => !S.reservations.some((x) =>
    x.id !== ignoreId && x.roomNumber === num && BLOCKING.includes(x.status) && !x.deletedAt && ci < x.checkOut && co > x.checkIn);
  const find = (id) => { const r = S.reservations.find((x) => x.id === +id); if (!r) throw new Error('Reservation not found.'); return r; };
  const log = (r, text) => r.history.push({ at: new Date().toISOString().slice(0, 19), text });
  const fail = (m) => { throw new Error(m); };

  const matches = (r, f) => {
    if (f.status === 'trashed') { if (!r.deletedAt) return false; } else { if (r.deletedAt) return false; if (f.status && f.status !== 'all' && r.status !== f.status) return false; }
    if (f.categoryId && f.categoryId !== 'all' && String(r.categoryId) !== String(f.categoryId)) return false;
    if (f.from && r.createdAt.slice(0, 10) < f.from) return false;
    if (f.to && r.createdAt.slice(0, 10) > f.to) return false;
    if (f.q) { const q = f.q.toLowerCase(); if (!(r.reference.toLowerCase().includes(q) || r.name.toLowerCase().includes(q) || r.email.toLowerCase().includes(q))) return false; }
    return true;
  };
  const inRange = (r, days) => days === 'all' || r.createdAt.slice(0, 10) >= addDays(today(), -(+days - 1));

  /* ---- 3. Public API of the store ---------------------------------------------------- */
  window.AdminStore = {
    async list(f = {}, page = 1, per = 10) {
      await wait(450);
      const rows = S.reservations.filter((r) => matches(r, f)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const pages = Math.max(1, Math.ceil(rows.length / per)); page = Math.min(Math.max(1, page), pages);
      return JSON.parse(JSON.stringify({ rows: rows.slice((page - 1) * per, page * per), total: rows.length, page, pages, per }));
    },
    async get(id) { await wait(250); return JSON.parse(JSON.stringify(find(id))); },
    // Physical rooms of the booked type that are free for the booked dates
    async availableRooms(id) {
      await wait(300); const r = find(id);
      return S.rooms.filter((x) => !x.deletedAt && x.typeId === r.roomId && x.active && x.status !== 'maintenance' && roomFree(x.number, r.checkIn, r.checkOut, r.id)).map((x) => x.number);
    },
    async approve(id, number) {                    // approve-reservation.php (runs as one transaction)
      await wait(600); const r = find(id);
      if (r.deletedAt) fail('This reservation is in the trash.');
      if (r.status !== 'pending') fail('Only pending reservations can be approved.');
      const room = S.rooms.find((x) => !x.deletedAt && x.number === number && x.typeId === r.roomId && x.active && x.status !== 'maintenance');
      if (!room) fail('Choose a valid room for this room type.');
      if (!roomFree(number, r.checkIn, r.checkOut, r.id)) fail(`Room ${number} is no longer free for those dates. Pick another room.`);
      r.status = 'approved'; r.roomNumber = number; log(r, `Approved, Room ${number} assigned`); save(); return true;
    },
    async reject(id, reason) {
      await wait(500); const r = find(id); if (r.status !== 'pending') fail('Only pending reservations can be rejected.');
      r.status = 'rejected'; log(r, 'Rejected' + (reason ? `: ${reason}` : '')); save(); return true;
    },
    async cancel(id, reason) {                     // releases the room
      await wait(500); const r = find(id); if (r.status !== 'approved') fail('Only approved reservations can be cancelled.');
      const num = r.roomNumber; r.status = 'cancelled'; r.roomNumber = null; log(r, `Cancelled by administrator${reason ? `: ${reason}` : ''} (Room ${num} released)`); save(); return true;
    },
    async checkIn(id) {
      await wait(500); const r = find(id); if (r.status !== 'approved') fail('Only approved reservations can be checked in.');
      r.status = 'checked_in'; log(r, `Guest checked in (Room ${r.roomNumber})`); save(); return true;
    },
    async checkOut(id) {                           // room becomes available again
      await wait(500); const r = find(id); if (r.status !== 'checked_in') fail('Only checked-in guests can be checked out.');
      r.status = 'checked_out'; log(r, 'Guest checked out'); save(); return true;
    },
    async trash(id) { await wait(400); const r = find(id); r.deletedAt = new Date().toISOString().slice(0, 19); log(r, 'Moved to trash'); save(); return true; },
    async restore(id) { await wait(400); const r = find(id); r.deletedAt = null; log(r, 'Restored from trash'); save(); return true; },

    // Dashboard numbers: reservation figures follow the chosen date range; room figures are "right now"
    async stats(range = '30') {
      await wait(650); const t = today(), live = S.reservations.filter((r) => !r.deletedAt), inr = live.filter((r) => inRange(r, range));
      const liveRooms = S.rooms.filter((x) => !x.deletedAt), activeRooms = liveRooms.filter((x) => x.active && x.status !== 'maintenance');
      const occupied = new Set(live.filter((r) => r.status === 'checked_in').map((r) => r.roomNumber));
      const heldToday = new Set(live.filter((r) => BLOCKING.includes(r.status) && r.checkIn <= t && r.checkOut > t).map((r) => r.roomNumber));
      const count = (s) => inr.filter((r) => r.status === s).length;
      const days = range === 'all' ? 90 : +range, series = [];
      for (let i = days - 1; i >= 0; i--) { const d = addDays(t, -i); series.push({ date: d, count: live.filter((r) => r.createdAt.slice(0, 10) === d).length }); }
      const statuses = {}; inr.forEach((r) => { statuses[r.status] = (statuses[r.status] || 0) + 1; });
      return {
        total: inr.length, pending: count('pending'), approved: count('approved'), checkedOut: count('checked_out'),
        checkedIn: live.filter((r) => r.status === 'checked_in').length,
        availableRooms: activeRooms.filter((x) => !heldToday.has(x.number)).length, totalRooms: liveRooms.length,
        categories: S.categories.filter((c) => !c.deletedAt).length, occupancy: Math.round((occupied.size / Math.max(1, activeRooms.length)) * 100),
        series, statuses,
      };
    },
    async recent(n = 6) { await wait(550); return JSON.parse(JSON.stringify(S.reservations.filter((r) => !r.deletedAt).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, n))); },
    async activity(n = 7) {
      await wait(600);
      const ev = []; S.reservations.forEach((r) => r.history.forEach((h) => ev.push({ at: h.at, text: h.text, ref: r.reference, name: r.name })));
      return ev.sort((a, b) => b.at.localeCompare(a.at)).slice(0, n);
    },
    badges() { return { pending: S.reservations.filter((r) => !r.deletedAt && r.status === 'pending').length, unread: S.messages.filter((m) => !m.deletedAt && !m.read).length }; },
    reset() { S = seed(); save(); },
    // Shared helpers for admin-data.js (the other sections of the store)
    _ctx: { state: () => S, save, wait, fail, log, ymd, today, addDays, roomFree, BLOCKING },
    categoriesSync() { return S.categories.filter((c) => !c.deletedAt); },
    profileSync() { return S.profile; },
  };
})();
