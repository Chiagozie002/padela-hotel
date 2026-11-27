/* ==========================================================================
   dashboard.js — statistic cards, charts, recent reservations, activity.
   Every number comes from AdminStore (later: PHP endpoints running real
   SQL queries). Nothing on this page is typed in by hand.
   ========================================================================== */
(function () {
  const { price, esc, date, STATUS } = window.PadelaFmt, $ = (id) => document.getElementById(id);
  let trend, donut, lastStats;

  /* ---- 1. Skeletons (same layout as the real content) ------------------------------- */
  const skCards = () => { $('statGrid').innerHTML = Array.from({ length: 8 }, () => '<div class="col-6 col-lg-3"><div class="stat-card sk"><div class="skeleton" style="width:48px"></div><div class="flex-grow-1"><div class="skeleton sk-line sm"></div><div class="skeleton sk-line lg mt-2"></div></div></div></div>').join(''); };
  const skRows = (n) => Array.from({ length: n }, () => '<div class="skeleton sk-row"></div>').join('');

  /* ---- 2. Stat cards ---------------------------------------------------------------------- */
  function cards(s) {
    const items = [
      ['fa-calendar-days', 'Total reservations', s.total], ['fa-hourglass-half', 'Pending', s.pending],
      ['fa-circle-check', 'Approved', s.approved], ['fa-key', 'Checked-in guests', s.checkedIn],
      ['fa-door-open', 'Checked out', s.checkedOut], ['fa-bed', 'Available rooms', `${s.availableRooms} <small class="d-inline">of ${s.totalRooms}</small>`],
      ['fa-layer-group', 'Room categories', s.categories], ['fa-chart-pie', 'Occupancy rate', s.occupancy + '%'],
    ];
    $('statGrid').innerHTML = items.map(([i, l, v]) => `<div class="col-6 col-lg-3"><div class="stat-card"><span class="ico"><i class="fa-solid ${i}"></i></span><div><small>${l}</small><strong>${v}</strong></div></div></div>`).join('');
  }

  /* ---- 3. Charts (colours follow the current theme) ---------------------------------------- */
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const STATUS_COLORS = { pending: '#e0a21a', approved: '#00C853', checked_in: '#2f7df6', checked_out: '#5f8f77', rejected: '#e5484d', cancelled: '#ff8a8e', auto_cancelled: '#8a8f98' };
  function charts(s) {
    if (typeof Chart === 'undefined') { $('trendChart').parentElement.innerHTML = '<p class="text-muted">Charts could not load. Check your internet connection.</p>'; return; }
    const grid = css('--pd-border'), text = css('--pd-text-muted'), accent = css('--pd-accent-text');
    trend && trend.destroy(); donut && donut.destroy();
    trend = new Chart($('trendChart'), {
      type: 'line',
      data: { labels: s.series.map((p) => p.date.slice(5)), datasets: [{ label: 'New reservations', data: s.series.map((p) => p.count), borderColor: '#00C853', backgroundColor: 'rgba(0,200,83,.14)', fill: true, tension: .35, pointRadius: 0, pointHoverRadius: 5, borderWidth: 2.5 }] },
      options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, interaction: { intersect: false, mode: 'index' },
        scales: { x: { grid: { display: false }, ticks: { color: text, maxTicksLimit: 8 } }, y: { beginAtZero: true, ticks: { color: text, precision: 0 }, grid: { color: grid } } } },
    });
    const keys = Object.keys(s.statuses);
    donut = new Chart($('statusChart'), {
      type: 'doughnut',
      data: { labels: keys.map((k) => STATUS[k].label), datasets: [{ data: keys.map((k) => s.statuses[k]), backgroundColor: keys.map((k) => STATUS_COLORS[k]), borderWidth: 0 }] },
      options: { maintainAspectRatio: false, cutout: '66%', plugins: { legend: { position: 'bottom', labels: { color: text, boxWidth: 10, usePointStyle: true } } } },
    });
  }

  /* ---- 4. Recent reservations + activity ------------------------------------------------------- */
  function recent(rows) {
    $('recentBox').innerHTML = rows.length ? `<div class="table-wrap"><table class="admin-table"><thead><tr><th>Reference</th><th>Guest</th><th>Room</th><th>Check-in</th><th>Status</th></tr></thead><tbody>
      ${rows.map((r) => `<tr><td class="ref">${esc(r.reference)}</td><td>${esc(r.name)}<span class="sub">${esc(r.email)}</span></td><td>${esc(r.roomName)}</td><td class="nowrap">${date(r.checkIn)}</td>
        <td><span class="status-badge ${r.status}"><i class="fa-solid ${STATUS[r.status].icon}"></i>${STATUS[r.status].label}</span></td></tr>`).join('')}</tbody></table></div>`
      : '<div class="empty-state"><i class="fa-regular fa-calendar"></i>No reservations yet.</div>';
  }
  function activity(list) {
    $('activityBox').innerHTML = list.length ? `<ul class="activity">${list.map((a) => `<li><span class="dot"></span><div>${esc(a.text)}<small>${esc(a.name)} · ${esc(a.ref)} · ${date(a.at)}</small></div></li>`).join('')}</ul>`
      : '<div class="empty-state">No activity yet.</div>';
  }

  /* ---- 5. Load everything -------------------------------------------------------------------------- */
  async function loadStats() {
    skCards();
    try { lastStats = await AdminStore.stats($('range').value); cards(lastStats); charts(lastStats); }
    catch { PadelaToast.error('Dashboard figures could not be loaded.'); }
  }
  $('range').addEventListener('change', loadStats);
  $('recentBox').innerHTML = skRows(6); $('activityBox').innerHTML = skRows(6);
  loadStats();
  AdminStore.recent(6).then(recent).catch(() => PadelaToast.error('Recent reservations could not be loaded.'));
  AdminStore.activity(7).then(activity).catch(() => PadelaToast.error('Activity could not be loaded.'));

  // Redraw charts when the theme changes so grid and label colours stay readable
  new MutationObserver(() => lastStats && charts(lastStats)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-bs-theme'] });
})();
