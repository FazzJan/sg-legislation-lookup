// Motion: small, GPU-friendly animations (transform and opacity only).
// Nothing here changes what the app does; if this file fails to load, the app works the same.
// Turned off when the device asks for reduced motion.
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const on = () => !reduce.matches && typeof Element.prototype.animate === 'function';
  const $ = (id) => document.getElementById(id);

  /* ---------- Copy: the charge flies into the button like a card into a bag ---------- */
  // Button id (or data-ex) → the element whose text it copies.
  const sourceOf = (btn) => {
    if (btn.id === 'cCopy') return $('cOut');
    if (btn.id === 'cCopySample') return $('cSample');
    if (btn.dataset.ex != null) return $(`cEx${btn.dataset.ex}`);
    return null;
  };

  // Remember the app's last clipboard write, so the tick only shows if the copy worked.
  let lastCopy = null;
  try {
    const cb = navigator.clipboard;
    if (cb && cb.writeText) {
      const orig = cb.writeText.bind(cb);
      cb.writeText = (t) => { lastCopy = orig(t); return lastCopy; };
    }
  } catch (_) {}

  function flyInto(btn, from, copied) {
    const b = btn.getBoundingClientRect();
    const f = from ? from.getBoundingClientRect() : b;
    // Start from the middle of the visible part of the text box (or just above the button).
    const top = Math.max(f.top, 0), bottom = Math.min(f.bottom, window.innerHeight);
    const sx = f.left + f.width / 2 - 22;
    const sy = (from && bottom > top ? (top + bottom) / 2 : b.top - 90) - 27;
    const ex = b.left + b.width / 2 - 22;
    const ey = b.top + b.height / 2 - 27;
    const card = document.createElement('div');
    card.className = 'm-flyer';
    document.body.appendChild(card);
    // An arc: up first, then down into the button, shrinking and tilting as it goes.
    const lift = Math.min(120, Math.abs(ey - sy) * 0.5 + 40);
    const pts = 12;
    const frames = [];
    for (let i = 0; i <= pts; i++) {
      const t = i / pts;
      const x = sx + (ex - sx) * t;
      const y = sy + (ey - sy) * t - lift * 4 * t * (1 - t);
      const s = 1 - 0.75 * t * t;
      const r = -8 + 26 * t;
      frames.push({ transform: `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})`, opacity: t < 0.85 ? 1 : 1 - (t - 0.85) / 0.15 });
    }
    frames[0].transform = `translate(${sx}px, ${sy + 8}px) scale(.6)`;
    frames[0].opacity = 0;
    const a = card.animate(frames, { duration: 620, easing: 'cubic-bezier(.45, 0, .25, 1)', fill: 'forwards' });
    a.onfinish = () => {
      card.remove();
      (copied ? Promise.resolve(copied) : Promise.reject()).then(() => landed(btn), () => shake(btn));
    };
  }

  function landed(btn) {
    btn.classList.remove('m-gulp');
    void btn.offsetWidth; // restart the animation if pressed twice
    btn.classList.add('m-gulp', 'm-done');
    burst(btn);
    clearTimeout(btn._mt);
    btn._mt = setTimeout(() => btn.classList.remove('m-done', 'm-gulp'), 1100);
  }

  function shake(btn) {
    btn.animate([
      { transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' },
      { transform: 'translateX(-4px)' }, { transform: 'translateX(2px)' }, { transform: 'translateX(0)' },
    ], { duration: 420, easing: 'ease-out' });
  }

  // A few dots pop out of the button when the card lands.
  function burst(btn) {
    const b = btn.getBoundingClientRect();
    const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    for (let i = 0; i < 8; i++) {
      const d = document.createElement('div');
      d.className = 'm-burst';
      document.body.appendChild(d);
      const ang = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
      const dist = 26 + Math.random() * 18;
      const x = cx - 3, y = cy - 3;
      d.animate([
        { transform: `translate(${x}px, ${y}px) scale(1)`, opacity: 1 },
        { transform: `translate(${x + Math.cos(ang) * dist}px, ${y + Math.sin(ang) * dist}px) scale(.2)`, opacity: 0 },
      ], { duration: 520, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'forwards' }).onfinish = () => d.remove();
    }
  }

  document.addEventListener('click', (e) => {
    if (!on()) return;
    const btn = e.target.closest('#cCopy, #cCopySample, [data-ex], #copyLink');
    if (!btn) return;
    flyInto(btn, sourceOf(btn), lastCopy);
    lastCopy = null;
  });

  /* ---------- Lists: new result rows slide in; rows already shown stay put ---------- */
  const keyOf = (row) => row.textContent.replace(/\s+/g, ' ').trim();
  function watchList(list) {
    if (!list) return;
    let seen = new Set();
    new MutationObserver(() => {
      const rows = [...list.querySelectorAll(':scope > .row')];
      const now = new Set(rows.map(keyOf));
      if (on()) {
        let n = 0;
        rows.forEach((row) => {
          if (seen.has(keyOf(row))) return;
          const delay = Math.min(n++, 10) * 28;
          row.animate([
            { opacity: 0, transform: 'translateY(10px)' },
            { opacity: 1, transform: 'none' },
          ], { duration: 340, delay, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards' });
        });
      }
      seen = now;
    }).observe(list, { childList: true });
  }

  /* ---------- Charge draft: a quick refresh when a toggle rewrites it ---------- */
  function watchRefresh(el) {
    if (!el) return;
    new MutationObserver(() => {
      if (!on()) return;
      el.classList.remove('m-refresh');
      void el.offsetWidth;
      el.classList.add('m-refresh');
    }).observe(el, { childList: true });
  }

  const init = () => {
    watchList($('results'));
    watchList($('cResults'));
    watchRefresh($('cOut'));
    watchRefresh($('cSample'));
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
