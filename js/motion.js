// Motion: 60fps GPU-composited micro-interactions (transform & opacity only).
// Respects all 4 Animation levels: lively | medium | subtle | none (+ prefers-reduced-motion).
(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (id) => document.getElementById(id);

  const level = () => {
    const m = root.dataset.motion;
    if (m === 'lively' || m === 'medium' || m === 'subtle' || m === 'none') return m;
    return reduce.matches ? 'none' : 'lively';
  };
  const canAnimate = () => typeof Element.prototype.animate === 'function' && level() !== 'none';

  /* ---------- Copy confirmation across Offences, Charge, Property & OSINT ---------- */
  const COPY_SELECTOR = '#cCopy, #cCopySample, [data-ex], #copyLink, #exCopyAll, #rCopy, [data-act="copy"], [data-copy]';

  const sourceOf = (btn) => {
    if (btn.id === 'cCopy') return $('cOut');
    if (btn.id === 'cCopySample') return $('cSample');
    if (btn.dataset.ex != null) return $(`cEx${btn.dataset.ex}`);
    if (btn.id === 'rCopy') return $('rOut');
    if (btn.id === 'exCopyAll') return $('exList');
    if (btn.dataset.act === 'copy') {
      const card = btn.closest('.ex-card');
      return card ? card.querySelector('.ex-desc') : null;
    }
    if (btn.dataset.copy != null) return btn.closest('.osint-card') || btn;
    return null;
  };

  let lastCopy = null;
  try {
    const cb = navigator.clipboard;
    if (cb && cb.writeText) {
      const orig = cb.writeText.bind(cb);
      cb.writeText = (t) => { lastCopy = orig(t); return lastCopy; };
    }
  } catch (_) {}

  function landed(btn, withBurst) {
    btn.classList.remove('m-gulp', 'm-done');
    void btn.offsetWidth;
    if (level() === 'lively') btn.classList.add('m-gulp');
    btn.classList.add('m-done');
    if (withBurst && level() === 'lively') burst(btn);
    clearTimeout(btn._mt);
    btn._mt = setTimeout(() => btn.classList.remove('m-done', 'm-gulp'), 1050);
  }

  function shake(btn) {
    if (!canAnimate()) return;
    btn.animate([
      { transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' },
      { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' },
    ], { duration: 360, easing: 'ease-out' });
  }

  function burst(btn) {
    const b = btn.getBoundingClientRect();
    const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    for (let i = 0; i < 7; i++) {
      const d = document.createElement('div');
      d.className = 'm-burst';
      document.body.appendChild(d);
      const ang = (Math.PI * 2 * i) / 7 + Math.random() * 0.35;
      const dist = 22 + Math.random() * 14;
      const x = cx - 2.5, y = cy - 2.5;
      d.animate([
        { transform: `translate3d(${x}px, ${y}px, 0) scale(1)`, opacity: 1 },
        { transform: `translate3d(${x + Math.cos(ang) * dist}px, ${y + Math.sin(ang) * dist}px, 0) scale(0.2)`, opacity: 0 },
      ], { duration: 460, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }).onfinish = () => d.remove();
    }
  }

  function flyInto(btn, from, copied) {
    const ml = level();
    const done = () => (copied ? Promise.resolve(copied) : Promise.resolve()).then(
      () => landed(btn, ml === 'lively'),
      () => shake(btn),
    );
    if (ml !== 'lively') {
      done();
      return;
    }
    const b = btn.getBoundingClientRect();
    const f = from ? from.getBoundingClientRect() : b;
    const top = Math.max(f.top, 0), bottom = Math.min(f.bottom, window.innerHeight);
    const sx = f.left + f.width / 2 - 21;
    const sy = (from && bottom > top ? (top + bottom) / 2 : b.top - 80) - 25;
    const ex = b.left + b.width / 2 - 21;
    const ey = b.top + b.height / 2 - 25;
    const card = document.createElement('div');
    card.className = 'm-flyer';
    document.body.appendChild(card);
    const lift = Math.min(100, Math.abs(ey - sy) * 0.45 + 34);
    const pts = 12;
    const frames = [];
    for (let i = 0; i <= pts; i++) {
      const t = i / pts;
      const x = sx + (ex - sx) * t;
      const y = sy + (ey - sy) * t - lift * 4 * t * (1 - t);
      const s = 1 - 0.72 * t * t;
      const r = -7 + 22 * t;
      frames.push({
        transform: `translate3d(${x}px, ${y}px, 0) rotate(${r}deg) scale(${s})`,
        opacity: t < 0.85 ? 1 : 1 - (t - 0.85) / 0.15,
      });
    }
    frames[0].transform = `translate3d(${sx}px, ${sy + 8}px, 0) scale(0.62)`;
    frames[0].opacity = 0;
    const a = card.animate(frames, { duration: 540, easing: 'cubic-bezier(0.45, 0, 0.25, 1)', fill: 'forwards' });
    a.onfinish = () => {
      card.remove();
      done();
    };
  }

  document.addEventListener('click', (e) => {
    const ml = level();
    if (ml === 'none' || typeof Element.prototype.animate !== 'function') return;
    const btn = e.target.closest(COPY_SELECTOR);
    if (!btn) return;
    // Allow click handler on the button to invoke clipboard.writeText first.
    queueMicrotask(() => {
      flyInto(btn, sourceOf(btn), lastCopy);
      lastCopy = null;
    });
  });

  /* ---------- Lists: GPU-composited staggered slide-in (lively) or soft fade (medium) ---------- */
  const keyOf = (row) => row.textContent.replace(/\s+/g, ' ').trim();
  function watchList(list) {
    if (!list) return;
    let seen = new Set();
    new MutationObserver(() => {
      const rows = [...list.querySelectorAll(':scope > .row')];
      const now = new Set(rows.map(keyOf));
      const ml = level();
      if ((ml === 'lively' || ml === 'medium') && typeof Element.prototype.animate === 'function') {
        let n = 0;
        rows.forEach((row) => {
          if (seen.has(keyOf(row))) return;
          const idx = n++;
          if (idx > 14) return;
          const delay = ml === 'lively' ? Math.min(idx, 10) * 24 : 0;
          const dy = ml === 'lively' ? 9 : 4;
          row.animate([
            { opacity: 0, transform: `translate3d(0, ${dy}px, 0)` },
            { opacity: 1, transform: 'none' },
          ], { duration: ml === 'lively' ? 300 : 210, delay, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' });
        });
      }
      seen = now;
    }).observe(list, { childList: true });
  }

  /* ---------- Charge draft: quick opacity refresh when toggles rewrite it ---------- */
  function watchRefresh(el) {
    if (!el) return;
    new MutationObserver(() => {
      const ml = level();
      if (ml !== 'lively' && ml !== 'medium') return;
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
