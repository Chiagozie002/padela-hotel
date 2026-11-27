/* ==========================================================================
   common.js — behaviour shared by every public page:
   preloader and scroll-reveal.
   ========================================================================== */
(function () {
  // --- Preloader: hide when the page has loaded (never wait longer than 1.4s) --
  const pre = document.getElementById('preloader');
  const hidePre = () => pre && pre.classList.add('done');
  window.addEventListener('load', () => setTimeout(hidePre, 350));
  setTimeout(hidePre, 1400);

  // --- Scroll reveal ------------------------------------------------------------
  // Call PadelaUI.reveal() again after injecting new .reveal elements.
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('visible'); io.unobserve(en.target); } });
  }, { threshold: 0.12 }) : null;

  window.PadelaUI = {
    reveal(root = document) {
      root.querySelectorAll('.reveal:not(.visible)').forEach((el) => (io ? io.observe(el) : el.classList.add('visible')));
    },
  };
  PadelaUI.reveal();
})();
