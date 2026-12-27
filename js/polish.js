// Polish & Bespoke Icon System (Hambalang)
// - Bespoke realistic multi-stop-gradient metallic/enamel SVGs (refined, non-cartoonish)
// - Lively animated emojis, crisp 1.8px minimal SVGs, and clean typographic monograms
// - Zero-lag by default: heavy 70vmax aurora & 160vmax warp ONLY opt-in under Classic + Lively
(() => {
  const root = document.documentElement;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');

  const motionLevel = () => {
    const m = root.dataset.motion;
    if (m === 'lively' || m === 'medium' || m === 'subtle' || m === 'none') return m;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'none' : 'lively';
  };
  const iconMode = () => root.dataset.icons || 'realistic';
  const isClassic = () => root.dataset.layout === 'classic';

  /* ---------- Bespoke Dimensional Realistic SVGs (metallic/enamel shaded, non-cartoonish) ---------- */
  let uid = 0;
  const gid = (p) => `hbg_${p}_${++uid}`;

  function realisticViewIcon(view, size = 24) {
    const a = gid('a'), b = gid('b'), c = gid('c');
    if (view === 'offences' || view === 'brand') {
      // Brushed champagne-gold & slate precision balance scale medallion
      return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">
        <defs>
          <linearGradient id="${a}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f6e3a8"/><stop offset="52%" stop-color="#d4af37"/><stop offset="100%" stop-color="#8c6718"/></linearGradient>
          <linearGradient id="${b}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#334155"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
          <linearGradient id="${c}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.45"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
        </defs>
        <rect x="2" y="2" width="20" height="20" rx="6" fill="url(#${b})"/>
        <rect x="2.5" y="2.5" width="19" height="9" rx="5.5" fill="url(#${c})"/>
        <path d="M12 5.5v12M8 18h8M6.5 8.5h11" stroke="url(#${a})" stroke-width="1.65" stroke-linecap="round"/>
        <path d="M6.5 8.5 4.8 13a2.2 2.2 0 0 0 3.4 0l-1.7-4.5Zm11 0L15.8 13a2.2 2.2 0 0 0 3.4 0l-1.7-4.5Z" fill="url(#${a})" opacity="0.92"/>
        <circle cx="12" cy="5.5" r="1.35" fill="#fff7d6"/>
      </svg>`;
    }
    if (view === 'charge') {
      // Ivory-enamel legal folio with sapphire seal ribbon
      return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">
        <defs>
          <linearGradient id="${a}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f8fafc"/><stop offset="100%" stop-color="#cbd5e1"/></linearGradient>
          <linearGradient id="${b}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#60a5fa"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient>
          <linearGradient id="${c}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.7"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
        </defs>
        <path d="M6 3h8.5L19 7.5V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" fill="url(#${a})" stroke="#64748b" stroke-width="0.6"/>
        <path d="M14.5 3V7.5H19" fill="#94a3b8" opacity="0.45"/>
        <rect x="6.8" y="9.5" width="9.4" height="1.5" rx="0.75" fill="url(#${b})"/>
        <rect x="6.8" y="12.8" width="7.8" height="1.5" rx="0.75" fill="#475569"/>
        <rect x="6.8" y="16" width="5.2" height="1.5" rx="0.75" fill="#64748b"/>
        <circle cx="16.5" cy="16.5" r="2.6" fill="url(#${b})"/>
        <path d="M15.4 16.5l.8.8 1.5-1.5" stroke="#fff" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      </svg>`;
    }
    if (view === 'exhibits') {
      // Burnished bronze & charcoal evidence vault cube
      return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">
        <defs>
          <linearGradient id="${a}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f3d299"/><stop offset="100%" stop-color="#b47b35"/></linearGradient>
          <linearGradient id="${b}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#a86e2b"/><stop offset="100%" stop-color="#6b4214"/></linearGradient>
          <linearGradient id="${c}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#d49b54"/><stop offset="100%" stop-color="#8b581e"/></linearGradient>
        </defs>
        <path d="M12 3 20.5 7.4 12 11.8 3.5 7.4 12 3Z" fill="url(#${a})"/>
        <path d="M3.5 7.4 12 11.8v9.2L3.5 16.6V7.4Z" fill="url(#${c})"/>
        <path d="M20.5 7.4 12 11.8v9.2l8.5-4.4V7.4Z" fill="url(#${b})"/>
        <path d="M7.8 5.2 16.2 9.6" stroke="#fff8eb" stroke-width="1.4" stroke-linecap="round" opacity="0.8"/>
      </svg>`;
    }
    if (view === 'npc') {
      // Glossy crimson-enamel & pearl precision compass pin
      return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">
        <defs>
          <linearGradient id="${a}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fb7185"/><stop offset="55%" stop-color="#dc2626"/><stop offset="100%" stop-color="#881337"/></linearGradient>
          <radialGradient id="${b}" cx="35%" cy="30%" r="65%"><stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#cbd5e1"/></radialGradient>
        </defs>
        <path d="M12 21.2s6.8-6 6.8-11.2a6.8 6.8 0 1 0-13.6 0c0 5.2 6.8 11.2 6.8 11.2Z" fill="url(#${a})"/>
        <path d="M7.6 7.4a5.2 5.2 0 0 1 8.6-1.4" stroke="#ffffff" stroke-opacity="0.4" stroke-width="1.3" stroke-linecap="round" fill="none"/>
        <circle cx="12" cy="9.8" r="2.7" fill="url(#${b})"/>
      </svg>`;
    }
    // osint: emerald-titanium & obsidian precision radar reticle
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">
      <defs>
        <linearGradient id="${a}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#090d16"/></linearGradient>
        <linearGradient id="${b}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#6ee7b7"/><stop offset="100%" stop-color="#059669"/></linearGradient>
      </defs>
      <circle cx="12" cy="12" r="9.5" fill="url(#${a})" stroke="url(#${b})" stroke-width="1.4"/>
      <circle cx="12" cy="12" r="5" fill="none" stroke="#34d399" stroke-opacity="0.55" stroke-width="1.1"/>
      <path d="M12 12 17.5 6.8" stroke="url(#${b})" stroke-width="1.7" stroke-linecap="round"/>
      <circle cx="12" cy="12" r="1.9" fill="#a7f3d0"/>
      <circle cx="15.8" cy="8.4" r="1.1" fill="#facc15"/>
    </svg>`;
  }

  function minimalViewIcon(view, size = 22) {
    const p = `viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
    if (view === 'offences' || view === 'brand') return `<svg ${p}><path d="M12 4v16M7 20h10M5 8h14"/><path d="M5 8 3 13a2.5 2.5 0 0 0 4 0L5 8Zm14 0-2 5a2.5 2.5 0 0 0 4 0l-2-5Z"/></svg>`;
    if (view === 'charge') return `<svg ${p}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>`;
    if (view === 'exhibits') return `<svg ${p}><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Z"/><path d="m3 7.5 9 4.5 9-4.5M12 12v9"/></svg>`;
    if (view === 'npc') return `<svg ${p}><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>`;
    return `<svg ${p}><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.2"/><path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22"/></svg>`;
  }

  const VIEW_EMOJI = { offences: '⚖️', charge: '📝', exhibits: '📦', npc: '📍', osint: '🛰️', brand: '⚖️' };

  /* ---------- Category classification for offence rows (non-morbid realistic/minimal) ---------- */
  function categoryKey(r) {
    const id = r && r.act && r.act.id;
    if (id === 'RTA1961') return 'traffic';
    if (id === 'CMA1993') return 'cyber';
    if (id === 'MDA1973') return 'controlled';
    if (id === 'IA1959') return 'border';
    if (id === 'MA2008' || id === 'GCA2022') return 'finance';
    if (id === 'POA2009' || id === 'PHA2014' || id === 'MRHA2025') return 'public';
    const t = String((r && r.offence) || '').toLowerCase();
    if (/driving|vehicle|traffic|road/.test(t)) return 'traffic';
    if (/computer|cyber|online|electronic/.test(t)) return 'cyber';
    if (/theft|steal|robbery|cheat|fraud|scam|forg|property|extort|breach of trust|money/.test(t)) return 'finance';
    if (/hurt|assault|murder|homicide|kidnap|weapon|firearm|explosive|sexual|rape|modesty|child/.test(t)) return 'person';
    if (/court|evidence|public servant|police|warrant|bribe|obstruct|escape/.test(t)) return 'justice';
    return 'statute';
  }

  const CAT_PALETTE = {
    person: ['#f87171', '#b91c1c'],
    finance: ['#fbbf24', '#b45309'],
    traffic: ['#60a5fa', '#1d4ed8'],
    cyber: ['#38bdf8', '#0369a1'],
    controlled: ['#c084fc', '#6d28d9'],
    border: ['#2dd4bf', '#0f766e'],
    public: ['#fb923c', '#c2410c'],
    justice: ['#e2c16b', '#8f6b1e'],
    statute: ['#94a3b8', '#475569'],
  };

  function categoryRealisticSvg(cat) {
    const [c1, c2] = CAT_PALETTE[cat] || CAT_PALETTE.statute;
    const g = gid('cat');
    const inner = {
      person: '<path d="M12 5.5 6.5 8v4c0 3.2 2.3 5.6 5.5 6.6 3.2-1 5.5-3.4 5.5-6.6V8L12 5.5Z" fill="#fff" fill-opacity="0.92"/>',
      finance: '<circle cx="12" cy="12" r="5" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M12 8.8v6.4M10.2 10.7c0-.9 3.6-.9 3.6 0s-3.6 1.2-3.6 2.3c0 .9 3.6.9 3.6 0" stroke="#fff" stroke-width="1.5" stroke-linecap="round" fill="none"/>',
      traffic: '<path d="M6.5 14h11l-1.2-4a1.5 1.5 0 0 0-1.4-1H9.1a1.5 1.5 0 0 0-1.4 1L6.5 14Zm0 0v2.2m11-2.2v2.2" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="9" cy="14.5" r="1" fill="#fff"/><circle cx="15" cy="14.5" r="1" fill="#fff"/>',
      cyber: '<rect x="6" y="7" width="12" height="8" rx="1.6" fill="none" stroke="#fff" stroke-width="1.7"/><path d="M9 18h6" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/>',
      controlled: '<path d="M9.5 6h5m-3.8 0v4.2L7.4 16a1.5 1.5 0 0 0 1.3 2.2h6.6a1.5 1.5 0 0 0 1.3-2.2l-3.3-5.8V6" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
      border: '<circle cx="12" cy="12" r="5.5" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M6.8 12h10.4M12 6.5c1.8 1.6 1.8 9.4 0 11M12 6.5c-1.8 1.6-1.8 9.4 0 11" stroke="#fff" stroke-width="1.3" fill="none"/>',
      public: '<path d="M7.5 16.5v-1a3.2 3.2 0 0 1 3.2-3.2h2.6a3.2 3.2 0 0 1 3.2 3.2v1" stroke="#fff" stroke-width="1.7" stroke-linecap="round" fill="none"/><circle cx="12" cy="8.5" r="2.2" fill="#fff"/>',
      justice: '<path d="M12 6v12M8.5 18h7M7 9.5h10" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/><circle cx="12" cy="6" r="1.2" fill="#fff"/>',
      statute: '<path d="M8 6.5h8a1.5 1.5 0 0 1 1.5 1.5v8.5H8a1.5 1.5 0 0 0-1.5 1.5V8A1.5 1.5 0 0 1 8 6.5Z" fill="none" stroke="#fff" stroke-width="1.6"/>',
    }[cat] || '';
    return `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6" fill="url(#${g})"/>
      <rect x="2" y="2" width="20" height="9.5" rx="5.5" fill="#ffffff" fill-opacity="0.18"/>
      ${inner}
    </svg>`;
  }

  function categoryMinimalSvg(cat) {
    const p = 'viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
    const map = {
      person: `<svg ${p}><path d="M12 3 5 6v6c0 4.4 3 7.7 7 9 4-1.3 7-4.6 7-9V6l-7-3Z"/></svg>`,
      finance: `<svg ${p}><circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10.5c0-1 5-1 5 0s-5 1.5-5 3 5 1 5 0"/></svg>`,
      traffic: `<svg ${p}><path d="M5 14h14l-1.5-5a2 2 0 0 0-1.9-1.4H8.4A2 2 0 0 0 6.5 9L5 14Zm0 0v3m14-3v3"/><circle cx="8" cy="14" r="1"/><circle cx="16" cy="14" r="1"/></svg>`,
      cyber: `<svg ${p}><rect x="4" y="5" width="16" height="11" rx="2"/><path d="M8 20h8M12 16v4"/></svg>`,
      controlled: `<svg ${p}><path d="M9 3h6m-4.5 0v5.5L6.2 17a2 2 0 0 0 1.7 3h8.2a2 2 0 0 0 1.7-3l-4.3-8.5V3"/></svg>`,
      border: `<svg ${p}><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 2.6 14.6 0 17M12 3.5c-2.6 2.4-2.6 14.6 0 17"/></svg>`,
      public: `<svg ${p}><circle cx="12" cy="8" r="3.2"/><path d="M6 19.5a6 6 0 0 1 12 0"/></svg>`,
      justice: `<svg ${p}><path d="M12 4v16M7 20h10M5 8h14"/></svg>`,
      statute: `<svg ${p}><path d="M6 4h12v16H6z"/><path d="M9 9h6M9 13h6"/></svg>`,
    };
    return map[cat] || map.statute;
  }

  /* ---------- Color-blind-safe semantic status icons (Arrest / Bail / Process) ---------- */
  function statusIconHtml(kind, role) {
    const p = 'viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
    if (role === 'process') {
      const k = String(kind || '').toLowerCase();
      if (k === 'warrant') return `<svg ${p}><path d="M11 3.5 16.5 9l-2 2L9 5.5l2-2Z"/><path d="M9.5 10.5 4 16M13 17h4"/></svg>`;
      if (k === 'summons') return `<svg ${p}><rect x="3" y="4.5" width="14" height="11" rx="2"/><path d="m4 6 6 4.5L16 6"/></svg>`;
      return `<svg ${p}><circle cx="10" cy="10" r="7"/><path d="M10 9v4M10 6.5h.01"/></svg>`;
    }
    if (kind === 'yes') {
      // Arrestable (or Not Bailable when inverted): Alert Octagon / Stop Shield
      return `<svg ${p}><polygon points="6.5 2.5 13.5 2.5 17.5 6.5 17.5 13.5 13.5 17.5 6.5 17.5 2.5 13.5 2.5 6.5"/><path d="M10 6.5v4.2M10 13.6h.01"/></svg>`;
    }
    if (kind === 'no') {
      // Non-arrestable (or Bailable when inverted): Check Circle
      return `<svg ${p}><circle cx="10" cy="10" r="7.5"/><path d="m6.8 10.2 2.2 2.2 4.3-4.6"/></svg>`;
    }
    // Conditional / Depends / Check: Warning Triangle
    return `<svg ${p}><path d="M10 3 17.5 16.2a1 1 0 0 1-.87 1.5H3.37a1 1 0 0 1-.87-1.5L10 3Z"/><path d="M10 8v3.5M10 14.3h.01"/></svg>`;
  }

  function rowBadgeHtml(r, emojiFallback) {
    const mode = iconMode();
    if (mode === 'none') {
      const tag = (r && r.act && r.act.short ? r.act.short : 'ACT').replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase() || 'SEC';
      return `<span class="row-ico"><span class="row-mono">${tag}</span></span>`;
    }
    if (mode === 'emoji') {
      return `<span class="row-ico"><span class="row-emoji" aria-hidden="true">${emojiFallback || '📘'}</span></span>`;
    }
    const cat = categoryKey(r);
    if (mode === 'minimal') {
      return `<span class="row-ico" style="color:var(--secondary)">${categoryMinimalSvg(cat)}</span>`;
    }
    return `<span class="row-ico">${categoryRealisticSvg(cat)}</span>`;
  }

  function renderViewIcons() {
    const mode = iconMode();
    const bm = document.getElementById('brandMark');
    if (bm) {
      if (mode === 'none') bm.innerHTML = '';
      else if (mode === 'emoji') bm.innerHTML = '<span style="font-size:1.1rem;line-height:1">⚖️</span>';
      else if (mode === 'minimal') bm.innerHTML = minimalViewIcon('brand', 20);
      else bm.innerHTML = realisticViewIcon('brand', 22);
    }

    document.querySelectorAll('[data-title-view]').forEach((h) => {
      const v = h.dataset.titleView;
      let span = h.querySelector('.title-ico');
      if (!span) {
        span = document.createElement('span');
        span.className = 'title-ico';
        span.setAttribute('aria-hidden', 'true');
        h.prepend(span);
      }
      if (mode === 'none') span.innerHTML = '';
      else if (mode === 'emoji') span.innerHTML = `<span class="t-emoji">${VIEW_EMOJI[v] || '⚖️'}</span>`;
      else if (mode === 'minimal') span.innerHTML = minimalViewIcon(v, 26);
      else span.innerHTML = realisticViewIcon(v, 28);
    });

    document.querySelectorAll('[data-tab-ico]').forEach((el) => {
      const v = el.dataset.tabIco;
      if (mode === 'none') el.innerHTML = '';
      else if (mode === 'emoji') el.innerHTML = `<span class="ico-emoji">${VIEW_EMOJI[v] || '⚖️'}</span>`;
      else if (mode === 'minimal') el.innerHTML = minimalViewIcon(v, 21);
      else el.innerHTML = realisticViewIcon(v, 22);
    });
  }

  window.HambalangIcons = { renderViewIcons, rowBadgeHtml, statusIconHtml, motionLevel, iconMode };

  /* ---------- Classic-only opt-in Aurora & Warp (zero overhead in Modern/Omni!) ---------- */
  function syncAurora() {
    const want = isClassic() && motionLevel() === 'lively' && root.dataset.palette !== 'contrast';
    const existing = document.querySelector('.aurora');
    if (want && !existing) {
      const a = document.createElement('div');
      a.className = 'aurora';
      a.setAttribute('aria-hidden', 'true');
      a.innerHTML = '<i></i><i></i><i></i>';
      document.body.prepend(a);
    } else if (!want && existing) {
      existing.remove();
    }
  }
  document.addEventListener('visibilitychange', () => {
    const a = document.querySelector('.aurora');
    if (a) a.classList.toggle('paused', document.hidden);
  });

  let lastView = null;
  let tapX = window.innerWidth / 2;
  let tapY = 120;
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.tab, .tabbar-item, [data-view]')) {
      tapX = e.clientX;
      tapY = e.clientY;
    }
  }, true);

  function maybeWarp(x, y) {
    if (!isClassic() || motionLevel() !== 'lively' || root.dataset.palette === 'contrast') return;
    const w = document.createElement('div');
    w.className = 'warp';
    w.setAttribute('aria-hidden', 'true');
    w.style.setProperty('--wx', `${x}px`);
    w.style.setProperty('--wy', `${y}px`);
    document.body.appendChild(w);
    w.addEventListener('animationend', () => w.remove(), { once: true });
    setTimeout(() => w.remove(), 800);
  }

  function onView() {
    const v = [...document.querySelectorAll('main.view')].find((m) => !m.hidden);
    if (!v || v === lastView) return;
    if (lastView) maybeWarp(tapX, tapY);
    lastView = v;
    if (motionLevel() === 'lively') {
      const ico = v.querySelector('.title-ico');
      if (ico) {
        ico.classList.remove('t-go');
        void ico.offsetWidth;
        ico.classList.add('t-go');
      }
    }
  }

  /* ---------- Count-up numbers (lively & medium only) ---------- */
  function countUp(el) {
    let from = null, raf = 0, self = false;
    const read = () => { const m = el.textContent.match(/\d[\d,]*/); return m ? { n: +m[0].replace(/,/g, ''), m } : null; };
    new MutationObserver(() => {
      if (self) return;
      const cur = read();
      if (!cur) { from = null; return; }
      const to = cur.n, start = from;
      from = to;
      const ml = motionLevel();
      if (start == null || start === to || (ml !== 'lively' && ml !== 'medium') || Math.abs(to - start) < 3) return;
      const text = el.textContent, i = cur.m.index, len = cur.m[0].length;
      const pre = text.slice(0, i), post = text.slice(i + len);
      const t0 = performance.now(), dur = Math.min(520, 220 + Math.abs(to - start) * 0.5);
      cancelAnimationFrame(raf);
      const step = (t) => {
        const p = Math.min(1, (t - t0) / dur), e = 1 - (1 - p) ** 3;
        const val = Math.round(start + (to - start) * e).toLocaleString('en-SG');
        if (el.textContent.slice(0, pre.length) !== pre) return;
        self = true; el.textContent = pre + val + post; self = false;
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }).observe(el, { childList: true, characterData: true, subtree: true });
  }

  /* ---------- Card spotlight (mouse + lively only) ---------- */
  function spotlight() {
    let raf = 0, tgt = null, x = 0, y = 0;
    document.addEventListener('pointermove', (e) => {
      if (!fine.matches || motionLevel() !== 'lively' || root.dataset.palette === 'contrast') {
        if (tgt) { tgt.classList.remove('lit'); tgt = null; }
        return;
      }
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
    renderViewIcons();
    syncAurora();
    const rc = document.getElementById('resultCount');
    if (rc) countUp(rc);
    spotlight();
    onView();
    window.addEventListener('hashchange', () => requestAnimationFrame(onView));
    window.addEventListener('popstate', () => requestAnimationFrame(onView));
    window.addEventListener('hambalang:displaychange', () => {
      renderViewIcons();
      syncAurora();
    });
    new MutationObserver(onView).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['hidden'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
