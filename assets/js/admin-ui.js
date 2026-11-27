/* ==========================================================================
   admin-ui.js — small helpers shared by the admin pages: form error display,
   pagination, skeleton rows, modal creation and the amenity checkboxes.
   ========================================================================== */
(function () {
  const { esc } = window.PadelaFmt;
  window.AdminUI = {
    // Marks each field named in `errors` as invalid and writes its message
    showErrors(root, errors) {
      root.querySelectorAll('[name]').forEach((el) => {
        const msg = errors[el.name]; el.classList.toggle('is-invalid', !!msg);
        const fb = el.closest('[data-field]') ? el.closest('[data-field]').querySelector('.invalid-feedback') : el.parentElement.querySelector('.invalid-feedback');
        if (fb) fb.textContent = msg || '';
      });
      const first = root.querySelector('.is-invalid'); if (first) first.focus();
    },
    busy(btn, on, text = 'Saving') { if (on) { btn.dataset.l = btn.innerHTML; btn.disabled = true; btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>${text}`; } else { btn.disabled = false; btn.innerHTML = btn.dataset.l; } },
    skeletonRows(tbody, cols, n = 5) { tbody.innerHTML = Array.from({ length: n }, () => `<tr><td colspan="${cols}"><div class="skeleton sk-row" style="margin:0"></div></td></tr>`).join(''); },
    empty: (cols, icon, msg) => `<tr><td colspan="${cols}"><div class="empty-state"><i class="fa-regular ${icon}"></i>${msg}</div></td></tr>`,
    pager(el, d, go) {
      if (!d.total) { el.innerHTML = ''; return; }
      const from = (d.page - 1) * d.per + 1, to = Math.min(d.total, d.page * d.per); let nums = '';
      for (let p = 1; p <= d.pages; p++) if (p === 1 || p === d.pages || Math.abs(p - d.page) <= 1) nums += `<button class="${p === d.page ? 'on' : ''}" data-p="${p}">${p}</button>`; else if (Math.abs(p - d.page) === 2) nums += '<span class="px-1">...</span>';
      el.innerHTML = `<span>Showing ${from}-${to} of ${d.total}</span><div class="pages"><button data-p="${d.page - 1}" ${d.page === 1 ? 'disabled' : ''} aria-label="Previous page"><i class="fa-solid fa-chevron-left"></i></button>${nums}<button data-p="${d.page + 1}" ${d.page === d.pages ? 'disabled' : ''} aria-label="Next page"><i class="fa-solid fa-chevron-right"></i></button></div>`;
      el.onclick = (e) => { const b = e.target.closest('button[data-p]'); if (b && !b.disabled) go(+b.dataset.p); };
    },
    // Creates a Bootstrap modal once and returns { el, modal }
    modal(html, size = '') {
      const el = document.createElement('div'); el.className = 'modal fade detail-modal'; el.tabIndex = -1;
      el.innerHTML = `<div class="modal-dialog modal-dialog-centered modal-dialog-scrollable ${size}"><div class="modal-content">${html}</div></div>`;
      document.body.appendChild(el); return { el, modal: new bootstrap.Modal(el) };
    },
    // Amenity checkboxes -> { get() }
    amenities(box, selected = []) {
      const A = PADELA_DEMO.AMENITIES;
      box.classList.add('amen-pick');
      box.innerHTML = Object.entries(A).map(([k, a]) => `<label><input type="checkbox" value="${k}" ${selected.includes(k) ? 'checked' : ''}><i class="fa-solid ${a.icon}"></i>${esc(a.label)}</label>`).join('');
      return { get: () => [...box.querySelectorAll('input:checked')].map((i) => i.value), set: (v) => box.querySelectorAll('input').forEach((i) => { i.checked = v.includes(i.value); }) };
    },
  };
})();
