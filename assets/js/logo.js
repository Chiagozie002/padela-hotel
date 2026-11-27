/* logo.js — inline SVG logo used by the admin and authentication pages. */
window.PadelaLogo = function (cls = '') {
  return `<svg class="brand-svg ${cls}" viewBox="0 0 190 48" role="img" aria-label="Padela Hotel">
    <path class="roof" d="M6 21 24 6l18 15" fill="none" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path class="leaf" d="M31 14c4-1 7 1 8 4-4 1-7-1-8-4z"/>
    <path class="p-ink" d="M17 42V24h9.5a6.5 6.5 0 0 1 0 13H17" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <text class="word" x="54" y="29" font-size="22">Padela</text><text class="sub" x="54" y="43" font-size="10.5">HOTEL</text></svg>`;
};
