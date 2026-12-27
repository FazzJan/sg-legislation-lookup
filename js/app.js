'use strict';

const $ = (id) => document.getElementById(id);
const els = {
  search: $('searchBox'), chips: $('statuteChips'), results: $('results'), detail: $('detail'),
  empty: $('empty'), count: $('resultCount'), loading: $('loadingStatus'), layout: document.querySelector('.layout'),
  qAct: $('qAct'), qTerm: $('qTerm'), quickOut: $('quickOut'), stats: $('dataStats'),
};
const MAX_ROWS = 40;

const state = { acts: [], byId: {}, rows: [], filter: 'all', matches: [], active: -1, selected: null };

const ARREST_LABEL = {
  yes: 'Arrestable', no: 'Not arrestable', conditional: 'Conditional', depends: 'Depends', check: 'Check Act',
};
const BAIL_LABEL = { yes: 'Bailable', no: 'Not bailable', depends: 'Depends', check: 'Check Act' };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- display settings (theme, layout, motion, icons, font, size) live in js/display.js ---------- */
const root = document.documentElement;
// Icon style comes from js/polish.js (Realistic / Emoji / Minimal / None); fall back to the plain emoji if it is missing.
const rowIco = (r) => (window.HambalangIcons ? window.HambalangIcons.rowBadgeHtml(r, categoryEmoji(r)) : emojiSpan(r));
// Arrest / bail / process symbols stay in every icon style, so the colour is never the only signal.
const statIco = (kind, role) => (window.HambalangIcons ? window.HambalangIcons.statusIconHtml(kind, role) : '');
$('reloadLatest').addEventListener('click', () => forceUpdate());

/* ---------- links ---------- */
function baseSection(sec) {
  return String(sec).replace(/\(.*$/, '').replace(/\s+/g, '');
}
function ssoUrl(act, section) {
  if (!act) return 'https://sso.agc.gov.sg';
  if (!section) return `https://sso.agc.gov.sg/Act/${act.code}`;
  const s = baseSection(section);
  return `https://sso.agc.gov.sg/Act/${act.code}?ProvIds=pr${s}-#pr${s}-`;
}

/* ---------- search ---------- */
function normalise(s) { return String(s).toLowerCase().replace(/^(section|sec|s)\.?\s*/i, '').trim(); }

function search(query, filter = state.filter) {
  // "PC 379" / "POHA 4": a leading Act code or short name narrows the search to that Act.
  const parts = String(query).trim().split(/\s+/);
  if (parts.length > 1 && filter === 'all') {
    const act = actFromToken(parts[0]);
    if (act) { filter = act.id; query = parts.slice(1).join(' '); }
  }
  const q = normalise(query);
  if (!q) return [];
  const words = q.split(/\s+/);
  const out = [];
  for (const r of state.rows) {
    if (filter !== 'all' && r.act.id !== filter) continue;
    const sec = r.section.toLowerCase();
    let score;
    if (sec === q) score = 0;
    else if (baseSection(sec) === q) score = 1;
    else if (sec.startsWith(q)) score = 2;
    else if (words.every((w) => r._hay.includes(w))) score = r.offence.toLowerCase().includes(q) ? 3 : 4;
    else continue;
    out.push([score, r]);
  }
  out.sort((a, b) => a[0] - b[0] || a[1]._order - b[1]._order);
  return out.map((x) => x[1]);
}

// Offence category emoji, shown before the title in result lists (decorative only; never in charge text).
const CATEGORY_EMOJI = [
  [/harass|disorderly|riotous/, '😠'],
  [/child abuse material|obscene|indecent|outrag\w* (?:the )?modesty|sexual|rape|penetrat|voyeur|intimate image|prostitut|commercial sex|grooming|sexual exposure|incest|brothel/, '🛑'],
  [/driving|riding on a public way|motor vehicle/, '🚗'],
  [/rash|negligen|endanger|machinery|building\b/, '⚠️'],
  [/theft|steal|stole|robbery|robbers|dacoit|extortion|snatch|misappropriat|breach of trust|stolen property|receiv\w* (?:stolen )?property|house-breaking|housebreaking|trespass|lurking|breaking open/, '💰'],
  [/murder|culpable homicide|causing death|death by|suicide|corpse/, '⚰️'],
  [/miscarriage|infanticide|concealment of birth|exposure of a child/, '🩺'],
  [/drug|cannabis|psychoactive|controlled substance|syringe|utensil/, '💊'],
  [/firearm|\bgun|explosive|bomb|ammunition|\barms\b|weapon|knife|blade|corrosive|parang|deadly/, '🔪'],
  [/\bfire\b|by fire|arson|incendiar/, '🔥'],
  [/riot|unlawful assembly|affray|public assembly|procession|special event|regulated place|assembly of 5/, '📢'],
  [/slave|compulsory labour|trafficking in persons/, '⛓️'],
  [/hurt|assault|criminal force|grievous|acid|wrongful(?:ly)? (?:restrain|confin)|confining|kidnap|abduct/, '👊'],
  [/stalk|alarm|distress|intimidat|threat|insult|fear of harm|incitement to violence/, '😠'],
  [/child|young person|juvenile|minor\b|girl below/, '🧒'],
  [/cheat|fraud|scam|forg|counterfeit|false (?:document|instrument|record|light)|falsif|currency|\bstamp|personal information|\bidentity|\bseal|personation/, '🎭'],
  [/mischief|vandal|damage|graffiti|destroy/, '🔨'],
  [/computer|cyber|password|online|electronic/, '💻'],
  [/defamat/, '🗞️'],
  [/false (?:evidence|information|statement|declaration|certificate|charge)|perjur|fabricat|public servant|police officer|obstruct|resist|escape|rescue|bribe|gratification|\bcourt|warrant|summons|oath|harbour\w* (?:an )?offender|screen|omission to give information|legal order|disobe|apprehension|custody|assessor/, '⚖️'],
  [/driv|vehicle|motor|\broad|traffic|speed|helmet|parking/, '🚗'],
  [/\bvessel|\bship\b|\bboat|navigat|buoy/, '⚓'],
  [/immigra|overstay|passport|visa|enter singapore|prohibited immigrant|marriage of convenience/, '🛂'],
  [/gambl|\bbetting|lottery|gaming|bookmak/, '🎲'],
  [/moneylend|loan|borrower/, '💸'],
  [/liquor|alcohol|drunk|intoxicat/, '🍺'],
  [/massage/, '💆'],
  [/rac(?:e|ial)\b|religio|enmity|hatred/, '🤝'],
  [/destitute|begging|\bbeg\b|alms|vagran/, '🥣'],
  [/nuisance|public place|noise|spitting|litter|dog/, '🚯'],
  [/food|drink|quarantine|infection|adulterat|poison|noxious|public health|water|harmful substance/, '🧪'],
  [/\bstate\b|government|president|wag(?:es|ing) war|sedition|\bpiracy|piratical|genocide|armed forces|sailor|soldier|mutiny|desert|offences against authority/, '🏛️'],
  [/abet|conspira|instigat|concealing a design/, '🧩'],
  [/enhanced penalt/, '📈'],
];
const ACT_EMOJI = { RTA1961: '🚗', MDA1973: '💊', IA1959: '🛂', GCA2022: '🎲', MA2008: '💸', LCSCA2015: '🍺', MEA2017: '💆', MRHA2025: '🤝', CMA1993: '💻', GEWCA2021: '🔫', CESOWA1958: '🔪', VA1966: '🔨', PHA2014: '😠', POA2009: '📢', CYPA1993: '🧒', WC1961: '🛡️', DPA1989: '🥣', MOPONA1906: '🚯' };
const THEMED_ACTS = new Set(['RTA1961', 'MDA1973', 'IA1959', 'GCA2022', 'MA2008', 'LCSCA2015', 'MEA2017', 'MRHA2025', 'CMA1993', 'GEWCA2021', 'CESOWA1958', 'DPA1989', 'VA1966', 'POA2009']);
const emojiCache = new WeakMap();
function categoryEmoji(r) {
  if (emojiCache.has(r)) return emojiCache.get(r);
  const t = String(r.offence || '').toLowerCase();
  // Acts with one subject get the Act's emoji; general Acts (Penal Code, Women's Charter, CYPA, MOPONA…) go by keywords.
  const hit = THEMED_ACTS.has(r.act && r.act.id) ? null : CATEGORY_EMOJI.find(([re]) => re.test(t));
  let e = hit ? hit[1] : null;
  // Punishment-only rows ("If committed against a person below 14") take the emoji of the main row for that section.
  if (!e && !THEMED_ACTS.has(r.act && r.act.id) && typeof state !== 'undefined' && state.rows) {
    const base = String(r.section).replace(/\(.*$/, '');
    const sib = state.rows.find((x) => x !== r && x.act.id === r.act.id && String(x.section).replace(/\(.*$/, '') === base && CATEGORY_EMOJI.some(([re]) => re.test(String(x.offence || '').toLowerCase())));
    if (sib) e = categoryEmoji(sib);
  }
  e = e || ACT_EMOJI[r.act && r.act.id] || '📘';
  emojiCache.set(r, e);
  return e;
}
const emojiSpan = (r) => `<span class="row-emoji" aria-hidden="true">${categoryEmoji(r)}</span>`;
function renderResults() {
  const q = els.search.value;
  $('searchClear').hidden = !q;
  els.results.innerHTML = '';
  state.active = -1;
  if (!q.trim()) {
    els.empty.hidden = true;
    els.count.textContent = `${state.rows.length.toLocaleString()} offences indexed · type to search`;
    return;
  }
  const list = search(q);
  state.matches = list;
  els.count.textContent = list.length ? `${list.length} match${list.length === 1 ? '' : 'es'}` : 'No matches';
  if (!list.length) { showEmpty(q); return; }
  els.empty.hidden = true;
  const frag = document.createDocumentFragment();
  list.slice(0, MAX_ROWS).forEach((r, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'row';
    b.setAttribute('role', 'option');
    b.setAttribute('aria-selected', String(state.selected === r));
    b.innerHTML = `<span class="row-sec">${esc(r.section)}</span>
      <span><div class="row-title">${rowIco(r)}<span class="row-title-text">${esc(r.offence)}</span></div><div class="row-act">${esc(r.act.short)}</div></span>
      <span class="badge ${r.arrest}">${ARREST_LABEL[r.arrest]}</span>`;
    b.addEventListener('click', () => select(r, true));
    b.dataset.i = i;
    frag.appendChild(b);
  });
  if (list.length > MAX_ROWS) {
    const m = document.createElement('div');
    m.className = 'more';
    m.textContent = `+ ${list.length - MAX_ROWS} more — refine your search or pick a statute`;
    frag.appendChild(m);
  }
  els.results.appendChild(frag);
}

function showEmpty(q) {
  const act = state.filter !== 'all' ? state.byId[state.filter] : null;
  const sec = (normalise(q).match(/^\d+[a-z]*/i) || [])[0];
  const links = [];
  if (act && sec) links.push(`<a class="btn filled" href="${ssoUrl(act, sec.toUpperCase())}" target="_blank" rel="noopener">${esc(act.short)} § ${esc(sec.toUpperCase())} on SSO</a>`);
  links.push(`<a class="btn tinted" href="https://sso.agc.gov.sg/Search/Content?Phrase=${encodeURIComponent(q)}" target="_blank" rel="noopener">Search SSO</a>`);
  links.push(`<a class="btn tinted" href="https://github.com/FazzJan/sg-legislation-lookup/issues/new?title=${encodeURIComponent('Add: ' + (act ? act.short + ' ' : '') + q)}" target="_blank" rel="noopener">Request this section</a>`);
  els.empty.innerHTML = `<h3>Not indexed yet</h3>
    <p>${act ? `Nothing in ${esc(act.name)} matches “${esc(q)}”.` : `Nothing matches “${esc(q)}”. Pick a statute above to get a direct SSO link.`}
    Try the <a href="#" id="openQuick">quick arrest check</a> below with the maximum punishment.</p>
    <div class="links">${links.join('')}</div>`;
  els.empty.hidden = false;
  $('openQuick').addEventListener('click', (e) => { e.preventDefault(); $('quick').open = true; $('quick').scrollIntoView({ behavior: 'smooth' }); });
}

/* ---------- detail ---------- */
function basisText(r) {
  const p = r.act.arrestPower;
  if (r.act.id === 'PC1871') return 'CPC 2010 First Schedule entry for this Penal Code section.';
  const v = p.verified ? ` (Arrest provision checked: ${p.verified}.)` : ' (Arrest provision not yet checked against the Act text.)';
  if (p.type === 'none') return `${p.summary}${v}`;
  return `${r.act.short} ${p.provision}: ${p.summary}${v}`;
}

function setTile(id, valueId, kind, label) {
  $(id).className = `stat ${kind || ''}`;
  $(valueId).textContent = label;
}

function select(r, fromClick) {
  state.selected = r;
  els.detail.hidden = false;
  els.layout.classList.add('has-detail');
  $('dStatute').textContent = r.act.name;
  $('dSection').textContent = r.section;
  $('dOffence').textContent = r.offence;
  setTile('tArrest', 'vArrest', r.arrest, ARREST_LABEL[r.arrest]);
  // Bail: "no" bail is the serious outcome, so reuse the red/green palette inverted.
  const bailKind = { yes: 'no', no: 'yes' }[r.bail] || r.bail;
  setTile('tBail', 'vBail', bailKind, BAIL_LABEL[r.bail]);
  const proc = /^(warrant|summons)$/i.test(r.process || '') ? r.process : (r.process ? 'See detail' : '—');
  setTile('tProcess', 'vProcess', '', proc);
  $('iArrest').innerHTML = statIco(r.arrest, 'arrest');
  $('iBail').innerHTML = statIco(bailKind, 'bail');
  $('iProcess').innerHTML = statIco(r.process, 'process');
  $('detailBackMeta').textContent = `${r.act.short} s.${r.section}`;
  $('dPunishment').textContent = r.punishment || '—';
  $('dArrestText').textContent = r.arrestText || ARREST_LABEL[r.arrest];
  const showBail = r.bailText && !/^(not )?bailable$/i.test(r.bailText);
  $('bailTextRow').hidden = !showBail;
  $('dBailText').textContent = r.bailText || '';
  $('dBasis').textContent = basisText(r);
  $('noteRow').hidden = !r.note;
  $('dNote').textContent = r.note || '';
  $('ssoLink').href = r.link || ssoUrl(r.act, r.section);
  $('chargeLink').hidden = false;
  $('chargeLink').href = `#charge/${r.act.id}/${encodeURIComponent(r.section)}`;
  history.replaceState(null, '', `#${r.act.id}/${encodeURIComponent(r.section)}`);
  [...els.results.querySelectorAll('.row')].forEach((b) => b.setAttribute('aria-selected', String(state.matches[+b.dataset.i] === r)));
  if (fromClick && matchMedia('(max-width: 860px)').matches) els.detail.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

$('copyLink').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(location.href); toast('Link copied'); }
  catch (_) { toast('Copy failed — use the address bar'); }
});
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), 1800);
}

/* ---------- chips ---------- */
function renderChips() {
  const counts = {};
  state.rows.forEach((r) => { counts[r.act.id] = (counts[r.act.id] || 0) + 1; });
  const items = [{ id: 'all', short: 'All', n: state.rows.length }, ...state.acts.map((a) => ({ id: a.id, short: a.short, n: counts[a.id] || 0, name: a.name }))];
  els.chips.innerHTML = items.map((a) => `<button type="button" class="chip" role="tab" data-id="${a.id}" aria-selected="${a.id === state.filter}" title="${esc(a.name || 'All statutes')}">${esc(a.short)}<span class="n">${a.n}</span></button>`).join('');
  els.chips.querySelectorAll('.chip').forEach((c) => c.addEventListener('click', () => {
    state.filter = c.dataset.id;
    els.chips.querySelectorAll('.chip').forEach((x) => x.setAttribute('aria-selected', String(x === c)));
    renderResults();
    els.search.focus();
  }));
}

/* ---------- quick check ---------- */
function renderQuick() {
  const act = state.byId[els.qAct.value];
  const term = els.qTerm.value;
  const serious = term === 'death' || term === '3plus';
  const cpc = serious
    ? { arrest: 'yes', bail: 'no', process: 'Warrant' }
    : { arrest: 'no', bail: 'yes', process: 'Summons' };
  let caveat = '';
  let arrest = cpc.arrest;
  let bail = cpc.bail;
  if (act) {
    const p = act.arrestPower;
    if (p.type === 'all') { arrest = 'yes'; if (act.id === 'VA1966') bail = 'no'; }
    else if (p.type === 'conditional' && !serious) arrest = 'conditional';
    else if (p.type === 'listed' && !serious) arrest = 'check';
    caveat = p.type === 'none'
      ? `${esc(act.name)}: ${esc(p.summary)}`
      : `<strong>${esc(act.short)} ${esc(p.provision)}</strong> — ${esc(p.summary)}`;
  } else {
    caveat = 'Open the Act on SSO and look for a general power of arrest (often near the end, e.g. “Powers of arrest”) or a section-specific clause before relying on the default.';
  }
  const bailKind = { yes: 'no', no: 'yes' }[bail] || bail;
  els.quickOut.innerHTML = `
    <div class="status">
      <div class="stat ${arrest}"><span class="stat-top"><span class="stat-ico" aria-hidden="true">${statIco(arrest, 'arrest')}</span><span class="stat-label">Arrest without warrant</span></span><span class="stat-value">${ARREST_LABEL[arrest]}</span></div>
      <div class="stat ${bailKind}"><span class="stat-top"><span class="stat-ico" aria-hidden="true">${statIco(bailKind, 'bail')}</span><span class="stat-label">Bailable</span></span><span class="stat-value">${BAIL_LABEL[bail]}</span></div>
      <div class="stat"><span class="stat-top"><span class="stat-ico" aria-hidden="true">${statIco(cpc.process, 'process')}</span><span class="stat-label">Process (CPC default)</span></span><span class="stat-value">${cpc.process}</span></div>
    </div>
    <p class="secondary">CPC 2010 First Schedule, offences against other laws: ${serious
      ? 'punishable with death or imprisonment for 3 years and upwards → may arrest without warrant, warrant, not bailable.'
      : 'punishable with imprisonment for less than 3 years or with fine only → shall not arrest without warrant, summons, bailable.'}</p>
    <p>${caveat}</p>`;
}

/* ---------- keyboard ---------- */
els.search.addEventListener('input', renderResults);
els.search.addEventListener('keydown', (e) => {
  const rows = [...els.results.querySelectorAll('.row')];
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    if (!rows.length) return;
    e.preventDefault();
    state.active = e.key === 'ArrowDown' ? Math.min(state.active + 1, rows.length - 1) : Math.max(state.active - 1, 0);
    rows.forEach((r, i) => r.classList.toggle('active', i === state.active));
    rows[state.active].scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter') {
    const r = state.matches[state.active >= 0 ? state.active : 0];
    if (r) select(r, true);
  } else if (e.key === 'Escape') {
    els.search.value = ''; renderResults();
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && document.activeElement !== els.search && !/input|select|textarea/i.test(document.activeElement.tagName)) {
    e.preventDefault(); els.search.focus();
  }
});
els.qAct.addEventListener('change', renderQuick);
els.qTerm.addEventListener('change', renderQuick);

/* ---------- search helpers: clear, quick jump, back to results, Omni-Hub ---------- */
function setFilterAll() {
  state.filter = 'all';
  els.chips.querySelectorAll('.chip').forEach((x) => x.setAttribute('aria-selected', String(x.dataset.id === 'all')));
}
$('searchClear').addEventListener('click', () => { els.search.value = ''; renderResults(); els.search.focus(); });
$('quickJump').addEventListener('click', (e) => {
  const b = e.target.closest('[data-qjump]');
  if (!b) return;
  setFilterAll();
  els.search.value = b.dataset.qjump;
  renderResults();
  if (state.matches[0]) select(state.matches[0], true);
});
$('cQuickJump').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-cqjump]');
  if (!b) return;
  await rowsReady;
  $('cSearch').value = b.dataset.cqjump;
  renderChargeResults();
  const first = $('cResults').querySelector('.row');
  if (first) first.click();
});
$('detailBackBtn').addEventListener('click', () => {
  els.detail.hidden = true;
  els.layout.classList.remove('has-detail');
  state.selected = null;
  history.replaceState(null, '', location.pathname + location.search);
  els.results.querySelectorAll('.row').forEach((b) => b.setAttribute('aria-selected', 'false'));
  els.results.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
// Row icons depend on the icon style, so redraw the lists when it changes (not on every size or colour tweak).
let lastIconStyle = root.dataset.icons;
window.addEventListener('hambalang:displaychange', () => {
  if (root.dataset.icons === lastIconStyle) return;
  lastIconStyle = root.dataset.icons;
  if (state.rows.length) renderResults();
});

// Omni-Hub: one box that works out whether you typed a section, a postal code, an address or an OSINT target.
const OMNI_TOOL = { phone: 'Phone', ip: 'IP · VPN · Tor', domain: 'Domain', email: 'Email', uen: 'UEN · ACRA', link: 'Link check', crypto: 'Crypto wallet', vehicle: 'Vehicle plate', imei: 'IMEI', nric: 'NRIC · FIN', mykad: 'Malaysian IC' };
function omniIntent(q) {
  const s = q.trim();
  if (!s) return { kind: 'idle', label: 'Ready' };
  if (/^(?:s(?:ingapore)?\s*)?\d{6}$/i.test(s)) return { kind: 'npc', label: 'Postal code → NPC' };
  if (/^(?:[a-z]{1,8}\s+)?\d{1,4}[a-z]{0,2}(?:\([^)]*\))*$/i.test(s)) return { kind: 'offence', label: 'Offence section' };
  const tool = window.__osint && window.__osint.detect ? window.__osint.detect(s) : null;
  if (tool) return { kind: 'osint', tool, label: `OSINT · ${OMNI_TOOL[tool] || tool}` };
  // A plate-shaped entry goes to the vehicle check even when its check letter is wrong (that tool lists the likely misreads).
  if (/^[A-Z]{1,3}\s?\d{1,4}\s?[A-Z]$/i.test(s) && !/^(?:PC|POHA|MOA)\s/i.test(s)) return { kind: 'osint', tool: 'vehicle', label: `OSINT · ${OMNI_TOOL.vehicle}` };
  if (state.rows.length && search(s, 'all').length) return { kind: 'offence', label: 'Offence search' };
  if (/\d/.test(s) && /[a-z]/i.test(s) && s.length > 5) return { kind: 'npc', label: 'Address → NPC' };
  return { kind: 'offence', label: 'Offence search' };
}
function goView(v, hash) {
  history.pushState(null, '', v === 'offences' ? location.pathname : `#${hash || v}`);
  showView();
  window.scrollTo({ top: 0 });
}
async function omniRun(q) {
  const it = omniIntent(q);
  const s = q.trim();
  if (it.kind === 'idle') return;
  if (it.kind === 'npc') {
    goView('npc');
    $('npcInput').value = s;
    await loadNpc();
    npcSearch(s);
  } else if (it.kind === 'osint') {
    goView('osint', `osint/${it.tool}`);
    $('osintInput').value = s;
    $('osintGo').click();
  } else {
    goView('offences');
    setFilterAll();
    els.search.value = s;
    renderResults();
    if (state.matches[0]) select(state.matches[0], false);
  }
}
$('omniInput').addEventListener('input', () => {
  const it = omniIntent($('omniInput').value);
  $('omniIntent').textContent = it.label;
  // On the Offences tab the list follows the box as you type.
  if (it.kind === 'offence' && currentView() === 'offences') { setFilterAll(); els.search.value = $('omniInput').value.trim(); renderResults(); }
});
$('omniForm').addEventListener('submit', (e) => { e.preventDefault(); omniRun($('omniInput').value); });
$('omniActions').addEventListener('click', (e) => {
  const b = e.target.closest('[data-omni-sample]');
  if (!b) return;
  $('omniInput').value = b.dataset.omniSample;
  $('omniInput').dispatchEvent(new Event('input'));
  omniRun(b.dataset.omniSample);
});

/* ---------- views ---------- */
let guideLoaded = false;
let chargeLoaded = false;
function currentView() {
  const h = location.hash;
  if (h === '#exhibits') return 'exhibits';
  if (h === '#npc') return 'npc';
  if (h === '#osint' || h.startsWith('#osint/')) return 'osint';
  if (h === '#charge' || h.startsWith('#charge/')) return 'charge';
  return 'offences';
}
function showView() {
  const v = currentView();
  $('viewOffences').hidden = v !== 'offences';
  $('viewCharge').hidden = v !== 'charge';
  $('viewExhibits').hidden = v !== 'exhibits';
  $('viewNpc').hidden = v !== 'npc';
  $('viewOsint').hidden = v !== 'osint';
  document.querySelectorAll('[data-view]').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.view === v)));
  if (v === 'exhibits' && !guideLoaded) loadGuide();
  if (v === 'charge') loadCharge();
  if (v === 'npc') loadNpc();
  if (v === 'osint' && window.loadOsint) window.loadOsint();
}
document.querySelectorAll('[data-view], [data-view-link]').forEach((t) => t.addEventListener('click', (e) => {
  e.preventDefault();
  const v = t.dataset.view || t.dataset.viewLink;
  history.pushState(null, '', v === 'offences' ? location.pathname : `#${v}`);
  showView();
  window.scrollTo({ top: 0 });
}));
window.addEventListener('popstate', showView);
window.addEventListener('hashchange', showView);

async function loadGuide() {
  guideLoaded = true;
  try {
    const g = (await getBundle()).guide;
    $('exStatus').textContent = `${g.status === 'draft' ? 'Draft' : 'Verified'} · reviewed ${g.lastReviewed.split('-').reverse().join('/')}. ${g.statusNote}`;
    $('exFlow').innerHTML = g.flow.map((f) => `<li><b>${esc(f.step)}</b><span>${esc(f.text)}</span></li>`).join('');
    const label = { verified: 'Verified', partial: 'Partly verified', pending: 'Pending' };
    $('exSections').innerHTML = g.sections.map((x) => `<details class="sec">
      <summary><span class="sec-num">s.${esc(x.s)}</span><h3>${esc(x.heading || 'Heading not yet verified')}</h3></summary>
      <div class="sec-body"><p>${esc(x.summary)}</p>
      <span class="badge ${x.status}">${label[x.status]}</span> &nbsp;<a href="https://sso.agc.gov.sg/Act/CPC2010?ProvIds=pr${esc(x.s)}-#pr${esc(x.s)}-" target="_blank" rel="noopener">Read on SSO ↗</a></div>
    </details>`).join('');
    $('exCaveat').textContent = g.caveat;
    renderHelper(g.helper);
  } catch (err) {
    console.error(err);
    $('exStatus').textContent = 'Could not load the guide — please refresh.';
  }
}

/* ---------- charge generator ---------- */
// Type an offence code; get a draft with [placeholders] and a filled-in sample, both copyable.
let charges = null;
function findTemplate(section, actId = 'PC1871') {
  // Templates are Penal Code unless they name another Act with "act".
  if (!charges) return null;
  const s = String(section);
  const list = charges.templates.filter((t) => (t.act || 'PC1871') === actId);
  return list.find((t) => t.section === s)
    || list.find((t) => t.section.replace(/\(.*$/, '') === s)
    || list.find((t) => t.section === `${s}(1)`)
    // Row keyed by its punishment subsection (e.g. 377BB(7), 336(a)) → template for the whole section.
    || list.find((t) => t.section === s.replace(/\(.*$/, '')) || null;
}
const ORD = (n) => { const v = n % 100; return n + (['th', 'st', 'nd', 'rd'][(v - 20) % 10] || ['th', 'st', 'nd', 'rd'][v] || 'th'); };
async function copyText(t, msg) { try { await navigator.clipboard.writeText(t); toast(msg); } catch (_) { toast('Copy failed'); } }

// "PC 379", "poha 3", "379": an optional Act code or short name, then the section or keywords.
function actFromToken(tok) {
  const t = tok.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (t.length < 2) return null;
  return state.acts.find((a) => [a.code, a.short, ...(a.aliases || [])].some((n) => {
    const x = String(n).toLowerCase().replace(/[^a-z0-9]/g, '');
    return x === t || (t.length >= 2 && /^[a-z]+$/.test(t) && x.replace(/\d+$/, '') === t);
  })) || null;
}
function chargeSearch(q) { return search(q, 'all'); }

let chargeRow = null;
let chargeFills = {};   // placeholder label -> what the officer typed
let fillLabel = null;   // placeholder currently open in the fill editor
async function loadCharge() {
  if (!chargeLoaded) {
    chargeLoaded = true;
    charges = (await getBundle()).charges;
    $('cDisclaimer').textContent = `${charges.disclaimer} Source: ${charges.source}.`;
    $('cSearch').addEventListener('input', renderChargeResults);
    $('cSearch').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { const first = $('cResults').querySelector('.row'); if (first) first.click(); }
    });
    $('cS34').addEventListener('change', renderCharge);
    $('cAttempt').addEventListener('change', renderCharge);
    $('cAmalg').addEventListener('change', renderCharge);
    $('cCopy').addEventListener('click', () => copyText(plainOf('cOut'), 'Draft copied'));
    $('cCopySample').addEventListener('click', () => copyText(plainOf('cSample'), 'Sample copied'));
  }
  await rowsReady;
  // #charge/PC1871/379 (from the Offences tab) or the older #charge/379.
  const m = location.hash.match(/^#charge\/(?:([A-Z0-9]+)\/)?(.+)$/);
  if (m) {
    const sec = decodeURIComponent(m[2]);
    const act = m[1] || 'PC1871';
    const r = state.rows.find((x) => x.act.id === act && x.section === sec)
      || state.rows.find((x) => x.act.id === act && baseSection(x.section) === baseSection(sec));
    if (r) { $('cSearch').value = `${r.act.short} ${r.section}`; selectCharge(r); $('cResults').innerHTML = ''; $('cStatus').textContent = ''; return; }
  }
  renderChargeResults();
}
function renderChargeResults(keepSelection) {
  const q = $('cSearch').value;
  const list = q.trim() ? chargeSearch(q) : [];
  $('cResults').innerHTML = '';
  if (!q.trim()) {
    $('cStatus').textContent = `${state.rows.length.toLocaleString()} offences · ${charges.templates.length} with full charge wording`;
    if (keepSelection !== true) { chargeRow = null; $('cDraftWrap').hidden = true; }
    return;
  }
  $('cStatus').textContent = list.length ? `${list.length} match${list.length === 1 ? '' : 'es'}` : 'No matches. Try the section number, e.g. 379 or POHA 3.';
  if (keepSelection === true && chargeRow) return;
  list.slice(0, 8).forEach((r) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'row'; b.setAttribute('role', 'option');
    b.setAttribute('aria-selected', String(chargeRow === r));
    const tpl = findTemplate(r.section, r.act.id);
    b.innerHTML = `<span class="row-sec">${esc(r.section)}</span>
      <span><div class="row-title">${rowIco(r)}<span class="row-title-text">${esc(r.offence)}</span></div><div class="row-act">${esc(r.act.short)}${tpl ? ' · full template' : ''}</div></span>
      <span class="badge ${r.arrest}">${ARREST_LABEL[r.arrest]}</span>`;
    b.addEventListener('click', () => { selectCharge(r); $('cResults').innerHTML = ''; $('cSearch').value = `${r.act.short} ${r.section}`; $('cStatus').textContent = ''; });
    $('cResults').appendChild(b);
  });
}
function selectCharge(r) {
  chargeRow = r;
  $('cDraftWrap').hidden = false;
  $('cAct').textContent = r.act.name;
  $('cTitle').textContent = `s.${r.section} · ${r.offence}`;
  const pc = r.act.id === 'PC1871';
  $('tS34').hidden = !pc; $('tAttempt').hidden = !pc;
  // CPC s.124(4)(a)(iii): an amalgamated charge cannot specify an offence punishable with death.
  const death = /death/i.test(r.punishment || '');
  $('cAmalg').disabled = death;
  $('amalgHint').textContent = death ? 'Not allowed: punishable with death · CPC s.124(4)(a)(iii)' : 'Several incidents in one charge · CPC s.124(4)';
  $('cS34').checked = false; $('cAttempt').checked = false; $('cAmalg').checked = false;
  chargeFills = {}; closeFill();
  history.replaceState(null, '', `#charge/${r.act.id}/${encodeURIComponent(r.section)}`);
  renderCharge();
  $('cDraftWrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
const SAMPLE = {
  name: 'Ahmad Faizal bin Ismail', id: 'NRIC No. S9012345D', age: '32', date: '1st January 2026', time: '10.30 pm',
  place: 'Blk 123 Ang Mo Kio Avenue 3 #01-234', co: 'Lee Ah Huat, NRIC No. S2345678C',
  count: '5', from: '1st January 2026', to: '31st March 2026', places: 'various locations in Ang Mo Kio',
};
function buildCharge(r, sample, ex) {
  // ex: a worked example from the template ({values, accused, when, s34, attempt, amalgamated}); implies sample.
  if (ex) sample = true;
  const S = ex ? { ...SAMPLE, ...(ex.accused || {}), ...(ex.when || {}), ...(ex.amalgamated && typeof ex.amalgamated === 'object' ? ex.amalgamated : {}) } : SAMPLE;
  // In the editable draft each placeholder is a tappable pill (see the fill editor); samples and worked examples stay plain.
  const ph = (label) => {
    if (sample) return `<span class="fill">[${esc(label)}]</span>`;
    const v = chargeFills[label];
    return v
      ? `<button type="button" class="fill-pill filled" data-fill="${esc(label)}">${esc(v)}</button>`
      : `<button type="button" class="fill-pill" data-fill="${esc(label)}">[${esc(label)}]</button>`;
  };
  const F = (label, v) => (sample ? esc(v) : ph(label));
  const flag = (k, id) => (ex ? !!ex[k] : $(id).checked);
  const t = findTemplate(r.section, r.act.id);
  const notes = [];
  let particulars;
  let punishable;
  if (t) {
    // In the sample, "the said {victim}" repeats just the name, not the name and ID.
    const val = (k) => (ex && ex.values && ex.values[k] != null ? ex.values[k] : null);
    const shortName = (k) => { if (val(k) != null) return esc(String(val(k)).split(',')[0]); const f = t.fields.find((x) => x.id === k); return f && f.placeholder ? esc(f.placeholder.split(',')[0]) : null; };
    // {field:under} → the subsection paired with the chosen option (field.under[i]), e.g. 377BB({limb:under}).
    const under = (k) => {
      const f = t.fields.find((x) => x.id === k);
      if (!f || !f.under) return ph(k);
      const v = val(k);
      if (v != null) { const i = typeof v === 'number' ? v : f.options.indexOf(v); return esc(f.under[i] != null ? f.under[i] : '?'); }
      if (sample) return esc(f.under[0]);
      const long = f.options.some((o) => o.length > 60);
      notes.push(`${f.label} sets the subsection: ${f.options.map((o, i) => (long ? `option (${i + 1}) → ${f.under[i]}` : `${f.under[i]} = ${o.replace(/\{\w+\}/g, '…')}`)).join('; ')}.`);
      return ph([...new Set(f.under)].join(' or '));
    };
    const fill = (str) => str.replace(/\{(\w+):under\}/g, (_, k) => under(k)).replace(/the said \{(\w+)\}/g, (m, k) => (sample && shortName(k) ? `the said ${shortName(k)}` : m)).replace(/\{(\w+)\}/g, (_, k) => {
      const f = t.fields.find((x) => x.id === k);
      if (!f) return ph(k);
      if (val(k) != null) {
        const v = val(k);
        return f.type === 'select' ? fill(esc(typeof v === 'number' ? f.options[v] : v)) : esc(v);
      }
      if (f.type === 'select') {
        if (sample) return fill(esc(f.options[0]));
        const lab = (k) => { const g = t.fields.find((x) => x.id === k); return g ? `[${g.label.replace(/ \(.*\)$/, '').toLowerCase()}]` : `[${k}]`; };
        const opts = f.options.map((o) => o.replace(/the said \{\w+\}/g, 'the victim').replace(/\{(\w+)\}/g, (_, k) => (k === 'victim' ? '[victim]' : lab(k))));
        if (opts.join(' / ').length <= 70) return ph(opts.join(' / '));
        notes.push(`${f.label}, choose one: ${opts.map((o, i) => `(${i + 1}) ${o}`).join('; ')}.`);
        return ph(`${f.label}: see options below`);
      }
      return sample ? esc(f.placeholder || f.label) : ph(f.label);
    });
    particulars = fill(t.particulars);
    punishable = fill(esc(t.punishable));
    if (t.offenceUnder) t.__under = fill(esc(t.offenceUnder));
    if (!ex) notes.push(...t.notes);
  } else {
    particulars = ph(`particulars: what the accused did that amounts to “${r.offence}”`);
    punishable = r.act.id === 'PC1871'
      ? `section ${esc(r.section)} of the Penal Code 1871`
      : null;
    notes.push('There is no full wording for this offence yet, so the particulars are left for you to write. Use the words of the section on SSO.');
    if (r.act.id !== 'PC1871') notes.push(`Check which section of the ${r.act.name} sets the punishment (often a separate penalty section) and fill it in.`);
  }
  const reads = [];
  let together = '';
  if (r.act.id === 'PC1871' && flag('attempt', 'cAttempt')) {
    particulars = particulars.replace(/^did /, 'did attempt to ');
    if (!/^did attempt to /.test(particulars)) particulars = particulars.replace(/, did /, ', did attempt to ');
    const grave = t ? t.deathOrLife : /death|imprisonment for life/i.test(r.punishment || '');
    reads.push(grave ? '512(1)' : '512(2)');
  }
  if (r.act.id === 'PC1871' && flag('s34', 'cS34')) {
    together = `together with ${F('co-accused name and ID', S.co)}, and in furtherance of the common intention of you both, `;
    reads.unshift('34');
  }
  if (ex && ex.readWith) reads.push(...[].concat(ex.readWith));
  if (reads.length && punishable) {
    const rw = reads.length === 1 ? `section ${reads[0]}` : `sections ${reads.slice(0, -1).join(', ')} and ${reads[reads.length - 1]}`;
    punishable = punishable.replace(' of the ', ` read with ${rw} of the `);
  }
  const ending = punishable && t && t.__under
    ? `and you have thereby committed an offence under ${t.__under}, punishable under ${punishable}.`
    : punishable
    ? `and you have thereby committed an offence punishable under ${punishable}.`
    : `and you have thereby committed an offence under section ${esc(r.section)} of the ${esc(r.act.name)}, punishable under ${ph('penalty section')} of the ${esc(r.act.name)}.`;
  const accused = `You, ${F('name of accused', S.name)}, ${F('NRIC / FIN / passport no.', S.id)}, ${F('age', S.age)} years old,`;
  let html;
  if (ex ? !!ex.amalgamated : ($('cAmalg').checked && !$('cAmalg').disabled)) {
    // CPC s.124(4)(a)(i): (A) say it is amalgamated, (B) the number of incidents (or the aggregate outcome),
    // (C) that they amount to a course of conduct, (D) the dates between which they happened.
    html = `${accused}
are charged, in this amalgamated charge under section 124(4) of the Criminal Procedure Code 2010, that you, ${together}on not less than ${F('number of', S.count)} occasions between ${F('start date', S.from)} and ${F('end date', S.to)}, at ${F('place or places', S.places)}, Singapore, ${particulars}, which incidents taken together amount to a course of conduct, ${ending}`;
    if (!ex) notes.unshift(
      'Amalgamated charge (CPC s.124(4)): every incident must be the same offence with the same maximum punishment, and the incidents together must amount to a course of conduct, e.g. same victim or class of victims, same or similar method, same or nearby places, or within 12 months (s.124(5)).',
      'State the number of incidents, or for an offence defined by its outcome (e.g. value stolen), the total outcome across all incidents. No need to give each date: the period between the first and last is enough.',
      'On conviction the court may impose up to twice the maximum for one incident (s.124(8)(a)(ii)); caning stays within s.328. Not available if the accused relies on a different defence for each incident (s.124(7)).',
    );
  } else {
    // A template marked "period" is a course of conduct (e.g. PHA s.7 stalking): between two dates, no time.
    const when = t && t.period
      ? `between ${F('start date', S.from)} and ${F('end date', S.to)}, at ${F('place or places', S.places)}, Singapore`
      : `on ${F('date', S.date)}, at about ${F('time', S.time)}, at ${F('place', S.place)}, Singapore`;
    html = `${accused}
are charged that you, ${together}${when}, ${particulars}, ${ending}`;
  }
  return { html, notes };
}
function renderCharge() {
  if (!chargeRow) return;
  const d = buildCharge(chargeRow, false);
  $('cOut').innerHTML = d.html;
  $('cResetFills').hidden = !Object.keys(chargeFills).length;
  markEditing();
  $('cSample').innerHTML = buildCharge(chargeRow, true).html;
  $('cNotes').innerHTML = d.notes.map((n) => `<li>${esc(n)}</li>`).join('');
  renderExamples();
}
/* ---------- fill editor: tap a [placeholder] in the draft to type its value ---------- */
const longDate = (d) => `${ORD(d.getDate())} ${d.toLocaleDateString('en-GB', { month: 'long' })} ${d.getFullYear()}`;
function markEditing() {
  $('cOut').querySelectorAll('.fill-pill').forEach((b) => b.classList.toggle('editing', b.dataset.fill === fillLabel));
}
function openFill(label) {
  fillLabel = label;
  $('cFillBar').hidden = false;
  $('cFillLabel').textContent = `Fill in: ${label.length > 60 ? `${label.slice(0, 58)}…` : label}`;
  $('cFillInput').value = chargeFills[label] || '';
  const opts = label.includes(' / ') ? label.split(' / ') : [];
  if (/date/i.test(label)) opts.push(longDate(new Date()));
  $('cFillOpts').hidden = !opts.length;
  $('cFillOpts').innerHTML = opts.map((o) => `<button type="button" class="fill-opt-btn" data-v="${esc(o)}">${esc(o)}</button>`).join('');
  markEditing();
  $('cFillInput').focus({ preventScroll: true });
}
function closeFill() {
  fillLabel = null;
  $('cFillBar').hidden = true;
  markEditing();
}
function applyFill(value) {
  if (fillLabel == null) return;
  const v = String(value).trim();
  if (v) chargeFills[fillLabel] = v; else delete chargeFills[fillLabel];
  closeFill();
  renderCharge();
}
$('cOut').addEventListener('click', (e) => { const b = e.target.closest('.fill-pill'); if (b) openFill(b.dataset.fill); });
$('cFillApply').addEventListener('click', () => applyFill($('cFillInput').value));
$('cFillInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); applyFill($('cFillInput').value); }
  else if (e.key === 'Escape') closeFill();
});
$('cFillClearOne').addEventListener('click', () => applyFill(''));
$('cFillClose').addEventListener('click', closeFill);
$('cFillOpts').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) applyFill(b.dataset.v); });
$('cResetFills').addEventListener('click', () => { chargeFills = {}; closeFill(); renderCharge(); });

function renderExamples() {
  const t = findTemplate(chargeRow.section, chargeRow.act.id);
  const list = (t && t.examples) || [];
  $('cExWrap').hidden = !list.length;
  $('cExCount').textContent = list.length ? `${list.length}` : '';
  $('cExamples').innerHTML = list.map((ex, i) => `
    <details class="group disclosure ex">
      <summary><span class="ex-title">${esc(ex.title)}</span></summary>
      <div class="pad">
        <p class="ex-scenario">${esc(ex.scenario)}</p>
        <div class="charge-text sample" id="cEx${i}">${buildCharge(chargeRow, true, ex).html}</div>
        ${ex.changes ? `<p class="ex-changes"><b>What changes:</b> ${esc(ex.changes)}</p>` : ''}
        ${(ex.tips || []).length ? `<ul class="notes">${ex.tips.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
        <div class="actions tight"><button type="button" class="btn tinted" data-ex="${i}">Copy this charge</button></div>
      </div>
    </details>`).join('');
  $('cExamples').querySelectorAll('[data-ex]').forEach((b) => b.addEventListener('click', () => copyText(plainOf(`cEx${b.dataset.ex}`), 'Example copied')));
}
function plainOf(id) { return $(id).textContent.replace(/[ \t]+\n/g, '\n').trim(); }

/* ---------- NPC finder ---------- */
let npc = null;
let npcBound = false;
async function loadNpc() {
  if (!npcBound) {
    npcBound = true;
    $('npcForm').addEventListener('submit', (e) => { e.preventDefault(); if (npc) npcSearch($('npcInput').value); else outdated(); });
  }
  if (npc) return;
  const b = await getBundle();
  if (!b.npcGeo || !b.npcNames) { outdated(); return; }
  npc = { geo: b.npcGeo, names: b.npcNames };
  $('npcMeta').textContent = `Boundaries: ${npc.geo.source}, updated ${npc.geo.sourceUpdated}. NPC names are expanded from the codes in that file; codes without a confirmed name are shown as-is.`;
  loadPostal().then((p) => { $('npcMeta').textContent += ` Addresses: ${p.count.toLocaleString('en-SG')} postal codes, ${p.source}`; }).catch(() => {});
  $('npcStatus').textContent = 'Enter a 6-digit postal code, an address, or coordinates.';
}
function outdated() {
  $('npcStatus').innerHTML = 'This copy of the app is out of date. <button type="button" class="text-btn" id="forceUpdate">Update now</button>';
  $('forceUpdate').addEventListener('click', forceUpdate);
}
async function forceUpdate() {
  try {
    if ('caches' in window) await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
    if (navigator.serviceWorker) await Promise.all((await navigator.serviceWorker.getRegistrations()).map((r) => r.unregister()));
  } catch (_) {}
  location.reload();
}
function inRing(x, y, r) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function edgeDistM(lat, lng, poly) {
  const kx = 111320 * Math.cos((lat * Math.PI) / 180), ky = 110574;
  let best = Infinity;
  for (const ring of poly) {
    for (let i = 1; i < ring.length; i++) {
      const ax = (ring[i - 1][0] - lng) * kx, ay = (ring[i - 1][1] - lat) * ky;
      const bx = (ring[i][0] - lng) * kx, by = (ring[i][1] - lat) * ky;
      const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
      const t = L ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L)) : 0;
      best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
    }
  }
  return best;
}
function locate(lat, lng) {
  const hits = [];
  for (const f of npc.geo.features) {
    for (const poly of f.polys) {
      if (inRing(lng, lat, poly[0]) && !poly.slice(1).some((h) => inRing(lng, lat, h))) {
        hits.push({ f, dist: edgeDistM(lat, lng, poly) });
      }
    }
  }
  return hits;
}
function npcLabel(f) {
  const code = f.npc || f.division || 'Unknown';
  const name = npc.names.npcs[code];
  const div = f.div ? (npc.names.divisions[f.div] || `${f.div} Division`) : '';
  return { title: name || code, code: name ? code : '', div, sector: !f.npc };
}
function renderNpcRows(items) {
  $('npcResults').innerHTML = items.map((it) => {
    const hits = locate(it.lat, it.lng);
    const maps = `https://www.google.com/maps?q=${it.lat},${it.lng}`;
    let body;
    if (!hits.length) {
      body = '<div class="npc-name">Outside mapped NPC boundaries</div><div class="warn">This point is not inside any boundary in the data file. Check the location.</div>';
    } else {
      body = hits.map((h) => {
        const l = npcLabel(h.f);
        return `<div class="npc-name">${esc(l.title)}</div>
          <div class="npc-sub">${[l.code, l.div].filter(Boolean).map(esc).join(' · ') || '&nbsp;'}</div>
          ${l.sector ? '<div class="warn">This area is a sector in the boundary data, with no NPC named.</div>' : ''}
          ${h.dist < 50 ? `<div class="warn">About ${Math.round(h.dist)} m from a boundary. Confirm the exact location.</div>` : ''}`;
      }).join('');
      if (hits.length > 1) body += '<div class="warn">This point falls inside more than one boundary.</div>';
    }
    return `<div class="npc-row"><div class="npc-addr">${esc(it.label)}</div>${body}
      <div class="links"><a href="${maps}" target="_blank" rel="noopener">View on map</a><span class="secondary">${it.lat.toFixed(5)}, ${it.lng.toFixed(5)}</span></div></div>`;
  }).join('');
}
/* Postal codes: data/geo/postal.json, loaded on first search and kept on the device. */
let postal = null;
function loadPostal() {
  return postal || (postal = fetch('data/geo/postal.json').then((r) => {
    if (!r.ok) throw new Error(`postal ${r.status}`);
    return r.json();
  }).then((d) => {
    const lines = d.rows.split('\n');
    const idx = new Map();
    lines.forEach((l, i) => idx.set(l.slice(0, 6), i));
    return { ...d, lines, idx };
  }).catch((err) => { postal = null; throw err; }));
}
function postalRow(line) {
  const [code, lat, lng, addr] = line.split('|');
  return { code, lat: +lat, lng: +lng, label: `${addr ? `${addr}, ` : ''}Singapore ${code}` };
}
const ABBR = {
  AVE: 'AVENUE', AV: 'AVENUE', ST: 'STREET', RD: 'ROAD', DR: 'DRIVE', CRES: 'CRESCENT', CRS: 'CRESCENT', CL: 'CLOSE',
  LOR: 'LORONG', LRG: 'LORONG', JLN: 'JALAN', BT: 'BUKIT', TG: 'TANJONG', UPP: 'UPPER', UP: 'UPPER', NTH: 'NORTH',
  STH: 'SOUTH', CTRL: 'CENTRAL', CTR: 'CENTRE', PK: 'PARK', PL: 'PLACE', TER: 'TERRACE', TERR: 'TERRACE', HTS: 'HEIGHTS',
  GDNS: 'GARDENS', GDN: 'GARDEN', SQ: 'SQUARE', BLVD: 'BOULEVARD', HWY: 'HIGHWAY', LK: 'LINK', WK: 'WALK', RISE: 'RISE',
  AMK: 'ANG MO KIO', CCK: 'CHOA CHU KANG', TPY: 'TOA PAYOH', BB: 'BUKIT BATOK', BP: 'BUKIT PANJANG', JW: 'JURONG WEST',
  JE: 'JURONG EAST', SK: 'SENGKANG', PG: 'PUNGGOL', YS: 'YISHUN', HG: 'HOUGANG', TAMP: 'TAMPINES', IND: 'INDUSTRIAL',
};
function addrTokens(q) {
  let t = q.toUpperCase().replace(/SINGAPORE\s*\d{6}/g, ' ').replace(/[^A-Z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
  t = t.filter((w) => !['BLK', 'BLOCK', 'SINGAPORE', 'S', 'NO'].includes(w));
  return t.flatMap((w) => (ABBR[w] || w).split(' '));
}
function searchAddress(p, q) {
  const words = addrTokens(q);
  if (!words.length) return [];
  const blk = /^\d+[A-Z]?$/.test(words[0]) ? words[0] : null;
  const rest = blk ? words.slice(1) : words;
  if (!rest.length) return [];
  const res = [];
  for (const line of p.lines) {
    const addr = line.slice(line.indexOf('|', line.indexOf('|', 7) + 1) + 1);
    const pad = ` ${addr} `;
    if (blk && !addr.startsWith(`${blk} `)) continue;
    if (rest.every((w) => (/^\d/.test(w) ? pad.includes(` ${w} `) : pad.includes(` ${w}`)))) {
      res.push(line);
      if (res.length > 200) break;
    }
  }
  return res;
}
async function npcSearch(q) {
  q = q.trim();
  if (!q) return;
  const m = q.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (m) {
    const lat = +m[1], lng = +m[2];
    $('npcStatus').textContent = 'Coordinates entered';
    renderNpcRows([{ label: `${lat}, ${lng}`, lat, lng }]);
    return;
  }
  $('npcStatus').textContent = 'Looking up…';
  $('npcResults').innerHTML = '';
  let p;
  try { p = await loadPostal(); } catch (err) {
    console.warn(err);
    $('npcStatus').innerHTML = 'The postal code list has not been downloaded to this device yet. Connect to the internet once and try again, or enter coordinates, e.g. <code>1.3691, 103.8483</code>.';
    return;
  }
  const gmaps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${q} Singapore`)}`;
  const notFound = (what) => {
    $('npcStatus').innerHTML = `${what} Newer buildings may be missing from the list (data from ${esc(p.sourceUpdated)}). Find it on <a href="${gmaps}" target="_blank" rel="noopener">Google Maps</a>, copy the coordinates and enter them here.`;
  };
  const code = q.replace(/\s+/g, '').replace(/^S(?=\d{6}$)/i, '');
  if (/^\d{6}$/.test(code)) {
    const i = p.idx.get(code);
    if (i == null) { notFound(`Postal code ${esc(code)} is not in the list.`); return; }
    $('npcStatus').textContent = 'Found in the postal code list';
    renderNpcRows([postalRow(p.lines[i])]);
    return;
  }
  const hits = searchAddress(p, q);
  if (!hits.length) { notFound(`No address found for “${esc(q)}”.`); return; }
  const shown = hits.slice(0, 8).map(postalRow);
  $('npcStatus').textContent = hits.length > shown.length ? `Showing ${shown.length} of ${hits.length > 200 ? 'over 200' : hits.length} matches. Add a block number or postal code to narrow it down.` : `${shown.length} match${shown.length === 1 ? '' : 'es'}`;
  renderNpcRows(shown);
}

/* ---------- exhibit application helper ---------- */
function renderHelper(h) {
  if (!h) { $('helper').hidden = true; return; }
  const label = { verified: 'Verified', pending: 'Check CPC text', tip: 'Practice tip' };
  $('hIntro').textContent = h.intro;
  $('hScenario').innerHTML = h.scenarios.map((x) => `<option value="${esc(x.id)}">${esc(x.label)}</option>`).join('');
  const steps = () => {
    const sc = h.scenarios.find((x) => x.id === $('hScenario').value) || h.scenarios[0];
    $('hSteps').innerHTML = sc.steps.map((st) => `<li><p>${esc(st.text)}</p><span class="badge ${st.status}">${label[st.status]}</span></li>`).join('');
  };
  const deadline = () => {
    const v = $('hDate').value; const box = $('hDeadline');
    if (!v) { box.hidden = true; return; }
    const [y, m, d] = v.split('-').map(Number);
    const due = new Date(Date.UTC(y + 1, m - 1, d));
    if (due.getUTCMonth() !== m - 1) due.setUTCDate(0); // 29 Feb -> 28 Feb
    const today = new Date(); const t = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
    const days = Math.round((due - t) / 864e5);
    const fmt = due.toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    box.className = `deadline ${days < 0 ? 'past' : days <= 60 ? 'soon' : ''}`;
    box.innerHTML = `<span>Latest date for the s.370(1)(b) report to court</span><b>${fmt}</b><span>${days < 0 ? `${-days} days overdue` : days === 0 ? 'Due today' : `${days} days left`} · report earlier if the item stops being relevant</span>`;
    box.hidden = false;
  };
  $('hScenario').addEventListener('change', steps);
  $('hDate').addEventListener('input', deadline);
  // The notes template was replaced by the report draft in js/exhibits.js; keep this working if an older page still has it.
  if ($('hTemplate')) {
    $('hTemplate').textContent = h.template.map((f) => `${f}:\n`).join('\n');
    $('hCopy').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText($('hTemplate').textContent); toast('Template copied'); } catch (_) { toast('Copy failed'); }
    });
  }
  steps();
}

/* ---------- data source: plain files (dev) or encrypted vault (published) ---------- */
let bundlePromise = null;
let unlockResolve;
const unlocked = new Promise((res) => { unlockResolve = res; });
function getBundle() { return bundlePromise || (bundlePromise = loadBundle()); }

async function loadBundle() {
  const res = await fetch('data/vault.json', { cache: 'no-cache' });
  if (res.ok) return unlocked; // published build: wait for the password
  const acts = await fetch('data/acts.json').then((r) => r.json());
  const lists = await Promise.all(acts.map((a) => fetch(`data/acts/${a.id}.json`).then((r) => (r.ok ? r.json() : []))));
  const [guide, charges, meta, npcGeo, npcNames] = await Promise.all(['data/guides/cpc-part19.json', 'data/guides/charges.json', 'data/meta.json', 'data/geo/npc.json', 'data/geo/npc-names.json']
    .map((u) => fetch(u).then((r) => r.json())));
  return { acts, lists, guide, charges, meta, npcGeo, npcNames };
}

const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function decryptVault(vault, password) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: b64(vault.salt), iterations: vault.iterations, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(vault.iv) }, key, b64(vault.data));
  return JSON.parse(new TextDecoder().decode(plain));
}

async function setupLock() {
  const res = await fetch('data/vault.json', { cache: 'no-cache' }).catch(() => null);
  if (!res || !res.ok) return;
  const vault = await res.json();
  const lock = $('lock'); const form = $('lockForm'); const input = $('lockInput'); const msg = $('lockMsg');
  document.body.classList.add('locked');
  lock.hidden = false;
  const tryPw = async (pw, silent) => {
    try {
      const bundle = await decryptVault(vault, pw);
      try { sessionStorage.setItem('legis-pw', pw); } catch (_) {}
      lock.hidden = true; document.body.classList.remove('locked');
      unlockResolve(bundle);
      return true;
    } catch (_) {
      if (!silent) { msg.textContent = 'Incorrect password.'; input.select(); }
      return false;
    }
  };
  let saved = null; try { saved = sessionStorage.getItem('legis-pw'); } catch (_) {}
  if (saved && await tryPw(saved, true)) return;
  input.focus();
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); msg.textContent = 'Unlocking…';
    await tryPw(input.value, false);
  });
}

let rowsReadyResolve;
const rowsReady = new Promise((res) => { rowsReadyResolve = res; });
async function init() {
  try {
    const { acts, lists, charges: ch, meta } = await getBundle();
    charges = ch;
    if (meta && meta.asOf) $('asOf').textContent = meta.asOf;
    state.acts = acts;
    acts.forEach((a, i) => {
      state.byId[a.id] = a;
      lists[i].forEach((row) => {
        row.act = a;
        row._order = state.rows.length;
        row._hay = [row.section, row.offence, row.punishment, a.short, a.name, a.code, ...(a.aliases || [])].join(' ').toLowerCase();
        state.rows.push(row);
      });
    });
    rowsReadyResolve();
    renderChips();
    els.qAct.innerHTML = '<option value="">Another Act (not listed)</option>'
      + acts.filter((a) => a.id !== 'PC1871').map((a) => `<option value="${a.id}">${esc(a.name)}</option>`).join('');
    renderQuick();
    els.stats.textContent = `${state.rows.length.toLocaleString()} offences across ${acts.length} statutes`;
    const m = location.hash.match(/^#([A-Z0-9]+)\/(.+)$/);
    if (m) {
      const sec = decodeURIComponent(m[2]);
      const r = state.rows.find((x) => x.act.id === m[1] && x.section === sec);
      if (r) { els.search.value = r.section; state.filter = 'all'; renderResults(); select(r); return; }
    }
    renderResults();
  } catch (err) {
    console.error(err);
    els.count.textContent = 'Could not load data — please refresh.';
  }
}
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // When a new version takes over, reload once so the page and its data match.
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloaded) { reloaded = true; location.reload(); }
  });
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
    .then((r) => r.update()).catch(() => {}));
}
setupLock();
showView();
init();
