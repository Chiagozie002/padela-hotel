/* ==========================================================================
   auth.js — login, forgot-password and reset-password pages (demo).
   <body data-auth="login | forgot | reset"> decides which part runs.
   Real version: each form posts to api/admin/auth/*.php with a CSRF token.
   ========================================================================== */
(function () {
  const page = document.body.dataset.auth, $ = (id) => document.getElementById(id);
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // Credentials: the demo defaults, unless the admin changed them in My Profile (demo store)
  const creds = () => { try { const p = JSON.parse(localStorage.getItem('padela-admin-demo-v2')).profile; return { email: p.email, pass: p.password }; } catch { return { email: PadelaSession.DEMO_EMAIL, pass: PadelaSession.DEMO_PASS }; } };
  PadelaTheme.syncButtons(); PadelaSession.flash();
  document.querySelectorAll('.auth-logo').forEach((a) => { a.innerHTML = PadelaLogo(); });

  // Already signed in? Skip the login screens.
  if (page !== 'reset' && PadelaSession.current()) { location.replace('dashboard.html'); return; }

  const setErr = (input, msg) => { input.classList.toggle('is-invalid', !!msg); const e = input.parentElement.querySelector('.g-error'); if (e) e.textContent = msg || ''; return !msg; };
  const busy = (btn, on, text) => { if (on) { btn.dataset.l = btn.innerHTML; btn.disabled = true; btn.innerHTML = `<span class="spinner-border spinner-border-sm"></span>${text}`; } else { btn.disabled = false; btn.innerHTML = btn.dataset.l; } };

  // Show / hide password buttons
  document.querySelectorAll('.g-eye').forEach((b) => b.addEventListener('click', () => {
    const input = b.parentElement.querySelector('input'), show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    b.innerHTML = `<i class="fa-solid ${show ? 'fa-eye-slash' : 'fa-eye'}"></i>`; b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  }));
  document.querySelectorAll('.g-field input').forEach((i) => i.addEventListener('input', () => setErr(i, '')));

  /* ===================== LOGIN ===================== */
  if (page === 'login') {
    const form = $('loginForm'), btn = $('loginBtn'), LOCK = 'pd-login-lock', MAX = 5, LOCK_SECS = 60;
    // Login attempt protection: 5 wrong tries lock the form for 60 seconds.
    // (The PHP version stores attempts per IP + email in the database.)
    const lock = () => { try { return JSON.parse(localStorage.getItem(LOCK)) || { n: 0, until: 0 }; } catch { return { n: 0, until: 0 }; } };
    let timer;
    function tickLock() {
      clearInterval(timer);
      const run = () => {
        const left = Math.ceil((lock().until - Date.now()) / 1000);
        if (left > 0) { btn.disabled = true; btn.innerHTML = `<i class="fa-solid fa-lock"></i>Try again in ${left}s`; }
        else { clearInterval(timer); btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i>Sign in'; }
      };
      if (lock().until > Date.now()) { run(); timer = setInterval(run, 500); }
    }
    tickLock();

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (lock().until > Date.now()) return;
      const email = form.elements.email, pass = form.elements.password;
      const ok = setErr(email, EMAIL_RE.test(email.value.trim()) ? '' : 'Enter a valid email address.') & setErr(pass, pass.value ? '' : 'Enter your password.');
      if (!ok) { PadelaToast.error('Please check the highlighted fields.'); return; }
      busy(btn, true, 'Signing in'); await wait(900);
      const cr = creds();
      if (email.value.trim().toLowerCase() === cr.email && pass.value === cr.pass) {
        localStorage.removeItem(LOCK); PadelaSession.login(cr.email);
        PadelaToast.success('Welcome back.'); setTimeout(() => (location.href = 'dashboard.html'), 500); return;
      }
      // One generic message: never reveal whether the email exists
      const s = lock(); s.n += 1; if (s.n >= MAX) { s.until = Date.now() + LOCK_SECS * 1000; s.n = 0; }
      localStorage.setItem(LOCK, JSON.stringify(s));
      busy(btn, false); PadelaToast.error('Email or password is incorrect.'); pass.value = ''; pass.focus(); tickLock();
    });
  }

  /* ===================== FORGOT PASSWORD ===================== */
  if (page === 'forgot') {
    const form = $('forgotForm'), btn = $('forgotBtn');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = form.elements.email;
      if (!setErr(email, EMAIL_RE.test(email.value.trim()) ? '' : 'Enter a valid email address.')) return;
      busy(btn, true, 'Sending'); await wait(1000);
      // Same answer whether or not the address belongs to an admin
      $('forgotWrap').innerHTML = `<div class="auth-state"><div class="state-icon"><i class="fa-solid fa-paper-plane"></i></div>
        <h1>Check your email</h1>
        <p class="lead-sm">If that address belongs to an administrator account, we have sent a link to reset the password. It expires in 30 minutes.</p>
        <div class="auth-note"><b>Demo only:</b> no email is sent in this version. <a class="auth-link" href="reset-password.html?token=demo-${Date.now().toString(36)}">Open the reset page</a></div>
        <p class="mt-4 mb-0"><a class="auth-link" href="login.html">Back to sign in</a></p></div>`;
    });
  }

  /* ===================== RESET PASSWORD ===================== */
  if (page === 'reset') {
    const token = new URLSearchParams(location.search).get('token') || '';
    const USED = 'pd-used-tokens', used = () => { try { return JSON.parse(localStorage.getItem(USED)) || []; } catch { return []; } };
    // Demo token check: must look like a real token and must not have been used already
    if (token.length < 8 || used().includes(token)) {
      $('resetWrap').innerHTML = `<div class="auth-state"><div class="state-icon warn"><i class="fa-solid fa-link-slash"></i></div>
        <h1>This link has expired</h1><p class="lead-sm">The reset link is invalid or was already used. Request a new one to continue.</p>
        <a class="btn-glass" href="forgot-password.html" style="text-decoration:none">Request a new link</a></div>`;
      return;
    }
    const form = $('resetForm'), btn = $('resetBtn'), pw = form.elements.password, cf = form.elements.confirm;
    const rules = [[/.{8,}/, 'At least 8 characters'], [/[a-z]/, 'A lowercase letter'], [/[A-Z]/, 'An uppercase letter'], [/\d/, 'A number']];
    $('rules').innerHTML = rules.map(([, t]) => `<li><i class="fa-regular fa-circle"></i>${t}</li>`).join('');
    pw.addEventListener('input', () => {
      let n = 0;
      $('rules').querySelectorAll('li').forEach((li, i) => { const ok = rules[i][0].test(pw.value); li.classList.toggle('ok', ok); li.querySelector('i').className = ok ? 'fa-solid fa-circle-check' : 'fa-regular fa-circle'; n += ok; });
      const bar = $('strengthBar'); bar.style.width = n * 25 + '%'; bar.style.background = ['#e5484d', '#e5484d', '#ffb347', '#9ae66e', '#39F578'][n];
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const strong = rules.every(([re]) => re.test(pw.value));
      const ok = setErr(pw, strong ? '' : 'Use at least 8 characters with upper, lower case and a number.') & setErr(cf, cf.value === pw.value && cf.value ? '' : 'The passwords do not match.');
      if (!ok) { PadelaToast.error('Please fix the highlighted fields.'); return; }
      busy(btn, true, 'Saving'); await wait(1000);
      localStorage.setItem(USED, JSON.stringify(used().concat(token)));          // a token works once
      PadelaToast.success('Password updated. Please sign in.'); setTimeout(() => (location.href = 'login.html'), 1300);
    });
  }
})();
