/* ==========================================================================
   admin-session.js — DEMO admin session (sessionStorage).
   In PHP this becomes a secure server session: session_regenerate_id() after
   login, an idle timeout, and an authorization check on every admin endpoint.
   Demo login: admin@padela.test / Padela@2026  (never ship real credentials)
   ========================================================================== */
(function () {
  const KEY = 'pd-admin-session', IDLE_MS = 30 * 60 * 1000;     // 30 minutes idle timeout
  const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } };

  const S = {
    DEMO_EMAIL: 'admin@padela.test', DEMO_PASS: 'Padela@2026',
    current() { const s = read(); return s && Date.now() - s.last < IDLE_MS ? s : null; },
    login(email) { sessionStorage.setItem(KEY, JSON.stringify({ email, last: Date.now() })); },
    touch() { const s = read(); if (s) { s.last = Date.now(); sessionStorage.setItem(KEY, JSON.stringify(s)); } },
    logout(flash) { sessionStorage.removeItem(KEY); if (flash) sessionStorage.setItem('pd-flash', JSON.stringify(flash)); location.href = 'login.html'; },
    // Protected pages call this first: no session -> back to the login page
    guard() {
      if (!S.current()) { S.logout(read() ? { type: 'info', msg: 'You were signed out after 30 minutes of inactivity.' } : null); return false; }
      ['click', 'keydown'].forEach((ev) => document.addEventListener(ev, S.touch, { passive: true }));
      setInterval(() => { if (!S.current()) S.logout({ type: 'info', msg: 'You were signed out after 30 minutes of inactivity.' }); }, 30000);
      return true;
    },
    // Show a one-time message left by the previous page (e.g. "Signed out")
    flash() { const f = sessionStorage.getItem('pd-flash'); if (f) { sessionStorage.removeItem('pd-flash'); try { const o = JSON.parse(f); PadelaToast[o.type || 'info'](o.msg); } catch { /* ignore */ } } },
  };
  window.PadelaSession = S;
})();
