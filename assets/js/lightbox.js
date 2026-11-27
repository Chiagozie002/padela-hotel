/* ==========================================================================
   lightbox.js — one shared image lightbox (Bootstrap modal).
   Usage: PadelaLightbox.open([{src, caption}], startIndex)
   ========================================================================== */
(function () {
  let modalEl, modal, imgEl, capEl, items = [], index = 0;

  function build() {
    modalEl = document.createElement('div');
    modalEl.className = 'modal fade pd-lightbox';
    modalEl.tabIndex = -1;
    modalEl.setAttribute('aria-label', 'Image viewer');
    modalEl.innerHTML = `
      <div class="modal-dialog modal-dialog-centered modal-xl"><div class="modal-content"><div class="modal-body">
        <button class="lb-close" type="button" data-bs-dismiss="modal" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>
        <button class="lb-btn lb-prev" type="button" aria-label="Previous image"><i class="fa-solid fa-chevron-left"></i></button>
        <img alt="">
        <button class="lb-btn lb-next" type="button" aria-label="Next image"><i class="fa-solid fa-chevron-right"></i></button>
        <div class="lb-caption"></div>
      </div></div></div>`;
    document.body.appendChild(modalEl);
    imgEl = modalEl.querySelector('img');
    capEl = modalEl.querySelector('.lb-caption');
    modal = new bootstrap.Modal(modalEl);
    modalEl.querySelector('.lb-prev').addEventListener('click', () => go(-1));
    modalEl.querySelector('.lb-next').addEventListener('click', () => go(1));
    // Keyboard arrows while open
    modalEl.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });
  }

  function render() {
    imgEl.src = items[index].src;
    imgEl.alt = items[index].caption || 'Padela Hotel photo';
    capEl.textContent = items[index].caption || '';
    const multi = items.length > 1;
    modalEl.querySelectorAll('.lb-btn').forEach((b) => (b.style.display = multi ? '' : 'none'));
  }
  function go(step) { index = (index + step + items.length) % items.length; render(); }

  window.PadelaLightbox = {
    open(list, start = 0) {
      if (!modalEl) build();
      items = list; index = start; render(); modal.show();
    },
  };
})();
