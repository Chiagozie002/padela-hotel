/* ==========================================================================
   api-demo.js — a stand-in for the PHP endpoints.

   Every function returns a Promise (after a short delay) exactly like a real
   fetch() would. When the backend exists, each function body is replaced by
   a call to its endpoint and the rest of the frontend does not change:

     getSettings()        -> api/public/get-settings.php
     getRoomCategories()  -> api/public/get-room-categories.php
     getRooms()           -> api/public/get-rooms.php
     getRoomDetails(id)   -> api/public/get-room-details.php?id=...
     submitContact(data)  -> api/public/submit-contact.php (POST)
   ========================================================================== */
(function () {
  const D = window.PADELA_DEMO;
  const wait = (ms = 700) => new Promise((r) => setTimeout(r, ms));
  const copy = (o) => JSON.parse(JSON.stringify(o));

  // ---- Demo "database" for reservations ------------------------------------
  const BK = 'padela-demo-bookings';
  const loadBookings = () => { try { return JSON.parse(localStorage.getItem(BK)) || []; } catch { return []; } };
  const saveBookings = (a) => { try { localStorage.setItem(BK, JSON.stringify(a)); } catch { /* storage blocked */ } };
  // Non-guessable reference (random, not the row number). No 0/O/1/I to avoid misreading.
  function makeReference() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', bytes = crypto.getRandomValues(new Uint8Array(10));
    return 'PD-' + Array.from(bytes, (b) => chars[b % chars.length]).join('');
  }

  // ---- Reservation validation (the PHP backend will repeat these rules) ------
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const nights = (ci, co) => { const [a, b, c] = ci.split('-').map(Number), [x, y, z] = co.split('-').map(Number); return Math.round((Date.UTC(x, y - 1, z) - Date.UTC(a, b - 1, c)) / 864e5); };
  window.PadelaValidate = {
    ymd, nights,
    reservation(d, room) {
      const e = {}, today = ymd(new Date());
      if (!d.name || d.name.trim().length < 3) e.name = 'Enter your full name.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email || '')) e.email = 'Enter a valid email address.';
      if (!/^[+\d][\d\s()-]{6,17}$/.test((d.phone || '').trim())) e.phone = 'Enter a valid phone number.';
      if (!d.country) e.country = 'Choose your country.';
      const a = parseInt(d.adults, 10), c = parseInt(d.children || 0, 10);
      if (!(a >= 1)) e.adults = 'At least 1 adult is required.';
      if (!(c >= 0)) e.children = 'Enter 0 or more.';
      if (!e.adults && !e.children && room && a + c > room.maxGuests) e.adults = `This room sleeps up to ${room.maxGuests} guests.`;
      if (!d.checkIn) e.checkIn = 'Choose a check-in date.'; else if (d.checkIn < today) e.checkIn = 'Check-in cannot be in the past.';
      if (!d.checkOut) e.checkOut = 'Choose a check-out date.'; else if (d.checkIn && d.checkOut <= d.checkIn) e.checkOut = 'Check-out must be after check-in.';
      if (!room) e.roomId = 'Choose a room.';
      if ((d.requests || '').length > 500) e.requests = 'Keep special requests under 500 characters.';
      return e;
    },
  };

  window.PadelaAPI = {
    async getSettings() { return copy(D.settings); },
    async getRoomCategories() { await wait(300); return copy(D.categories); },
    async getRooms() { await wait(); return copy(D.rooms); },
    async getRoomDetails(id) {
      await wait(600);
      const room = D.rooms.find((r) => r.id === id);
      if (!room) throw new Error('Room not found');
      const similar = D.rooms.filter((r) => r.categoryId === room.categoryId && r.id !== id)
        .concat(D.rooms.filter((r) => r.categoryId !== room.categoryId && r.id !== id)).slice(0, 4);
      return copy({ room, similar });
    },
    // ---- Reservations (demo: stored in this browser's localStorage) ----------
    async submitReservation(data) {
      await wait(1000);
      const room = D.rooms.find((r) => r.id === data.roomId);
      // Server-side style re-validation: never trust the browser
      const errors = PadelaValidate.reservation(data, room);
      if (Object.keys(errors).length) { const e = new Error('Validation failed'); e.fields = errors; throw e; }
      // Price and nights are calculated here from trusted data, not taken from the form
      const nights = PadelaValidate.nights(data.checkIn, data.checkOut);
      const booking = {
        reference: makeReference(), name: data.name.trim(), email: data.email.trim().toLowerCase(), phone: data.phone.trim(),
        country: data.country, adults: +data.adults, children: +(data.children || 0), checkIn: data.checkIn, checkOut: data.checkOut,
        nights, roomId: room.id, roomName: room.name, category: room.category, pricePerNight: room.price, total: room.price * nights,
        requests: (data.requests || '').trim(), status: 'pending', createdAt: new Date().toISOString(),
      };
      saveBookings(loadBookings().concat(booking));
      return { reference: booking.reference };
    },
    async getBooking(reference) {            // used by the success page
      await wait(500);
      return loadBookings().find((b) => b.reference === reference) || null;
    },
    async trackReservation(reference, email) {
      await wait(900);
      // Simple guess protection: 5 failed lookups per session, then a pause message
      const fails = +(sessionStorage.getItem('pd-track-fails') || 0);
      if (fails >= 5) { const e = new Error('Too many attempts'); e.tooMany = true; throw e; }
      const found = D.bookings.concat(loadBookings()).find((b) =>
        b.reference.toLowerCase() === reference.trim().toLowerCase() && b.email.toLowerCase() === email.trim().toLowerCase());
      if (!found) { sessionStorage.setItem('pd-track-fails', fails + 1); throw new Error('Not found'); }
      sessionStorage.removeItem('pd-track-fails');
      const { phone, ...safe } = found;       // never return more than the customer needs
      return safe;
    },
    async submitContact(data) { await wait(900); return { success: true, message: 'Message received', data }; },
  };

  // Shared formatting helpers (these stay when the backend arrives)
  window.PadelaFmt = {
    price: (n) => '\u20a6' + Number(n).toLocaleString('en-NG'),
    date: (s) => new Date(s.length <= 10 ? s + 'T00:00:00' : s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
    // Reservation statuses: label, icon and the plain-language explanation shown to customers
    STATUS: {
      pending: { label: 'Pending', icon: 'fa-hourglass-half', text: 'We have your request and are checking availability. You will get an email once it is approved or declined.' },
      approved: { label: 'Approved', icon: 'fa-circle-check', text: 'Your room is reserved. Please pay at the hotel when you arrive.' },
      rejected: { label: 'Rejected', icon: 'fa-circle-xmark', text: 'We could not accept this booking for those dates. You are welcome to try other dates or another room.' },
      cancelled: { label: 'Cancelled', icon: 'fa-ban', text: 'This reservation was cancelled by the hotel. Contact us if you have questions.' },
      checked_in: { label: 'Checked in', icon: 'fa-key', text: 'You are checked in. We hope you enjoy your stay.' },
      checked_out: { label: 'Checked out', icon: 'fa-door-open', text: 'Thank you for staying with us. We hope to see you again.' },
      auto_cancelled: { label: 'Automatically cancelled', icon: 'fa-calendar-xmark', text: 'This reservation was cancelled automatically because you did not check in by the day after your check-in date.' },
    },
    esc: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  };
})();
