// Appearance Studio: layout, theme, animation level, icon style, font family and text size.
// - Everything is a data-attribute or a CSS variable on <html>; the stylesheet does the rest.
// - Text size scales the root rem (--fs), never CSS zoom, so geometry stays pixel-accurate.
// - "Classic" restores the original look in one tap and remembers the look you had, so it can be brought back.
// - Saved in localStorage; css/style.css and js/polish.js react to the 'hambalang:displaychange' event.
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (id) => document.getElementById(id);
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (_) {} },
  };
  const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const darkMq = window.matchMedia('(prefers-color-scheme: dark)');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------------------------------------------------------------- catalogue */
  const LAYOUTS = [
    ['split', 'Modern Split', 'Sticky search, list and detail side by side'],
    ['editorial', 'Atelier Editorial', 'Serif reading column with hairline rules'],
    ['compact', 'Compact Reference', 'Dense rows, the most on one screen'],
    ['omni', 'Omni-Hub', 'One smart box for sections, postcodes, IDs and phones'],
    ['classic', 'Classic Original', 'The layout you started with'],
  ];
  const MOTIONS = [
    ['lively', 'Lively', 'Springs, bursts and glow, all on the GPU'],
    ['medium', 'Medium', 'Soft slides and fades'],
    ['subtle', 'Subtle', 'Gentle fades only'],
    ['none', 'None', 'No motion at all'],
  ];
  const ICONS = [
    ['minimal', 'Minimal', 'Simple flat single-colour line icons'],
    ['emoji', 'Emoji', 'Playful emoji that move with the Animation level'],
    ['none', 'None', 'Type and monograms only'],
  ];
  // id, name, light bg, light accent, dark bg, dark accent, scheme used when Appearance is Auto
  const LUXURY = [
    ['luxury', 'Atelier Noir Gold', '#faf7f0', '#8a6510', '#0a0a0d', '#d4af37', 'dark'],
    ['ivory', 'Quiet Luxury Ivory', '#f8f5ee', '#8d5a2b', '#16130f', '#d6a26c', 'light'],
    ['swiss', 'Swiss Minimal', '#fafafa', '#0044cc', '#09090b', '#5e9bff', 'os'],
    ['emerald', 'Velvet Emerald', '#f1f6f3', '#0f5c43', '#071612', '#d6b872', 'dark'],
    ['porcelain', 'Porcelain Silk', '#faf7f8', '#9b5168', '#171014', '#df8ca5', 'light'],
    ['glass', 'Daylight Frost', '#eaf0f8', '#026aa2', '#09101c', '#56b4ff', 'light'],
    ['champagne', 'Champagne Frost', '#f6efe2', '#8f6a1d', '#14100a', '#d8b66a', 'light'],
  ];
  const CLASSIC = [
    ['default', 'Default', '#f2f2f7', '#0066dc', '#000000', '#2f95ff', 'os'],
    ['outlook', 'Outlook blue', '#faf9f8', '#0f6cbd', '#141414', '#479ef5', 'os'],
    ['navy', 'Navy', '#eef1f7', '#1d3f8c', '#070b16', '#7fa4f5', 'os'],
    ['forest', 'Forest', '#f1f5f2', '#1f7a4d', '#0b1410', '#4cc38a', 'os'],
    ['sepia', 'Sepia', '#f4ecd8', '#8f520f', '#1b1712', '#e0a15a', 'os'],
    ['contrast', 'High contrast', '#ffffff', '#0033cc', '#000000', '#66b3ff', 'os'],
  ];
  const PALETTES = [...LUXURY, ...CLASSIC];

  const SYS = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', 'Segoe UI', Roboto, system-ui, sans-serif";
  const FONT_GROUPS = [
    ['System', [['System', SYS]]],
    ['Modern sans', [
      ['Inter', "'Inter', system-ui, sans-serif"],
      ['Manrope', "'Manrope', system-ui, sans-serif"],
      ['Roboto', "'Roboto', system-ui, sans-serif"],
      ['Open Sans', "'Open Sans', system-ui, sans-serif"],
      ['Lato', "'Lato', system-ui, sans-serif"],
      ['Source Sans', "'Source Sans 3', system-ui, sans-serif"],
      ['IBM Plex', "'IBM Plex Sans', system-ui, sans-serif"],
      ['Nunito', "'Nunito', system-ui, sans-serif"],
    ]],
    ['Editorial serif', [
      ['Playfair', "'Playfair Display', Georgia, serif"],
      ['Cormorant', "'Cormorant Garamond', Georgia, serif"],
      ['Lora', "'Lora', Georgia, serif"],
      ['Merriweather', "'Merriweather', Georgia, serif"],
    ]],
    ['Architectural grotesk', [
      ['Space Grotesk', "'Space Grotesk', 'Helvetica Neue', Arial, sans-serif"],
      ['Helvetica Neue', "'Helvetica Neue', Helvetica, Arial, sans-serif"],
    ]],
    ['Monospace', [['JetBrains Mono', "'JetBrains Mono', ui-monospace, Menlo, monospace"]]],
    ['Accessible', [['Atkinson Hyperlegible', "'Atkinson Hyperlegible', system-ui, sans-serif"]]],
  ];
  const SIZES = [['S', 0.9], ['M', 1], ['L', 1.15], ['XL', 1.3]];
  const FS_MIN = 0.85, FS_MAX = 1.5;

  /* ---------------------------------------------------------------- state */
  const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const reduced = () => reduceMq.matches;
  const normIcons = (v) => (ICONS.some((x) => x[0] === v) ? v : 'minimal');
  const look = () => ({
    layout: root.dataset.layout || 'split',
    theme: root.dataset.theme || 'auto',
    palette: root.dataset.palette || 'default',
    motion: root.dataset.motion || 'lively',
    icons: normIcons(root.dataset.icons),
    font: norm(root.style.getPropertyValue('--sans')) || norm(SYS),
    fs: parseFloat(root.style.getPropertyValue('--fs')) || 1,
  });
  const DEFAULT_LOOK = () => ({ layout: 'split', theme: 'auto', palette: 'default', motion: reduced() ? 'none' : 'lively', icons: 'minimal', font: norm(SYS), fs: 1 });
  // Classic restores the original layout, colours, minimal line icons and motion. Text size, font and light/dark stay as the person set them.
  const CLASSIC_LOOK = () => ({ ...look(), layout: 'classic', palette: 'default', motion: reduced() ? 'none' : 'lively', icons: 'minimal' });
  const isClassic = (l = look()) => l.layout === 'classic' && l.palette === 'default' && l.icons === 'minimal';

  const clampFs = (v) => Math.round(Math.min(FS_MAX, Math.max(FS_MIN, v)) * 100) / 100;
  function put(l, persist) {
    const ic = normIcons(l.icons);
    root.dataset.layout = l.layout;
    root.dataset.motion = l.motion;
    root.dataset.icons = ic;
    if (l.theme === 'auto') delete root.dataset.theme; else root.dataset.theme = l.theme;
    if (l.palette === 'default') delete root.dataset.palette; else root.dataset.palette = l.palette;
    if (l.font === norm(SYS)) root.style.removeProperty('--sans'); else root.style.setProperty('--sans', l.font);
    root.style.setProperty('--fs', String(clampFs(l.fs)));
    if (!persist) return;
    store.set('legis-layout', l.layout);
    store.set('legis-motion', l.motion);
    store.set('legis-icons', ic);
    store.set('legis-theme', l.theme === 'auto' ? null : l.theme);
    store.set('legis-palette', l.palette === 'default' ? null : l.palette);
    store.set('legis-font', l.font === norm(SYS) ? null : l.font);
    store.set('legis-fs', clampFs(l.fs) === 1 ? null : String(clampFs(l.fs)));
    store.set('legis-zoom', null); // retired: the old CSS-zoom setting
  }

  /* ---------------------------------------------------------------- building the sheet */
  function wire(id) {
    const line = 'stroke="currentColor" stroke-width="1.4" fill="none" stroke-linecap="round"';
    const body = {
      split: '<rect x="3" y="3" width="30" height="3.4" rx="1.7" fill="currentColor" opacity=".55"/><rect x="3" y="9" width="12" height="14" rx="2" ' + line + '/><rect x="18" y="9" width="15" height="14" rx="2" fill="currentColor" opacity=".22"/>',
      editorial: '<path d="M11 5h14M14 9.5h8M9 13.5h18M9 17h18M9 20.5h18" ' + line + '/><path d="M9 23.5h18" stroke="currentColor" stroke-width="2" opacity=".5" stroke-linecap="round"/>',
      compact: '<path d="M3 4.5h30M3 8.5h30M3 12.5h30M3 16.5h30M3 20.5h30" ' + line + ' stroke-width="1.8"/><rect x="21" y="3" width="12" height="19" rx="1.5" fill="currentColor" opacity=".2"/>',
      omni: '<rect x="3" y="3" width="30" height="7" rx="3.5" fill="currentColor" opacity=".5"/><rect x="3" y="13" width="30" height="3.4" rx="1.7" ' + line + '/><rect x="3" y="19" width="30" height="3.4" rx="1.7" ' + line + '/>',
      classic: '<rect x="3" y="3" width="30" height="4" rx="2" ' + line + '/><rect x="3" y="9.5" width="30" height="5.5" rx="2.5" fill="currentColor" opacity=".28"/><rect x="3" y="17" width="30" height="5.5" rx="2.5" fill="currentColor" opacity=".18"/>',
    }[id];
    return `<svg viewBox="0 0 36 26" width="36" height="26" aria-hidden="true">${body}</svg>`;
  }
  function build() {
    $('layoutGrid').innerHTML = LAYOUTS.map(([id, name]) =>
      `<button type="button" class="layout-btn" data-layout-val="${id}" aria-pressed="false">${wire(id)}<span>${esc(name)}</span></button>`).join('');
    $('motionSeg').innerHTML = MOTIONS.map(([id, name]) => `<button type="button" data-motion-val="${id}" aria-pressed="false">${esc(name)}</button>`).join('');
    $('iconSeg').innerHTML = ICONS.map(([id, name]) => `<button type="button" data-icons-val="${id}" aria-pressed="false">${esc(name)}</button>`).join('');
    const sw = ([id, name, lb, la, db, da]) => `<button type="button" class="swatch-btn" data-palette-val="${id}" aria-pressed="false" aria-label="${esc(name)}" data-c="${lb}|${la}|${db}|${da}">
      <span class="swatch-bar"><span class="swatch-dot"></span></span><span class="swatch-name">${esc(name)}</span></button>`;
    $('luxurySwatches').innerHTML = LUXURY.map(sw).join('');
    $('classicSwatches').innerHTML = CLASSIC.map(sw).join('');
    $('sizePills').innerHTML = SIZES.map(([n, v]) => `<button type="button" class="size-pill" data-fs-val="${v}" aria-pressed="false">${n}</button>`).join('');
    $('fontGrid').innerHTML = FONT_GROUPS.map(([g, fonts]) =>
      `<span class="font-group">${esc(g)}</span>${fonts.map(([n, st]) =>
        `<button type="button" class="font-pill" data-font-val="${esc(norm(st))}" style="font-family:${esc(st)}" aria-pressed="false">${esc(n)}</button>`).join('')}`).join('');
  }

  /* ---------------------------------------------------------------- syncing the controls and the browser chrome */
  function schemeFor(p) {
    const t = root.dataset.theme;
    if (t === 'light' || t === 'dark') return t;
    const pref = (PALETTES.find((x) => x[0] === p) || [])[6];
    if (pref === 'light' || pref === 'dark') return pref;
    return darkMq.matches ? 'dark' : 'light';
  }
  function paintSwatches() {
    document.querySelectorAll('.swatch-btn').forEach((b) => {
      const [lb, la, db, da] = b.dataset.c.split('|');
      const dark = schemeFor(b.dataset.paletteVal) === 'dark';
      b.querySelector('.swatch-bar').style.background = dark ? db : lb;
      b.querySelector('.swatch-dot').style.background = dark ? da : la;
    });
  }
  function syncThemeColor() {
    const metas = document.querySelectorAll('meta[name="theme-color"]');
    metas.forEach((m) => { if (!m.dataset.orig) m.dataset.orig = m.getAttribute('content'); });
    const bg = root.dataset.palette ? getComputedStyle(root).getPropertyValue('--bg').trim() : '';
    metas.forEach((m) => m.setAttribute('content', bg || m.dataset.orig));
  }
  const press = (sel, attr, val) => document.querySelectorAll(sel).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[attr] === String(val))));
  const hint = (id, list, val) => { const e = $(id); const it = list.find((x) => x[0] === val); if (e && it) e.textContent = it[2]; };

  function sync() {
    const l = look();
    press('[data-layout-val]', 'layoutVal', l.layout);
    press('[data-motion-val]', 'motionVal', l.motion);
    press('[data-icons-val]', 'iconsVal', l.icons);
    press('[data-theme-val]', 'themeVal', l.theme);
    press('[data-palette-val]', 'paletteVal', l.palette);
    press('[data-font-val]', 'fontVal', l.font);
    document.querySelectorAll('[data-fs-val]').forEach((b) => b.setAttribute('aria-pressed', String(Math.abs(parseFloat(b.dataset.fsVal) - l.fs) < 0.004)));
    hint('layoutHint', LAYOUTS, l.layout); hint('motionHint', MOTIONS, l.motion); hint('iconHint', ICONS, l.icons);
    $('zoomVal').textContent = `${Math.round(l.fs * 100)}%`;
    $('fsRange').value = String(Math.round(l.fs * 100));
    $('zoomOut').disabled = l.fs <= FS_MIN + 0.001;
    $('zoomIn').disabled = l.fs >= FS_MAX - 0.001;
    paintSwatches();
    syncThemeColor();

    const snap = store.get('legis-mylook');
    const btn = $('classicBtn');
    if (!isClassic(l)) {
      btn.textContent = 'Restore Classic';
      $('classicTitle').textContent = 'Classic UI';
      $('classicHint').textContent = 'The original look, one tap away. Keeps your text size and font.';
    } else if (snap) {
      btn.textContent = 'Back to my look';
      $('classicTitle').textContent = 'Classic UI is on';
      $('classicHint').textContent = 'Tap to return to the look you had before.';
    } else {
      btn.textContent = 'Try the new look';
      $('classicTitle').textContent = 'Classic UI is on';
      $('classicHint').textContent = 'Switch to the new default whenever you like.';
    }
  }
  const announce = () => window.dispatchEvent(new CustomEvent('hambalang:displaychange', { detail: look() }));
  function commit(l, persist = true) {
    put(l, persist);
    if (store.get('legis-icons') === 'realistic') store.set('legis-icons', 'minimal');
    sync();
    announce();
  }
  const change = (patch) => commit({ ...look(), ...patch });

  /* ---------------------------------------------------------------- Classic: one-tap revert */
  function classicToggle() {
    const l = look();
    if (!isClassic(l)) {
      store.set('legis-mylook', JSON.stringify(l));
      commit(CLASSIC_LOOK());
      return;
    }
    let back = null;
    try { back = JSON.parse(store.get('legis-mylook') || 'null'); } catch (_) { /* fall through to the default look */ }
    store.set('legis-mylook', null);
    commit(back && LAYOUTS.some((x) => x[0] === back.layout) ? { ...DEFAULT_LOOK(), ...back } : DEFAULT_LOOK());
  }
  function resetAll() {
    commit(DEFAULT_LOOK(), false);
    ['legis-layout', 'legis-motion', 'legis-icons', 'legis-theme', 'legis-palette', 'legis-font', 'legis-fs', 'legis-zoom', 'legis-mylook'].forEach((k) => store.set(k, null));
    sync();
  }

  /* ---------------------------------------------------------------- sheet open / close */
  let lastFocus = null;
  let closeTimer = 0;
  const sheet = () => $('settingsSheet');
  const phone = () => window.matchMedia('(max-width: 700px)').matches;
  function openSheet() {
    clearTimeout(closeTimer);
    lastFocus = document.activeElement;
    $('settingsBackdrop').hidden = false;
    sheet().hidden = false;
    $('settingsBtn').setAttribute('aria-expanded', 'true');
    if (phone()) document.body.classList.add('sheet-open');
    void sheet().offsetWidth; // let the browser see the closed state first, so the open transition runs
    $('settingsBackdrop').classList.add('open');
    sheet().classList.add('open');
    sync();
    const s = $('settingsClose');
    if (s) s.focus({ preventScroll: true });
  }
  function closeSheet() {
    if (sheet().hidden) return;
    $('settingsBackdrop').classList.remove('open');
    sheet().classList.remove('open');
    $('settingsBtn').setAttribute('aria-expanded', 'false');
    document.body.classList.remove('sheet-open');
    const fin = () => { sheet().hidden = true; $('settingsBackdrop').hidden = true; };
    if (root.dataset.motion === 'none') fin(); else closeTimer = setTimeout(fin, 340);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  /* ---------------------------------------------------------------- wiring */
  function init() {
    if (!$('settingsSheet')) return;
    build();

    $('settingsBtn').addEventListener('click', () => (sheet().hidden ? openSheet() : closeSheet()));
    $('settingsClose').addEventListener('click', closeSheet);
    $('settingsBackdrop').addEventListener('click', closeSheet);
    document.addEventListener('keydown', (e) => {
      if (sheet().hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); closeSheet(); return; }
      if (e.key !== 'Tab') return;
      const f = [...sheet().querySelectorAll('button:not([disabled]), input, [tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    sheet().addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const d = b.dataset;
      if (d.layoutVal) change({ layout: d.layoutVal });
      else if (d.motionVal) change({ motion: d.motionVal });
      else if (d.iconsVal) change({ icons: d.iconsVal });
      else if (d.themeVal) change({ theme: d.themeVal });
      else if (d.paletteVal) change({ palette: d.paletteVal });
      else if (d.fontVal) change({ font: d.fontVal });
      else if (d.fsVal) change({ fs: parseFloat(d.fsVal) });
      else if (b.id === 'classicBtn') classicToggle();
      else if (b.id === 'resetDisplay') resetAll();
      else if (b.id === 'zoomOut') change({ fs: look().fs - 0.05 });
      else if (b.id === 'zoomIn') change({ fs: look().fs + 0.05 });
    });
    // Dragging the slider rescales the text live; one frame at a time keeps it smooth.
    let raf = 0;
    $('fsRange').addEventListener('input', (e) => {
      const v = +e.target.value / 100;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => change({ fs: v }));
    });

    // The OS can switch dark mode or reduced motion while the page is open.
    const onOs = () => { paintSwatches(); syncThemeColor(); };
    try { darkMq.addEventListener('change', onOs); } catch (_) { /* older Safari */ }
    try {
      reduceMq.addEventListener('change', () => {
        if (!store.get('legis-motion')) { root.dataset.motion = reduced() ? 'none' : 'lively'; sync(); announce(); }
      });
    } catch (_) { /* older Safari */ }

    // ?classic in the address opens the original look straight away (handy as a bookmark).
    try {
      const u = new URL(location.href);
      if (u.searchParams.has('classic')) {
        if (!isClassic()) { store.set('legis-mylook', JSON.stringify(look())); commit(CLASSIC_LOOK()); }
        u.searchParams.delete('classic');
        history.replaceState(null, '', u.pathname + u.search + u.hash);
      }
    } catch (_) { /* file:// or odd URL */ }

    if (store.get('legis-icons') === 'realistic') store.set('legis-icons', 'minimal');
    sync();
    announce();
  }
  window.HambalangDisplay = { look, classic: classicToggle, open: openSheet, close: closeSheet };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
