/* ==========================================================================
   toast.js — reusable toast notifications (public site + admin).
   Usage: PadelaToast.success('Saved'), .error('Failed'), .info('Heads up')
          PadelaToast.show('success', 'Message', { title, duration, closable })
   Colours: blue = info, green = success, red = error (see style.css §15).
   ========================================================================== */
(function () {
  const ICONS = { info: 'fa-circle-info', success: 'fa-circle-check', error: 'fa-circle-xmark' };
  let stack = null;

  function getStack() {
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }
    return stack;
  }

  function dismiss(el) {
    if (el.dataset.closing) return;
    el.dataset.closing = '1';
    el.classList.add('leaving');
    el.addEventListener('animationend', () => el.remove(), { once: true });
  }

  function show(type, message, opts = {}) {
    const { title = '', duration = 4500, closable = true } = opts;
    const el = document.createElement('div');
    el.className = `pd-toast ${type}`;
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    // textContent (not innerHTML) so user-supplied text can never inject markup
    const body = document.createElement('div');
    body.className = 't-body';
    if (title) { const s = document.createElement('strong'); s.textContent = title; body.appendChild(s); }
    body.appendChild(document.createTextNode(message));
    el.innerHTML = `<i class="fa-solid ${ICONS[type] || ICONS.info} t-icon"></i>`;
    el.appendChild(body);
    if (closable) {
      const x = document.createElement('button');
      x.className = 't-close'; x.type = 'button'; x.setAttribute('aria-label', 'Close notification');
      x.innerHTML = '<i class="fa-solid fa-xmark"></i>';
      x.addEventListener('click', () => dismiss(el));
      el.appendChild(x);
    }
    getStack().appendChild(el);
    if (duration > 0) setTimeout(() => dismiss(el), duration);
    return el;
  }

  window.PadelaToast = {
    show,
    info: (m, o) => show('info', m, o),
    success: (m, o) => show('success', m, o),
    error: (m, o) => show('error', m, o),
  };
})();
