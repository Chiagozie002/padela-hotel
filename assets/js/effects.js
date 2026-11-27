/* ==========================================================================
   effects.js — celebration effects for the booking success page.
     PadelaFX.confetti()          one-off burst of confetti (cleans itself up)
     PadelaFX.particles(element)  floating green particles behind content;
                                  returns a stop() function
   Both do nothing when the visitor prefers reduced motion.
   ========================================================================== */
(function () {
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLORS = ['#00C853', '#39F578', '#B8FFCE', '#FFFFFF', '#FFD479', '#0B3D27'];

  /* ---- Confetti ------------------------------------------------------------- */
  function confetti() {
    if (reduced()) return;
    const cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2500';
    document.body.appendChild(cv);
    const ctx = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
    const W = (cv.width = innerWidth * dpr), H = (cv.height = innerHeight * dpr);
    const pieces = [];
    // Two cannons from the lower corners plus a light shower from the top
    const spawn = (x, y, angle, spread, power, n) => {
      for (let i = 0; i < n; i++) {
        const a = angle + (Math.random() - 0.5) * spread, v = power * (0.55 + Math.random() * 0.6);
        pieces.push({
          x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.35,
          w: (6 + Math.random() * 7) * dpr, h: (3 + Math.random() * 5) * dpr, color: COLORS[(Math.random() * COLORS.length) | 0],
          round: Math.random() < 0.25, wobble: Math.random() * 6.28,
        });
      }
    };
    const small = innerWidth < 600, n = small ? 55 : 90, power = (small ? 17 : 24) * dpr;
    spawn(0, H, -1.15, 0.7, power, n);
    spawn(W, H, -Math.PI + 1.15, 0.7, power, n);
    let t0 = performance.now(), shower = 0;
    (function frame(now) {
      const t = now - t0;
      if (t < 1800 && Math.random() < 0.5) { shower++; spawn(Math.random() * W, -10, Math.PI / 2, 0.5, 3 * dpr, 2); }
      ctx.clearRect(0, 0, W, H);
      for (let i = pieces.length - 1; i >= 0; i--) {
        const p = pieces[i];
        p.vy += 0.32 * dpr; p.vx *= 0.985; p.vy *= 0.985;       // gravity + air drag
        p.x += p.vx + Math.sin((p.wobble += 0.08)) * 0.8 * dpr; p.y += p.vy; p.rot += p.vr;
        if (p.y > H + 30) { pieces.splice(i, 1); continue; }
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
        if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.h, 0, 6.28); ctx.fill(); } else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (pieces.length || t < 1800) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }

  /* ---- Floating particles ---------------------------------------------------- */
  function particles(host) {
    if (reduced()) return () => {};
    const cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    host.prepend(cv);
    const ctx = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
    let W, H, list = [], raf, running = true;
    const make = (anywhere) => ({
      x: Math.random() * W, y: anywhere ? Math.random() * H : H + 20 * dpr, r: (1.5 + Math.random() * 4.5) * dpr,
      vy: (0.15 + Math.random() * 0.45) * dpr, sway: Math.random() * 6.28, a: 0.2 + Math.random() * 0.5,
    });
    const resize = () => {
      W = cv.width = host.clientWidth * dpr; H = cv.height = host.clientHeight * dpr;
      list = Array.from({ length: host.clientWidth < 600 ? 22 : 44 }, () => make(true));
    };
    resize(); addEventListener('resize', resize);
    (function frame() {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      list.forEach((p, i) => {
        p.y -= p.vy; p.sway += 0.012; p.x += Math.sin(p.sway) * 0.4 * dpr;
        if (p.y < -20) list[i] = make(false);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3);
        g.addColorStop(0, `rgba(57,245,120,${p.a})`); g.addColorStop(1, 'rgba(57,245,120,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3, 0, 6.28); ctx.fill();
      });
      raf = requestAnimationFrame(frame);
    })();
    // Pause while the tab is hidden to save battery
    const vis = () => { if (document.hidden) { running = false; cancelAnimationFrame(raf); } else if (!running) { running = true; frame(); } };
    document.addEventListener('visibilitychange', vis);
    return () => { running = false; cancelAnimationFrame(raf); removeEventListener('resize', resize); document.removeEventListener('visibilitychange', vis); cv.remove(); };
  }

  window.PadelaFX = { confetti, particles };
})();
