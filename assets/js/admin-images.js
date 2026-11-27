/* ==========================================================================
   admin-images.js — image validation + preview picker used by Add Room, the
   room edit modal and Website Settings.
   Checks the file type and size in the browser, shrinks big photos, and
   shows previews you can remove. The PHP upload service will repeat every
   check on the server (real MIME type, size, dimensions, random file name).
   ========================================================================== */
(function () {
  const OK = ['image/jpeg', 'image/png', 'image/webp'], MAX_MB = 4;

  // Validate, then shrink to max 1200px wide and return a small JPEG data URL
  async function process(file, { minW = 300, minH = 200, maxW = 1200 } = {}) {
    if (!OK.includes(file.type) || !/\.(jpe?g|png|webp)$/i.test(file.name)) throw new Error(`${file.name}: use a JPG, PNG or WebP image.`);
    if (file.size > MAX_MB * 1024 * 1024) throw new Error(`${file.name}: image is larger than ${MAX_MB} MB.`);
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error(`${file.name}: this file is not a readable image.`)); i.src = url; });
      if (img.width < minW || img.height < minH) throw new Error(`${file.name}: image is too small (minimum ${minW}x${minH}px).`);
      const k = Math.min(1, maxW / img.width), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.82);
    } finally { URL.revokeObjectURL(url); }
  }

  // picker(container, { max, values }) -> { get(), set(list) }
  function picker(box, { max = 1, values = [], label = 'Add photo' } = {}) {
    let list = values.slice();
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp'; input.multiple = max > 1; input.hidden = true;
    box.classList.add('img-grid'); 
    function draw() {
      box.innerHTML = list.map((src, i) => `<div class="img-tile"><img src="${src}" alt="Photo ${i + 1}"><button type="button" class="img-x" data-i="${i}" aria-label="Remove photo ${i + 1}"><i class="fa-solid fa-xmark"></i></button>${i === 0 && max > 1 ? '' : ''}</div>`).join('')
        + (list.length < max ? `<button type="button" class="img-add"><i class="fa-solid fa-image"></i><span>${max === 1 && list.length ? 'Replace' : label}</span></button>` : '');
      box.appendChild(input);
    }
    box.addEventListener('click', (e) => {
      const x = e.target.closest('.img-x'); if (x) { list.splice(+x.dataset.i, 1); draw(); return; }
      if (e.target.closest('.img-add')) input.click();
    });
    input.addEventListener('change', async () => {
      for (const f of [...input.files]) {
        if (list.length >= max) { PadelaToast.info(`You can add up to ${max} photo${max > 1 ? 's' : ''} here.`); break; }
        try { list.push(await process(f)); } catch (err) { PadelaToast.error(err.message); }
      }
      input.value = ''; draw();
    });
    draw();
    return { get: () => list.slice(), set: (v) => { list = v.slice(); draw(); } };
  }
  window.PadelaImages = { process, picker };
})();
