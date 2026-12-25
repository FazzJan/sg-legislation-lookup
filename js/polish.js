// Polish: aurora background, title emojis and shimmer, tab-change warp, count-up numbers, card spotlight.
// Visual only. Everything animates transform or opacity (compositor-friendly) or tiny text, and runs on
// requestAnimationFrame. All of it stays off when the device asks for reduced motion, and the aurora is
// hidden in the High contrast theme. If this file fails to load, the app works the same.
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const moving = () => !reduce.matches;

  /* ---------- Aurora: three soft colour fields drifting behind the page ---------- */
  function aurora() {
    if (document.querySelector('.aurora')) return;
    const a = document.createElement('div');
    a.className = 'aurora';
    a.setAttribute('aria-hidden', 'true');
    a.innerHTML = '<i></i><i></i><i></i>';
    document.body.prepend(a);
    // Pause the drift when the tab is hidden, so it costs nothing in the background.
    document.addEventListener('visibilitychange', () => a.classList.toggle('paused', document.hidden));
  }

  /* ---------- Large titles: a floating emoji and a light sweep on each visit ---------- */
  const EMOJI = { viewOffences: '⚖️', viewCharge: '📝', viewExhibits: '🧾', viewNpc: '📍', viewOsint: '🛰️' };
  function titles() {
    Object.entries(EMOJI).forEach(([id, e]) => {
      const h = document.querySelector(`#${id} .large-title h1`);
      if (!h || h.querySelector('.t-emoji')) return;
      const s = document.createElement('span');
      s.className = 't-emoji';
      s.setAttribute('aria-hidden', 'true');
      s.textContent = e;
      h.prepend(s);
      h.classList.add('t-shine');
    });
  }
  function shine(view) {
    const h = view && view.querySelector('.large-title h1');
    if (!h || !moving()) return;
    h.classList.remove('t-go');
    void h.offsetWidth; // restart the animation
    h.classList.add('t-go');
  }

  /* ---------- Warp: a quick starburst pulse when the tab changes ---------- */
  let lastView = null;
  function warp(x, y) {
    if (!moving()) return;
    const w = document.createElement('div');
    w.className = 'warp';
    w.setAttribute('aria-hidden', 'true');
    w.style.setProperty('--wx', `${x}px`);
    w.style.setProperty('--wy', `${y}px`);
    document.body.appendChild(w);
    w.addEventListener('animationend', () => w.remove(), { once: true });
    setTimeout(() => w.remove(), 900);
  }
  let tapX = innerWidth / 2, tapY = 120;
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.tab, .tabbar-item, [data-view]')) { tapX = e.clientX; tapY = e.clientY; }
  }, true);
  function onView() {
    const v = [...document.querySelectorAll('main.view')].find((m) => !m.hidden);
    if (!v || v === lastView) return;
    if (lastView) warp(tapX, tapY);
    lastView = v;
    shine(v);
  }

  /* ---------- Count-up: numbers in status lines roll to their new value ---------- */
  const COUNTERS = ['resultCount'];
  function countUp(el) {
    let from = null, raf = 0, self = false;
    const read = () => { const m = el.textContent.match(/\d[\d,]*/); return m ? { n: +m[0].replace(/,/g, ''), m } : null; };
    const obs = new MutationObserver(() => {
      if (self) return;
      const cur = read();
      if (!cur) { from = null; return; }
      const to = cur.n, start = from;
      from = to;
      if (start == null || start === to || !moving() || Math.abs(to - start) < 3) return;
      const text = el.textContent, i = cur.m.index, len = cur.m[0].length;
      const pre = text.slice(0, i), post = text.slice(i + len);
      const t0 = performance.now(), dur = Math.min(700, 250 + Math.abs(to - start));
      cancelAnimationFrame(raf);
      const step = (t) => {
        const p = Math.min(1, (t - t0) / dur), e = 1 - (1 - p) ** 3;
        const val = Math.round(start + (to - start) * e).toLocaleString('en-SG');
        if (el.textContent.slice(0, pre.length) !== pre) return; // the app rewrote it meanwhile
        self = true; el.textContent = pre + val + post; self = false;
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
    obs.observe(el, { childList: true, characterData: true, subtree: true });
  }

  /* ---------- Spotlight: a soft glow follows the pointer on cards (mouse only) ---------- */
  function spotlight() {
    let raf = 0, tgt = null, x = 0, y = 0;
    document.addEventListener('pointermove', (e) => {
      if (!fine.matches || !moving()) return;
      const g = e.target.closest('.group, .ex-card');
      if (tgt && tgt !== g) tgt.classList.remove('lit');
      tgt = g;
      if (!g) return;
      x = e.clientX; y = e.clientY;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (!tgt) return;
        const r = tgt.getBoundingClientRect();
        tgt.style.setProperty('--mx', `${x - r.left}px`);
        tgt.style.setProperty('--my', `${y - r.top}px`);
        tgt.classList.add('lit');
      });
    }, { passive: true });
    document.addEventListener('pointerleave', () => { if (tgt) tgt.classList.remove('lit'); }, true);
  }

  function init() {
    aurora();
    titles();
    COUNTERS.forEach((id) => { const el = document.getElementById(id); if (el) countUp(el); });
    spotlight();
    onView();
    window.addEventListener('hashchange', () => requestAnimationFrame(onView));
    window.addEventListener('popstate', () => requestAnimationFrame(onView));
    new MutationObserver(onView).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['hidden'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
