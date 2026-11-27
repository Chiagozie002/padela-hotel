/* ==========================================================================
   confirmation.js — reusable confirmation modal for every delicate action.
   const r = await PadelaConfirm.ask({
     title, message, confirmText, tone: 'danger' | 'warning' | 'primary',
     reason: { label, placeholder, required }          // optional text box
   });
   -> { confirmed: boolean, reason: string }
   Nothing sensitive runs until the person presses the confirm button.
   ========================================================================== */
(function () {
  let el, modal, resolve;
  const ICON = { danger: 'fa-triangle-exclamation', warning: 'fa-circle-exclamation', primary: 'fa-circle-question' };

  function build() {
    el = document.createElement('div');
    el.className = 'modal fade confirm-modal'; el.tabIndex = -1;
    el.innerHTML = `<div class="modal-dialog modal-dialog-centered"><div class="modal-content">
      <div class="modal-body text-center p-4">
        <div class="confirm-icon"><i class="fa-solid"></i></div>
        <h2 class="h5 mt-3 mb-2"></h2><p class="text-muted mb-3 confirm-msg"></p>
        <div class="confirm-reason text-start" hidden><label class="form-label small fw-semibold"></label>
          <textarea class="form-control" rows="3" maxlength="300"></textarea><div class="invalid-feedback">Please add a reason.</div></div>
      </div>
      <div class="modal-footer justify-content-center border-0 pt-0 pb-4 gap-2">
        <button type="button" class="btn-pd-outline btn-sm-pd" data-act="cancel">Cancel</button>
        <button type="button" class="btn-confirm" data-act="ok">Confirm</button>
      </div></div></div>`;
    document.body.appendChild(el);
    modal = new bootstrap.Modal(el);
    const done = (ok) => {
      const ta = el.querySelector('textarea'), need = !el.querySelector('.confirm-reason').hidden && el.dataset.required === '1';
      if (ok && need && !ta.value.trim()) { ta.classList.add('is-invalid'); ta.focus(); return; }
      const out = { confirmed: ok, reason: ta.value.trim() };
      el.dataset.settled = '1'; modal.hide(); const r = resolve; resolve = null; r && r(out);
    };
    el.querySelector('[data-act=ok]').addEventListener('click', () => done(true));
    el.querySelector('[data-act=cancel]').addEventListener('click', () => done(false));
    el.querySelector('textarea').addEventListener('input', (e) => e.target.classList.remove('is-invalid'));
    // Closing with Esc or the backdrop counts as "cancel"
    el.addEventListener('hidden.bs.modal', () => { if (resolve) { const r = resolve; resolve = null; r({ confirmed: false, reason: '' }); } });
  }

  window.PadelaConfirm = {
    ask({ title, message, confirmText = 'Confirm', tone = 'danger', reason = null }) {
      if (!el) build();
      el.dataset.tone = tone; el.dataset.required = reason && reason.required ? '1' : '';
      el.querySelector('.confirm-icon i').className = 'fa-solid ' + ICON[tone];
      el.querySelector('h2').textContent = title; el.querySelector('.confirm-msg').textContent = message;
      const box = el.querySelector('.confirm-reason'); box.hidden = !reason;
      if (reason) { box.querySelector('label').textContent = reason.label || 'Reason'; const ta = box.querySelector('textarea'); ta.value = ''; ta.placeholder = reason.placeholder || ''; ta.classList.remove('is-invalid'); }
      const ok = el.querySelector('[data-act=ok]'); ok.textContent = confirmText; ok.className = 'btn-confirm ' + tone;
      return new Promise((r) => { resolve = r; modal.show(); });
    },
  };
})();
