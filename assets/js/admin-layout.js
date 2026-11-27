/* ==========================================================================
   admin-layout.js — builds the shared admin shell: fixed sidebar, mobile
   offcanvas, sticky top bar, notification bell and profile dropdown.
   In PHP these become cpanel/includes/sidebar.php and topbar.php.
   Page needs: <body class="admin" data-nav="..." data-title="...">,
   <div id="admin-sidebar"></div> and <div id="admin-topbar"></div>.
   ========================================================================== */
(function () {
  if (!PadelaSession.guard()) return;                 // not signed in -> login page

  const { esc } = window.PadelaFmt;
  const active = document.body.dataset.nav, title = document.body.dataset.title || 'Dashboard';
  const me = PadelaSession.current(), prof = AdminStore.profileSync(), initial = (prof.name || me.email).charAt(0).toUpperCase();
  const avatar = (cls) => prof.avatar ? `<img class="avatar ${cls}" src="${prof.avatar}" alt="" style="object-fit:cover">` : `<span class="avatar ${cls}">${initial}</span>`;
  const badges = AdminStore.badges();

  /* ---- Navigation (single source for sidebar + offcanvas), grouped ----------------- */
  const groups = [
    ['Overview', [['dashboard', 'Dashboard', 'fa-gauge-high', 'dashboard.html']]],
    ['Bookings', [['reservations', 'Reservations', 'fa-calendar-check', 'reservations.html', badges.pending], ['customers', 'Customers', 'fa-users', 'customers.html']]],
    ['Rooms', [['rooms', 'Room Management', 'fa-door-open', 'rooms.html'], ['categories', 'Room Categories', 'fa-layer-group', 'categories.html']]],
    ['Inbox', [['messages', 'Messages', 'fa-envelope', 'messages.html', badges.unread], ['trash', 'Trash', 'fa-trash-can', 'trash.html']]],
    ['Website', [['settings', 'Website Settings', 'fa-gear', 'settings.html'], ['profile', 'My Profile', 'fa-user-gear', 'profile.html']]],
  ];
  // NOTE: no data-bs-dismiss on these links. Bootstrap cancels the click of a dismiss
  // link (preventDefault), which is why the offcanvas links used to do nothing.
  const links = () => groups.map(([label, items]) => `<div class="sb-label">${label}</div>` + items.map(([id, name, icon, href, n]) =>
    `<a class="sb-link ${id === active ? 'active' : ''}" href="${href}" ${id === active ? 'aria-current="page"' : ''}>
       <span class="sb-ico"><i class="fa-solid ${icon}"></i></span><span class="sb-text">${name}</span>${n ? `<span class="sb-badge">${n}</span>` : ''}</a>`).join('')).join('');
  const brand = `<a class="sb-brand" href="dashboard.html" aria-label="Padela Hotel admin">${PadelaLogo()}</a>`;
  const userCard = `<div class="sb-user">${avatar('')}<div class="sb-user-text"><strong>${esc(prof.name)}</strong><span>${esc(me.email)}</span></div>
    <a href="../index.html" target="_blank" rel="noopener" class="sb-visit" title="Visit website" aria-label="Visit website"><i class="fa-solid fa-arrow-up-right-from-square"></i></a></div>`;

  document.getElementById('admin-sidebar').outerHTML = `
    <aside class="admin-sidebar" aria-label="Admin navigation">${brand}<nav class="sb-nav">${links()}</nav>${userCard}</aside>
    <div class="offcanvas offcanvas-start admin-offcanvas" tabindex="-1" id="adminMenu" aria-label="Admin menu">
      <div class="offcanvas-header">${brand}<button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button></div>
      <div class="offcanvas-body pt-0 d-flex flex-column"><nav class="sb-nav">${links()}</nav>${userCard}</div></div>`;

  /* ---- Top bar --------------------------------------------------------------------- */
  const bellN = badges.pending + badges.unread;
  document.getElementById('admin-topbar').outerHTML = `
    <header class="admin-topbar">
      <div class="d-flex align-items-center gap-3">
        <button class="tb-btn d-lg-none" type="button" data-bs-toggle="offcanvas" data-bs-target="#adminMenu" aria-label="Open menu"><i class="fa-solid fa-bars"></i></button>
        <h1>${esc(title)}</h1>
      </div>
      <div class="d-flex align-items-center gap-2">
        <div class="dropdown">
          <button class="tb-btn" type="button" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Notifications"><i class="fa-regular fa-bell"></i>${bellN ? `<span class="tb-dot">${bellN}</span>` : ''}</button>
          <div class="dropdown-menu dropdown-menu-end menu-panel bell">
            <a class="dropdown-item" href="reservations.html"><i class="fa-solid fa-hourglass-half"></i>${badges.pending} pending reservation${badges.pending === 1 ? '' : 's'}</a>
            <a class="dropdown-item" href="messages.html"><i class="fa-solid fa-envelope"></i>${badges.unread} unread message${badges.unread === 1 ? '' : 's'}</a>
          </div>
        </div>
        <button class="theme-toggle" type="button"></button>
        <div class="dropdown">
          <button class="border-0 bg-transparent p-0 rounded-circle" type="button" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Account menu">${avatar('')}</button>
          <div class="dropdown-menu dropdown-menu-end menu-panel">
            <div class="who">${avatar('lg')}<strong>${esc(prof.name)}</strong><span>${esc(me.email)}</span></div>
            <a class="dropdown-item" href="profile.html"><i class="fa-solid fa-user-gear"></i>My profile</a>
            <a class="dropdown-item" href="../index.html" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i>Visit website</a>
            <button class="dropdown-item" type="button" id="resetDemo"><i class="fa-solid fa-rotate-left"></i>Reset demo data</button>
            <button class="dropdown-item danger" type="button" id="logoutBtn"><i class="fa-solid fa-right-from-bracket"></i>Logout</button>
          </div>
        </div>
      </div>
    </header>`;
  document.title = `${title} | Padela Admin`;
  PadelaTheme.syncButtons();

  /* ---- Logout asks first; demo reset is a convenience for testing ----------------------- */
  document.getElementById('logoutBtn').addEventListener('click', async () => {
    const r = await PadelaConfirm.ask({ title: 'Log out?', message: 'You will need to sign in again to manage the hotel.', confirmText: 'Log out', tone: 'warning' });
    if (r.confirmed) PadelaSession.logout({ type: 'success', msg: 'You have been signed out.' });
  });
  document.getElementById('resetDemo').addEventListener('click', async () => {
    const r = await PadelaConfirm.ask({ title: 'Reset demo data?', message: 'All demo reservations return to their starting state.', confirmText: 'Reset', tone: 'warning' });
    if (r.confirmed) { AdminStore.reset(); sessionStorage.setItem('pd-flash', JSON.stringify({ type: 'success', msg: 'Demo data was reset.' })); location.reload(); }
  });
  PadelaSession.flash();

  /* ---- Table cells get data-label (the column title) so phones can show each row as a card ---- */
  const label = (tb) => {
    const heads = [...tb.closest('table').querySelectorAll('thead th')].map((h) => h.textContent.trim());
    tb.querySelectorAll('tr').forEach((tr) => { const tds = [...tr.children]; if (tds.length === 1 && tds[0].colSpan > 1) return; tds.forEach((td, i) => { td.dataset.label = heads[i] || ''; }); });
  };
  const labelAll = () => document.querySelectorAll('.admin-table tbody').forEach(label);
  new MutationObserver((list) => list.forEach((m) => { const tb = m.target.closest && m.target.closest('tbody'); if (tb && tb.closest('.admin-table')) label(tb); })).observe(document.body, { childList: true, subtree: true });
  labelAll();
})();
