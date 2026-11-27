/* ==========================================================================
   theme.js — dark / light theme.
   Loaded in <head> (no defer) so the saved theme is applied BEFORE the page
   paints, which prevents a flash of the wrong theme.
   ========================================================================== */
(function () {
  const KEY = 'padela-theme';

  // --- 1. Apply the saved theme immediately ---------------------------------
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* storage blocked */ }
  document.documentElement.setAttribute('data-bs-theme', saved === 'dark' ? 'dark' : 'light');

  // --- 2. Public helpers -----------------------------------------------------
  function current() { return document.documentElement.getAttribute('data-bs-theme'); }

  // Lightbulb icon = light mode, moon icon = dark mode
  function syncButtons() {
    const isDark = current() === 'dark';
    document.querySelectorAll('.theme-toggle').forEach((btn) => {
      btn.innerHTML = isDark ? '<i class="fa-solid fa-moon"></i>' : '<i class="fa-solid fa-lightbulb"></i>';
      btn.setAttribute('aria-label', isDark ? 'Dark theme on. Switch to light theme' : 'Light theme on. Switch to dark theme');
    });
  }

  function toggle() {
    const next = current() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-bs-theme', next);
    try { localStorage.setItem(KEY, next); } catch (e) { /* ignore */ }
    syncButtons();
  }

  // Event delegation so buttons added later (navbar, offcanvas) also work
  document.addEventListener('click', (e) => { if (e.target.closest('.theme-toggle')) toggle(); });

  window.PadelaTheme = { toggle, syncButtons, current };
})();
