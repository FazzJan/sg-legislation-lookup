/* Case property drafting: exhibit descriptions and a draft s.370(1) report to court.
   Runs on the device only. Nothing typed here is saved or sent anywhere; it is lost on reload.
   Statutory references: CPC 2010 ss.35, 78, 370 to 372 (version in force from 15 Sep 2026). */
(() => {
  const el = (id) => document.getElementById(id);
  const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const say = (m) => { if (typeof toast === 'function') toast(m); };

  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const inWords = (n) => (n <= 20 ? WORDS[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? `-${WORDS[n % 10]}` : '') : String(n));
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  // "One (1)", "Twelve (12)"; counts above 99 stay as digits.
  const count = (n, upper = true) => {
    n = Math.max(1, parseInt(n, 10) || 1);
    const w = n < 100 ? `${inWords(n)} (${n})` : String(n);
    return upper ? cap(w) : w;
  };
  const plural = (n, one, many) => ((parseInt(n, 10) || 1) === 1 ? one : many || `${one}s`);
  const join = (parts) => parts.filter((x) => x && String(x).trim()).join(' ');
  const money = (x) => `S$${Number(x).toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  /* ---------- exhibit types ---------- */
  // Each type: fields shown for it, and a describe() that writes the standard description.
  const TYPES = {
    phone: {
      label: 'Mobile phone',
      fields: [['colour', 'Colour', 'black'], ['make', 'Make', 'Apple'], ['model', 'Model', 'iPhone 15'], ['imei', 'IMEI (one or two)', '356789101234567'], ['extra', 'Condition, case, SIM', 'with a cracked screen, in a clear case']],
      describe: (v) => `${join([count(v.qty), v.colour, v.make, v.model, plural(v.qty, 'mobile phone')])}${v.imei ? `, IMEI ${v.imei}` : ''}${v.extra ? `, ${v.extra}` : ''}`,
    },
    cash: {
      label: 'Cash',
      fields: [['currency', 'Currency', 'S$'], ['notes', 'Notes and coins (value × number)', '50x10, 10x3, 1x2'], ['extra', 'Where found or how bundled', 'in a brown envelope']],
      describe: (v) => {
        const cur = (v.currency || 'S$').trim();
        const parts = String(v.notes || '').split(/[,;]+/).map((p) => p.trim().match(/^(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+)$/i)).filter(Boolean);
        if (!parts.length) return `Cash${v.extra ? `, ${v.extra}` : ''}`;
        const total = parts.reduce((t, m) => t + Number(m[1]) * Number(m[2]), 0);
        const items = parts.map((m) => {
          const d = Number(m[1]); const n = Number(m[2]);
          const kind = cur === 'S$' && d < 2 ? plural(n, 'coin') : plural(n, 'note');
          return `${count(n, false)} ${cur}${m[1]} ${kind}`;
        });
        const list = items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}` : items[0];
        const tot = cur === 'S$' ? money(total) : `${cur}${total.toLocaleString('en-SG', { minimumFractionDigits: 2 })}`;
        return `Cash amounting to ${tot}, comprising ${list}${v.extra ? `, ${v.extra}` : ''}`;
      },
      value: (v) => {
        if ((v.currency || 'S$').trim() !== 'S$') return null;
        const parts = String(v.notes || '').split(/[,;]+/).map((p) => p.trim().match(/^(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+)$/i)).filter(Boolean);
        return parts.length ? parts.reduce((t, m) => t + Number(m[1]) * Number(m[2]), 0) : null;
      },
    },
    card: {
      label: 'Bank or payment card',
      fields: [['bank', 'Issuer', 'DBS'], ['kind', 'Card type', 'Visa debit card'], ['last4', 'Last 4 digits only', '1234'], ['name', 'Name on card', 'TAN AH KOW']],
      describe: (v) => `${join([count(v.qty), v.bank, v.kind || plural(v.qty, 'card')])}${v.last4 ? ` ending ${String(v.last4).replace(/\D/g, '').slice(-4)}` : ''}${v.name ? ` bearing the name "${v.name}"` : ''}`,
    },
    jewellery: {
      label: 'Jewellery or watch',
      fields: [['metal', 'Material or purity', '916 gold'], ['item', 'Item', 'chain'], ['detail', 'Details (design, stones, brand, serial)', 'with a heart-shaped pendant'], ['weight', 'Weight (g)', '12.3']],
      describe: (v) => `${join([count(v.qty), v.metal, v.qty > 1 ? `${v.item || 'item'}s` : v.item || 'item'])}${v.detail ? ` ${v.detail}` : ''}${v.weight ? `, weighing about ${v.weight} g` : ''}`,
    },
    vehicle: {
      label: 'Vehicle or bicycle',
      fields: [['colour', 'Colour', 'white'], ['make', 'Make and model', 'Toyota Corolla Altis'], ['kind', 'Type', 'motor car'], ['plate', 'Registration number', 'SMK2286T'], ['chassis', 'Chassis or frame number', 'JTDKB20U183045127']],
      describe: (v) => `${join([count(v.qty), v.colour, v.make, v.kind || 'vehicle'])}${v.plate ? ` bearing registration number ${v.plate}` : ''}${v.chassis ? ` (chassis number ${v.chassis})` : ''}`,
    },
    drugs: {
      label: 'Suspected drugs (before analysis)',
      fields: [['packing', 'Packing', 'zip-lock bag'], ['contents', 'Contents as seen', 'a crystalline substance'], ['gross', 'Gross weight (g)', '5.2'], ['found', 'Where found', 'in the left trouser pocket of the accused']],
      describe: (v) => `${join([count(v.qty), v.packing || plural(v.qty, 'packet')])} containing ${v.contents || 'a substance'} suspected to be a controlled drug${v.gross ? `, gross weight about ${v.gross} g` : ''}${v.found ? `, found ${v.found}` : ''}`,
      note: 'Describe what is seen, not the drug. Use the HSA analyst\'s description in the charge once the report is out.',
    },
    weapon: {
      label: 'Knife or weapon',
      fields: [['item', 'Item', 'kitchen knife'], ['detail', 'Details (colour, handle, markings)', 'with a black plastic handle'], ['length', 'Blade or overall length (cm)', '20'], ['found', 'Where found', 'under the driver\'s seat of the car']],
      describe: (v) => `${join([count(v.qty), v.qty > 1 ? `${v.item || 'item'}s` : v.item || 'item'])}${v.detail ? ` ${v.detail}` : ''}${v.length ? `, about ${v.length} cm long` : ''}${v.found ? `, found ${v.found}` : ''}`,
    },
    computer: {
      label: 'Computer or storage device',
      fields: [['colour', 'Colour', 'silver'], ['make', 'Make and model', 'Lenovo ThinkPad E14'], ['kind', 'Type', 'laptop computer'], ['serial', 'Serial number', 'PF3XK2LM'], ['extra', 'Data or accessories', 'with its charger']],
      describe: (v) => `${join([count(v.qty), v.colour, v.make, v.kind || 'device'])}${v.serial ? `, serial number ${v.serial}` : ''}${v.extra ? `, ${v.extra}` : ''}`,
      note: 'If an offence was committed in respect of the data, or the data was used for an offence, the court can order the data deleted and the device returned (s.370(2)(a)).',
    },
    document: {
      label: 'Document or card (ID, passport, etc.)',
      fields: [['kind', 'Document', 'Singapore passport'], ['number', 'Number', 'K1234567A'], ['name', 'In the name of', 'Tan Ah Kow'], ['extra', 'Other details', 'expiring on 3 March 2030']],
      describe: (v) => `${join([count(v.qty), v.kind || plural(v.qty, 'document')])}${v.number ? ` numbered ${v.number}` : ''}${v.name ? ` in the name of ${v.name}` : ''}${v.extra ? `, ${v.extra}` : ''}`,
    },
    other: {
      label: 'Other',
      fields: [['item', 'Description', 'black Nike sling bag containing a wallet and keys']],
      describe: (v) => join([count(v.qty), v.item || 'item']),
    },
  };

  const POWERS = [
    ['35a', 's.35(1)(a): property in respect of which an offence is suspected to have been committed'],
    ['35b', 's.35(1)(b): property suspected to have been used or intended to be used to commit an offence'],
    ['35c', 's.35(1)(c): property suspected to constitute evidence of an offence'],
    ['35-2', 's.35(2): written order to a financial institution (Inspector and above)'],
    ['78', 's.78(1) or (1A): placed in safe custody on search of an arrested person'],
    ['other', 'Another written law (name it in the notes)'],
  ];
  const STATUS = [
    ['relevant', 'Still relevant to an investigation, inquiry, trial or other proceeding'],
    ['done', 'No longer relevant'],
    ['continued', 'Not otherwise relevant, but continued seizure needed: tracing the owner or an absconded suspect (s.370(3)(c))'],
  ];
  // s.370(2) orders, worded as in the section.
  const ORDERS = [
    ['', 'None: ask the court not to dispose of it yet (s.370(3))'],
    ['a1', 's.370(2)(a)(i): delete the data and deliver the computer to the person entitled'],
    ['a2', 's.370(2)(a)(ii): delete the data; custody and production of the computer (person entitled unknown)'],
    ['b', 's.370(2)(b): disposal as the court thinks fit (offence committed in respect of it, or used or intended for an offence)'],
    ['c', 's.370(2)(c): disposal as the court thinks fit (what offence property was converted or exchanged into)'],
    ['d', 's.370(2)(d): disposal as the court thinks fit (person entitled consents to compensation, restitution or forfeiture)'],
    ['e1', 's.370(2)(e)(i): delivery to the person entitled to possession'],
    ['e2', 's.370(2)(e)(ii): custody and production (person entitled cannot be ascertained or found)'],
  ];

  let seq = 0;
  const exhibits = [];
  const blank = () => ({ uid: ++seq, type: 'phone', qty: 1, v: {}, mark: '', seal: '', date: '', place: '', officer: '', power: '35c', value: '', owner: '', basis: '', status: 'relevant', order: '', reason: '', _open: false });

  const describe = (x) => {
    const t = TYPES[x.type] || TYPES.other;
    let d = t.describe({ ...x.v, qty: x.qty });
    if (x.seal) d += `, sealed in tamper-evident bag ${x.seal}`;
    return d;
  };
  const valueOf = (x) => {
    if (x.value !== '' && !Number.isNaN(Number(x.value))) return Number(x.value);
    const t = TYPES[x.type];
    return t && t.value ? t.value(x.v) : null;
  };
  const markOf = (x, i) => x.mark || `${el('exPrefix').value || 'A'}${i + 1}`;
  const fmtDate = (s) => {
    if (!s) return '';
    const [y, m, d] = s.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  };
  const oneYear = (s) => {
    if (!s) return null;
    const [y, m, d] = s.split('-').map(Number);
    const due = new Date(Date.UTC(y + 1, m - 1, d));
    if (due.getUTCMonth() !== m - 1) due.setUTCDate(0); // 29 Feb -> 28 Feb
    return due;
  };

  /* ---------- exhibit cards (preserves open details on every re-render) ---------- */
  function snapshotOpenStates() {
    el('exList').querySelectorAll('.ex-card').forEach((node) => {
      const x = exhibits.find((y) => y.uid === +node.dataset.uid);
      const det = node.querySelector('details.ex-more');
      if (x && det) x._open = det.open;
    });
  }
  function fieldInput(x, key, label, ph, kind = 'text') {
    const val = key.startsWith('v.') ? x.v[key.slice(2)] : x[key];
    return `<label>${h(label)}<input type="${kind}" data-k="${h(key)}" value="${h(val ?? '')}" placeholder="${h(ph || '')}" autocomplete="off" spellcheck="false"></label>`;
  }
  function select(x, key, label, opts) {
    return `<label>${h(label)}<select data-k="${key}">${opts.map(([v, t]) => `<option value="${h(v)}"${x[key] === v ? ' selected' : ''}>${h(t)}</option>`).join('')}</select></label>`;
  }
  function card(x, i) {
    const t = TYPES[x.type];
    const isOpen = x._open || !!x.date;
    return `<article class="ex-card group pad" data-uid="${x.uid}">
      <header class="ex-head">
        <b class="ex-mark">Exhibit ${h(markOf(x, i))}</b>
        <span class="ex-actions">
          <button type="button" class="text-btn" data-act="copy">Copy description</button>
          <button type="button" class="text-btn" data-act="dup">Duplicate</button>
          <button type="button" class="text-btn danger" data-act="del" aria-label="Remove exhibit ${h(markOf(x, i))}">Remove</button>
        </span>
      </header>
      <p class="ex-desc" aria-live="polite">${h(describe(x))}</p>
      ${t.note ? `<p class="ex-note">${h(t.note)}</p>` : ''}
      <div class="form-grid">
        ${select(x, 'type', 'Type', Object.entries(TYPES).map(([k, v]) => [k, v.label]))}
        ${x.type === 'cash' ? '' : fieldInput(x, 'qty', 'Quantity', '1', 'number')}
        ${t.fields.map(([k, l, ph]) => fieldInput(x, `v.${k}`, l, ph)).join('')}
        ${fieldInput(x, 'mark', 'Exhibit mark (blank = automatic)', markOf(x, i))}
        ${fieldInput(x, 'seal', 'Bag or seal number', 'SPF 1234567')}
      </div>
      <details class="inner-disclosure ex-more"${isOpen ? ' open' : ''}>
        <summary>Seizure and disposal details</summary>
        <div class="form-grid">
          <label>Date of seizure<input type="date" data-k="date" value="${h(x.date)}"></label>
          ${fieldInput(x, 'place', 'Place of seizure', 'Blk 123 Ang Mo Kio Avenue 3 #01-234')}
          ${fieldInput(x, 'officer', 'Seized by', 'SSgt Tan Wei Ming')}
          ${select(x, 'power', 'Power used', POWERS)}
          ${fieldInput(x, 'value', 'Estimated value (S$)', TYPES[x.type].value ? 'worked out from the cash' : '800', 'number')}
          ${fieldInput(x, 'owner', 'Person believed entitled (name, ID)', 'Tan Ah Kow, NRIC No. S1234567A')}
          ${fieldInput(x, 'basis', 'Basis of entitlement', 'receipt and his statement')}
          ${select(x, 'status', 'Status', STATUS)}
          ${select(x, 'order', 'Order sought', ORDERS)}
          ${fieldInput(x, 'reason', 'Why still relevant, or other notes', 'needed as evidence at trial')}
        </div>
      </details>
    </article>`;
  }
  function renderCards() {
    snapshotOpenStates();
    el('exList').innerHTML = exhibits.map(card).join('');
    el('exEmpty').hidden = exhibits.length > 0;
    renderReport();
  }
  function refreshCard(x) {
    const i = exhibits.indexOf(x);
    const node = el('exList').querySelector(`[data-uid="${x.uid}"]`);
    if (!node) return;
    node.querySelector('.ex-desc').textContent = describe(x);
    node.querySelector('.ex-mark').textContent = `Exhibit ${markOf(x, i)}`;
    renderReport();
  }

  /* ---------- report ---------- */
  function suggestOrder(x) {
    if (x.status !== 'done') return '';
    if (x.type === 'drugs' || x.type === 'weapon') return 'b';
    if (x.type === 'computer') return x.owner ? 'a1' : 'a2';
    return x.owner ? 'e1' : 'e2';
  }
  function renderReport() {
    const c = (id) => el(id).value.trim();
    const lines = [];
    const P = (s = '') => lines.push(s);
    P('REPORT OF SEIZURE OF PROPERTY TO THE RELEVANT COURT');
    P('Criminal Procedure Code 2010, section 370(1)');
    P('[Draft for the investigation officer\'s notes. Not the prescribed form; use your agency\'s template.]');
    P();
    P(`Case reference: ${c('rCase') || '[case / IP reference]'}`);
    P(`Offence(s) investigated: ${c('rOffence') || '[offence and section]'}`);
    P(`Reporting officer: ${c('rOfficer') || '[name, rank, unit]'}`);
    P(`Relevant court: ${c('rCourt') || '[trial or inquiry court; otherwise a Magistrate\'s Court (s.370(6))]'}`);
    P(`Date of report: ${fmtDate(el('rDate').value) || '[date]'}`);
    P();
    if (!exhibits.length) { P('[Add the exhibits above.]'); el('rOut').textContent = lines.join('\n'); el('rDeadline').hidden = true; return; }

    const dates = exhibits.map((x) => oneYear(x.date)).filter(Boolean);
    const earliest = dates.length ? new Date(Math.min(...dates)) : null;
    P('1. Property seized');
    exhibits.forEach((x, i) => {
      const n = `1.${i + 1}`;
      P();
      P(`${n} Exhibit ${markOf(x, i)}: ${describe(x)}.`);
      const pw = POWERS.find(([k]) => k === x.power);
      const seized = [x.date ? `on ${fmtDate(x.date)}` : '', x.place ? `at ${x.place}` : '', x.officer ? `by ${x.officer}` : ''].filter(Boolean).join(' ');
      const power = !pw ? '[power]'
        : pw[0] === 'other' ? '[name the power and written law]'
        : `${pw[1].replace(/^s\./, 'section ').replace(/: /, ' of the Criminal Procedure Code 2010 (')})`;
      P(`     Seized ${seized || '[date, place, officer]'}, under ${power}.`);
      const due = oneYear(x.date);
      if (due) P(`     Latest date for this report: ${due.toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })} (one year after seizure, s.370(1)(b)).`);
      const val = valueOf(x);
      if (val != null) P(`     Estimated value: ${money(val)}.`);
      P(`     Person believed entitled to possession: ${x.owner || 'not known'}${x.basis ? ` (basis: ${x.basis})` : ''}.`);
    });

    P();
    P('2. Status and orders sought');
    exhibits.forEach((x, i) => {
      P();
      const st = x.status;
      const ord = x.order || suggestOrder(x);
      const ordText = (ORDERS.find(([k]) => k === ord) || ORDERS[0])[1];
      if (st === 'relevant') {
        P(`2.${i + 1} Exhibit ${markOf(x, i)} remains relevant${x.reason ? `: ${x.reason}` : ' [state why]'}. The court is asked not to dispose of it while it is relevant to any investigation, inquiry, trial or other proceeding (s.370(3)(b)).`);
      } else if (st === 'continued') {
        P(`2.${i + 1} Exhibit ${markOf(x, i)}: application for continued seizure under s.370(3)(c). Pending investigation${x.reason ? `: ${x.reason}` : ' [to locate or identify the person entitled, or into an absconded suspect]'}. Continued seizure will not cause injustice to any person entitled to possession [state why].`);
      } else {
        P(`2.${i + 1} Exhibit ${markOf(x, i)} is no longer relevant to any investigation, inquiry, trial or other proceeding${x.reason ? ` (${x.reason})` : ''}. Order sought: ${ordText.replace(/^s\.370\(2\)/, 'section 370(2)')}${x.order ? '' : ' [suggested; confirm]'}.`);
        const val = valueOf(x);
        if (ord === 'e1' && val != null && val < 500) P('     Note: if the person entitled does not collect it, the court may sell property it values under $500 at any time (s.371(4)).');
        if (ord === 'e2' && val != null && x.type !== 'cash') {
          P(val >= 1000
            ? '     Note: if the court directs custody under s.372(1), the public notice must be published in the Gazette or a daily newspaper, as the value is $1,000 or more (s.372(2)).'
            : '     Note: property worth under $1,000 in the opinion of the head of the agency may be sold at any time, with s.372 then applying to the proceeds (s.372(4)).');
        }
      }
    });
    P();
    P('3. Attachments');
    P(`${c('rAttach') || '[photographs, receipts, statements of the person entitled, seizure list]'}`);
    P();
    P(`${c('rOfficer') || '[Reporting officer]'}`);
    el('rOut').textContent = lines.join('\n');

    const box = el('rDeadline');
    if (earliest) {
      const today = new Date(); const t = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
      const days = Math.round((earliest - t) / 864e5);
      box.className = `deadline ${days < 0 ? 'past' : days <= 60 ? 'soon' : ''}`;
      box.innerHTML = `<span>Earliest one-year report date (s.370(1)(b))</span><b>${h(earliest.toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }))}</b><span>${days < 0 ? `${-days} days overdue` : days === 0 ? 'Due today' : `${days} days left`} · report earlier once an exhibit is no longer relevant</span>`;
      box.hidden = false;
    } else box.hidden = true;
  }

  /* ---------- wiring ---------- */
  function onInput(e) {
    const node = e.target.closest('[data-uid]');
    const k = e.target.dataset.k;
    if (!node || !k) return;
    const x = exhibits.find((y) => y.uid === +node.dataset.uid);
    if (!x) return;
    if (k.startsWith('v.')) x.v[k.slice(2)] = e.target.value;
    else x[k] = k === 'qty' ? Math.max(1, parseInt(e.target.value, 10) || 1) : e.target.value;
    if (k === 'type') { x.v = {}; renderCards(); return; }
    if (k === 'status' && e.target.value === 'done' && !x.order) {
      x.order = suggestOrder(x);
      node.querySelector('[data-k="order"]').value = x.order;
    }
    refreshCard(x);
  }
  async function copy(text, msg) {
    try { await navigator.clipboard.writeText(text); say(msg); } catch (_) { say('Copy failed'); }
  }
  function onClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const node = b.closest('[data-uid]');
    const x = exhibits.find((y) => y.uid === +node.dataset.uid);
    const i = exhibits.indexOf(x);
    if (b.dataset.act === 'copy') copy(describe(x), 'Description copied');
    if (b.dataset.act === 'dup') { snapshotOpenStates(); exhibits.splice(i + 1, 0, { ...x, uid: ++seq, v: { ...x.v }, mark: '', _open: x._open }); renderCards(); }
    if (b.dataset.act === 'del') { snapshotOpenStates(); exhibits.splice(i, 1); renderCards(); }
  }
  function init() {
    if (!el('exList')) return;
    el('exList').addEventListener('input', onInput);
    el('exList').addEventListener('change', onInput);
    el('exList').addEventListener('click', onClick);
    el('exList').addEventListener('toggle', (e) => {
      if (e.target && e.target.matches('details.ex-more')) {
        const node = e.target.closest('[data-uid]');
        const x = node && exhibits.find((y) => y.uid === +node.dataset.uid);
        if (x) x._open = e.target.open;
      }
    }, true);
    el('exAdd').addEventListener('click', () => {
      const x = blank();
      const last = exhibits[exhibits.length - 1];
      if (last) Object.assign(x, { date: last.date, place: last.place, officer: last.officer, power: last.power });
      exhibits.push(x);
      renderCards();
      const cards = el('exList').querySelectorAll('.ex-card');
      const sel = cards[cards.length - 1] && cards[cards.length - 1].querySelector('select');
      if (sel) sel.focus();
    });
    el('exPrefix').addEventListener('input', () => {
      // Update marks & report without collapsing cards or losing prefix focus
      el('exList').querySelectorAll('.ex-card').forEach((node, i) => {
        const x = exhibits[i];
        if (!x) return;
        const m = markOf(x, i);
        const mk = node.querySelector('.ex-mark');
        if (mk) mk.textContent = `Exhibit ${m}`;
        const minp = node.querySelector('[data-k="mark"]');
        if (minp) minp.placeholder = m;
      });
      renderReport();
    });
    el('exCopyAll').addEventListener('click', () => copy(exhibits.map((x, i) => `${markOf(x, i)}  ${describe(x)}`).join('\n'), 'Exhibit list copied'));
    ['rCase', 'rOffence', 'rOfficer', 'rCourt', 'rDate', 'rAttach'].forEach((id) => el(id).addEventListener('input', renderReport));
    el('rCopy').addEventListener('click', () => copy(el('rOut').textContent, 'Report draft copied'));
    el('exClear').addEventListener('click', () => {
      if (!exhibits.length || confirm('Clear all exhibits and report details?')) {
        exhibits.length = 0;
        ['rCase', 'rOffence', 'rOfficer', 'rCourt', 'rDate', 'rAttach'].forEach((id) => { el(id).value = ''; });
        renderCards();
      }
    });
    exhibits.push(blank());
    renderCards();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
