'use strict';
/* OSINT tab. Runs entirely in the browser: offline checks where possible, free public
   services that allow browser requests otherwise, and link-outs for the rest.
   Nothing typed here is stored or sent to this site. */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const enc = encodeURIComponent;
  const regionName = (() => {
    let dn = null;
    try { dn = new Intl.DisplayNames(['en'], { type: 'region' }); } catch (_) {}
    return (r) => { try { return (dn && r && r !== '001' && dn.of(r)) || r || 'Unknown'; } catch (_) { return r || 'Unknown'; } };
  })();

  const TABS = [
    ['phone', 'Phone', 'Phone number, e.g. 9123 4567 or +60 12 345 6789'],
    ['ip', 'IP · VPN · Tor', 'IP address or .onion address'],
    ['domain', 'Domain', 'Domain or website, e.g. example.com.sg'],
    ['email', 'Email', 'Email address'],
    ['username', 'Username', 'Username or handle, without spaces'],
    ['image', 'Image', ''],
    ['uen', 'UEN · ACRA', 'UEN or business name'],
    ['link', 'Link · URL', 'Suspicious link, e.g. https://dbs-sg.help/login'],
    ['crypto', 'Crypto wallet', 'Bitcoin, Ethereum or TRON (USDT) address'],
    ['vehicle', 'Vehicle plate', 'Plate number, e.g. SBA 1234 Z'],
    ['imei', 'IMEI', '15-digit IMEI (dial *#06# on the phone)'],
    ['nric', 'NRIC · FIN', 'NRIC or FIN, e.g. S1234567D'],
    ['mykad', 'Malaysian IC', 'MyKad number, e.g. 900101-14-5678'],
    ['bank', 'Bank account', 'Singapore bank account number'],
  ];
  let tab = 'phone';
  let bound = false;

  /* ---------------------------------------------------------------- rendering */
  function card({ title, verdict, level, rows = [], links = [], note, html, items, id }) {
    const r = rows.filter((x) => x && x[1] != null && x[1] !== '').map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    const l = links.filter(Boolean).map(([t, u, extra]) => `<a class="btn tinted small-btn" href="${esc(u)}" target="_blank" rel="noopener noreferrer"${extra || ''}>${esc(t)}</a>`).join('');
    const it = items && items.length ? `<ul class="osint-items">${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : '';
    return `<section class="group osint-card"${id ? ` id="${id}"` : ''}>
      <p class="caption">${esc(title)}</p>
      ${verdict ? `<p class="osint-verdict ${level || ''}">${esc(verdict)}</p>` : ''}
      ${r ? `<dl class="facts osint-facts">${r}</dl>` : ''}${it}${html || ''}
      ${l ? `<div class="osint-links">${l}</div>` : ''}
      ${note ? `<p class="footnote osint-note">${esc(note)}</p>` : ''}
    </section>`;
  }
  const out = (html) => { $('osintOut').innerHTML = html; };
  const status = (t) => { $('osintStatus').textContent = t || ''; };

  async function getJSON(url, opts = {}, ms = 9000) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), ms);
    try {
      const r = await fetch(url, { ...opts, signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!r.ok) return null;
      return await r.json();
    } catch (_) { return null; } finally { clearTimeout(timer); }
  }
  async function getText(url, ms = 15000) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), ms);
    try {
      const r = await fetch(url, { signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
      return r.ok ? await r.text() : null;
    } catch (_) { return null; } finally { clearTimeout(timer); }
  }
  async function doh(name, type) {
    const j = await getJSON(`https://dns.google/resolve?name=${enc(name)}&type=${type}`, {}, 6000);
    if (!j) return null;
    return (j.Answer || []).filter((a) => a.type === { A: 1, NS: 2, CNAME: 5, PTR: 12, MX: 15, TXT: 16, AAAA: 28 }[type]).map((a) => a.data.replace(/^"|"$/g, '').replace(/\.$/, ''));
  }

  /* ---------------------------------------------------------------- phone */
  const P = () => window.OSINT_PHONE || { cc: {}, meta: {}, carriers: {} };
  const TYPE_LABEL = {
    mobile: 'Mobile', fixed_line: 'Fixed line', voip: 'VoIP (internet calling)', toll_free: 'Toll-free',
    premium_rate: 'Premium rate', shared_cost: 'Shared cost', uan: 'Company number', personal_number: 'Personal number', pager: 'Pager',
  };
  const full = (pat, s) => { try { return new RegExp(`^(?:${pat})$`).test(s); } catch (_) { return false; } };

  function parsePhone(input) {
    let raw = String(input).trim().replace(/[\s\-().\/]/g, '');
    let assumed = false;
    if (raw.startsWith('00')) raw = '+' + raw.slice(2);
    if (!/^\+?\d{3,17}$/.test(raw)) return null;
    let cc, nat;
    if (raw.startsWith('+')) {
      const d = raw.slice(1);
      for (const n of [1, 2, 3]) if (P().cc[d.slice(0, n)]) { cc = d.slice(0, n); nat = d.slice(n); break; }
      if (!cc) return { invalid: true, e164: raw, reason: 'Unknown country code' };
    } else if (/^65\d{8}$/.test(raw)) { cc = '65'; nat = raw.slice(2); }
    else { cc = '65'; nat = raw; assumed = true; }
    const regions = P().cc[cc] || [];
    let region = regions[0];
    let type = null;
    let valid = null;
    let detailed = false;
    for (const r of regions) {
      const m = P().meta[r];
      if (!m) continue;
      detailed = true;
      let n = nat;
      if (!full(m.all, n) && m.np && n.startsWith(m.np)) n = n.slice(m.np.length);
      if (full(m.all, n)) {
        region = r; nat = n; valid = true;
        type = Object.keys(m.t).find((k) => full(m.t[k], n)) || null;
        break;
      }
      valid = false;
    }
    let carrier = null;
    const digits = cc + nat;
    for (let i = digits.length; i > cc.length; i--) if (P().carriers[digits.slice(0, i)]) { carrier = P().carriers[digits.slice(0, i)]; break; }
    return { cc, nat, region, type, valid, detailed, carrier, assumed, e164: `+${cc}${nat}` };
  }

  const SG_NOTE = {
    3: '3xxx xxxx is a VoIP (internet calling) number. These are easy to get remotely and are often used by call centres and overseas callers.',
    6: '6xxx xxxx is a fixed line (home or office).',
    8: '8xxx xxxx is a mobile number.',
    9: '9xxx xxxx is a mobile number.',
  };

  function runPhone(q) {
    const p = parsePhone(q);
    if (!p) return out(card({ title: 'Phone number', verdict: 'Not a phone number', level: 'warn', note: 'Enter digits only, with or without a country code (+65, +60 …).' }));
    if (p.invalid) return out(card({ title: 'Phone number', verdict: p.reason, level: 'bad', rows: [['Entered', p.e164]] }));
    const sg = p.cc === '65';
    const country = regionName(p.region);
    let verdict;
    let level;
    if (p.valid === false) { verdict = `Not a valid ${country} number format`; level = 'bad'; }
    else if (sg) { verdict = `Singapore · ${TYPE_LABEL[p.type] || 'number'}`; level = 'good'; }
    else { verdict = `Foreign number · ${country}${p.type ? ` · ${TYPE_LABEL[p.type]}` : ''}`; level = 'warn'; }
    const notes = [];
    if (p.assumed) notes.push('No country code was given, so it was read as a Singapore number.');
    if (sg && p.valid) {
      if (p.nat.startsWith('1800')) notes.push('1800 numbers are toll-free.');
      else if (p.nat.startsWith('1900')) notes.push('1900 numbers are premium rate.');
      else if (SG_NOTE[p.nat[0]]) notes.push(SG_NOTE[p.nat[0]]);
    }
    if (p.carrier) notes.push('The telco shown is the one this number block was first issued to. Numbers can be ported, so the current telco may differ.');
    if (!p.detailed) notes.push('Line type and validity are only checked for Singapore and nearby countries; for this country only the country is shown.');
    notes.push('Caller ID can be faked, so a local-looking number does not prove the caller is in Singapore.');
    const nat = p.nat;
    const spaced = sg && nat.length === 8 ? `${nat.slice(0, 4)} ${nat.slice(4)}` : nat;
    out(card({
      title: 'Phone number', verdict, level,
      rows: [['Number', `+${p.cc} ${spaced}`], ['Country', `${country} (+${p.cc})`], ['Line type', TYPE_LABEL[p.type] || (p.detailed ? 'Unknown' : 'Not checked')],
        ['Valid format', p.valid == null ? 'Not checked' : p.valid ? 'Yes' : 'No'], ['First issued to', p.carrier]],
      links: [
        ['WhatsApp', `https://wa.me/${p.cc}${nat}`], ['Telegram', `https://t.me/+${p.cc}${nat}`],
        ['Truecaller', `https://www.truecaller.com/search/${(p.region || 'sg').toLowerCase()}/${nat}`],
        ['eMobileTracker', 'https://www.emobiletracker.com/'],
        ['Google', `https://www.google.com/search?q=${enc(`"${nat}" OR "${spaced}" OR "+${p.cc}${nat}"`)}`],
        ['Facebook search', `https://www.facebook.com/search/top?q=${enc(nat)}`],
        ['ScamShield', 'https://www.scamshield.gov.sg/'],
      ],
      note: notes.join(' '),
    }));
  }

  /* ---------------------------------------------------------------- IP, VPN, Tor */
  const LIST_URLS = {
    vpn: 'https://raw.githubusercontent.com/X4BNet/lists_vpn/main/output/vpn/ipv4.txt',
    dc: 'https://raw.githubusercontent.com/X4BNet/lists_vpn/main/output/datacenter/ipv4.txt',
  };
  const lists = {};
  const ip4num = (s) => s.split('.').reduce((a, o) => a * 256 + Number(o), 0);
  async function loadList(name) {
    if (lists[name] !== undefined) return lists[name];
    const t = await getText(LIST_URLS[name], 20000);
    if (!t) { lists[name] = null; return null; }
    const ranges = [];
    t.split('\n').forEach((l) => {
      const m = l.trim().match(/^(\d+\.\d+\.\d+\.\d+)(?:\/(\d+))?$/);
      if (!m) return;
      const bits = m[2] ? +m[2] : 32;
      const start = ip4num(m[1]) - (ip4num(m[1]) % 2 ** (32 - bits));
      ranges.push([start, start + 2 ** (32 - bits) - 1]);
    });
    ranges.sort((a, b) => a[0] - b[0]);
    lists[name] = ranges;
    return ranges;
  }
  function inRanges(ranges, n) {
    let lo = 0;
    let hi = ranges.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (n < ranges[mid][0]) hi = mid - 1;
      else if (n > ranges[mid][1]) lo = mid + 1;
      else return true;
    }
    return false;
  }
  const isIPv4 = (s) => /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/.test(s);
  const isIPv6 = (s) => /^[0-9a-f:]+$/i.test(s) && s.includes(':') && s.split(':').length >= 3;
  function specialRange(ip) {
    if (!isIPv4(ip)) return /^(fe80|fc|fd|::1$)/i.test(ip) ? 'private or local IPv6 range' : null;
    const n = ip4num(ip);
    const r = (cidr) => { const [a, b] = cidr.split('/'); const s = ip4num(a); return n >= s && n < s + 2 ** (32 - +b); };
    if (r('100.64.0.0/10')) return 'shared range used by Tailscale and by telcos internally (100.64.0.0/10)';
    if (r('10.0.0.0/8') || r('172.16.0.0/12') || r('192.168.0.0/16')) return 'private home or office network range';
    if (r('127.0.0.0/8')) return 'this device (loopback)';
    if (r('169.254.0.0/16')) return 'link-local range';
    if (n >= ip4num('224.0.0.0')) return 'multicast or reserved range';
    return null;
  }
  const SG_ISP = /singtel|starhub|\bm1\b|myrepublic|viewqwest|simba|tpg|circles|whizcomms/i;

  async function runIP(q) {
    const ip = q.trim();
    if (/\.onion\/?$/i.test(ip.replace(/^https?:\/\//i, '').split('/')[0])) return runOnion(ip);
    if (!isIPv4(ip) && !isIPv6(ip)) return out(card({ title: 'IP address', verdict: 'Not an IP address', level: 'warn', note: 'Enter an address like 203.0.113.5. For a website name, use the Domain tab.' }));
    const sp = specialRange(ip);
    if (sp) return out(card({ title: 'IP address', verdict: 'Not a public internet address', level: 'warn', rows: [['Address', ip], ['Range', sp]], note: 'This address only has meaning inside a private network, so there is nothing to look up online.' }));
    status('Checking… the first IP check downloads the VPN lists (about 1 MB).');
    const rev = isIPv4(ip) ? `${ip.split('.').reverse().join('.')}.in-addr.arpa` : null;
    const [info, pc, rdap, onio, ptr, vpn, dc] = await Promise.all([
      getJSON(`https://ipinfo.io/${ip}/json`),
      null, // proxycheck.io stopped answering browser pages (Nov 2026); it is a link-out below
      getJSON(`https://rdap.org/ip/${ip}`),
      getJSON(`https://onionoo.torproject.org/details?search=${enc(ip)}&limit=5`, {}, 12000),
      rev ? doh(rev, 'PTR') : null,
      isIPv4(ip) ? loadList('vpn') : null,
      isIPv4(ip) ? loadList('dc') : null,
    ]);
    status('');
    const p = (pc && pc[ip]) || {};
    const relays = onio ? (onio.relays || []) : null;
    const relay = relays && relays[0];
    const exit = !!(relay && (relay.flags || []).includes('Exit') || (relay && relay.exit_addresses && relay.exit_addresses.includes(ip)));
    const n = isIPv4(ip) ? ip4num(ip) : null;
    const onVpn = vpn && n != null ? inRanges(vpn, n) : null;
    const onDc = dc && n != null ? inRanges(dc, n) : null;
    const pType = p.type || '';
    const pProxy = String(p.proxy || '').toLowerCase() === 'yes';
    const org = (info && info.org) || [p.asn, p.provider].filter(Boolean).join(' ') || (rdap && rdap.name) || '';
    const country = (info && info.country) || p.isocode || (rdap && rdap.country) || '';
    let verdict;
    let level;
    if (exit || /tor/i.test(pType)) { verdict = 'Tor exit node: traffic from the Tor network'; level = 'bad'; }
    else if (relay) { verdict = 'Tor relay (part of the Tor network, not an exit)'; level = 'warn'; }
    else if (onVpn || pProxy) { verdict = `Likely VPN or proxy${pType && pProxy ? ` (${pType})` : ''}`; level = 'bad'; }
    else if (onDc || /hosting|business/i.test(pType)) { verdict = 'Hosting or datacentre address: a server, or possibly a VPN'; level = 'warn'; }
    else if (country === 'SG' && SG_ISP.test(org)) { verdict = 'No VPN signs · Singapore home or mobile ISP'; level = 'good'; }
    else { verdict = 'No VPN signs found'; level = 'good'; }
    const loc = info ? [info.city, info.region, regionName(info.country)].filter(Boolean).join(', ') : (country ? regionName(country) : '');
    const yn = (v) => (v == null ? 'Could not check' : v ? 'Yes' : 'No');
    const rows = [['Address', ip], ['Network owner', org], ['Approx. location', loc], ['Hostname', (ptr && ptr[0]) || (info && info.hostname)],
      ['Registered block', rdap && rdap.name ? `${rdap.name}${rdap.startAddress ? ` (${rdap.startAddress} – ${rdap.endAddress})` : ''}` : ''],
      ['On VPN list', yn(onVpn)], ['On datacentre list', yn(onDc)], ['Tor exit', relays == null ? 'Could not check' : exit ? 'Yes' : 'No']];
    if (relay) {
      rows.push(['Tor relay name', `${relay.nickname || '?'} · ${(relay.flags || []).join(', ') || 'no flags'}`]);
      rows.push(['Tor relay active', `${(relay.first_seen || '?').slice(0, 10)} to ${(relay.last_seen || '?').slice(0, 10)}${relay.running ? ' (running now)' : ''}`]);
      if (relay.contact) rows.push(['Relay operator contact', String(relay.contact).slice(0, 140)]);
    }
    const missing = [[info, 'ipinfo.io'], [rdap, 'RDAP'], [onio, 'Tor directory']].filter((x) => !x[0]).map((x) => x[1]);
    const day = new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10);
    out(card({
      title: 'IP address', verdict, level, rows,
      links: [['Was it Tor on a past date? (ExoneraTor)', `https://metrics.torproject.org/exonerator.html?ip=${enc(ip)}&timestamp=${day}&lang=en`],
        ['VPN check (proxycheck.io)', `https://proxycheck.io/v2/${enc(ip)}?vpn=1&asn=1&risk=1`], ['AbuseIPDB', `https://www.abuseipdb.com/check/${enc(ip)}`], ['Shodan', `https://www.shodan.io/host/${enc(ip)}`],
        ['ipinfo.io', `https://ipinfo.io/${enc(ip)}`], ['Network (bgp.he.net)', `https://bgp.he.net/ip/${enc(ip)}`]],
      note: `A clean result does not rule out a VPN: residential proxies and new VPN ranges are often missed. Mobile addresses are shared by many subscribers, and location is approximate. Tor status is for today; for an incident, use ExoneraTor with the date of the event.${missing.length ? ` No answer from: ${missing.join(', ')}.` : ''}`,
    }));
  }

  function runOnion(q) {
    const host = q.trim().replace(/^https?:\/\//i, '').split('/')[0].toLowerCase();
    const name = host.replace(/\.onion$/, '').split('.').pop();
    const v3 = /^[a-z2-7]{56}$/.test(name);
    const v2 = /^[a-z2-7]{16}$/.test(name);
    out(card({
      title: 'Tor onion address',
      verdict: v3 ? 'Valid onion address (current v3 format)' : v2 ? 'Old v2 onion address: no longer reachable since 2021' : 'Not a valid onion address',
      level: v3 ? 'good' : 'warn',
      rows: [['Address', host], ['Format', v3 ? 'v3 (56 characters)' : v2 ? 'v2 (16 characters)' : 'Unrecognised']],
      links: [['Ahmia (onion search)', `https://ahmia.fi/search/?q=${enc(name)}`], ['Google', `https://www.google.com/search?q=${enc(`"${host}"`)}`]],
      note: 'An onion address hides where the server is, so there is no IP, owner or location to look up. This page does not connect to Tor; open the address in Tor Browser if you need to see it.',
    }));
  }

  /* ---------------------------------------------------------------- domain */
  function cleanDomain(q) { return q.trim().toLowerCase().replace(/^https?:\/\//, '').split(/[\/?#]/)[0].replace(/^www\./, '').replace(/:\d+$/, ''); }
  const rdapPeople = (o, acc = []) => {
    (o.entities || []).forEach((e) => {
      const vc = e.vcardArray && e.vcardArray[1];
      const fn = vc && vc.find((x) => x[0] === 'fn' || x[0] === 'org');
      if (fn && fn[3] && (e.roles || []).length) acc.push([e.roles.join(', ').replace(/^./, (c) => c.toUpperCase()), String(fn[3])]);
      rdapPeople(e, acc);
    });
    return acc;
  };
  async function runDomain(q, embed) {
    const d = cleanDomain(q);
    if (!/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(d)) { if (!embed) out(card({ title: 'Domain', verdict: 'Not a domain name', level: 'warn', note: 'Enter something like example.com.sg or a website address.' })); return ''; }
    if (!embed) status('Checking…');
    const [rdap, a, aaaa, mx, ns, txt, crt] = await Promise.all([
      getJSON(`https://rdap.org/domain/${d}`), doh(d, 'A'), doh(d, 'AAAA'), doh(d, 'MX'), doh(d, 'NS'), doh(d, 'TXT'),
      embed ? null : getJSON(`https://crt.sh/?q=${enc(`%.${d}`)}&output=json`, {}, 30000),
    ]);
    const rows = [];
    if (rdap) {
      const ev = {}; (rdap.events || []).forEach((e) => { ev[e.eventAction] = (e.eventDate || '').slice(0, 10); });
      rows.push(['Registered', ev.registration], ['Expires', ev.expiration], ['Last changed', ev['last changed']]);
      rdapPeople(rdap).slice(0, 6).forEach((x) => rows.push(x));
      if (rdap.status) rows.push(['Status', rdap.status.join(', ')]);
    }
    const exists = !!(rdap || (a && a.length) || (ns && ns.length));
    let age = '';
    const reg = rows.find((r) => r[0] === 'Registered' && r[1]);
    if (reg) {
      const months = Math.floor((Date.now() - new Date(reg[1])) / (30.44 * 864e5));
      age = months < 12 ? `${months} month${months === 1 ? '' : 's'} old` : `${Math.floor(months / 12)} years old`;
      rows.splice(1, 0, ['Age', age]);
    }
    const sg = d.endsWith('.sg');
    let html = card({
      title: `Domain registration · ${d}`,
      verdict: !exists ? 'No registration or DNS found' : reg ? `Registered domain · ${age}` : 'Registered domain',
      level: !exists ? 'warn' : reg && /month/.test(age) ? 'warn' : 'good',
      rows,
      links: [['Full WHOIS', `https://who.is/whois/${d}`], sg ? ['SGNIC WHOIS (.sg)', 'https://www.sgnic.sg/domain-search.html'] : null,
        ['Web archive history', `https://web.archive.org/web/*/${d}`], ['urlscan.io', `https://urlscan.io/search/#domain:${d}`],
        ['ScamAdviser', `https://www.scamadviser.com/check-website/${d}`]],
      note: !rdap && exists ? (sg ? 'The .sg registry does not answer automated lookups here. Use the SGNIC WHOIS button.' : 'Registration details did not load. Use the Full WHOIS button.')
        : 'Owner details are usually hidden for privacy. The registration date matters most: a business claiming years of history on a domain registered recently deserves a closer look.',
    });
    if (embed) return html;
    const spf = (txt || []).find((t) => /^v=spf1/i.test(t));
    html += card({ title: 'DNS records', rows: [['IP (A)', (a || []).join(', ')], ['IPv6 (AAAA)', (aaaa || []).join(', ')], ['Mail (MX)', (mx || []).join(', ')], ['Name servers', (ns || []).join(', ')], ['SPF', spf]],
      note: a == null ? 'DNS lookup did not answer.' : (a.length || ns.length ? '' : 'No DNS records found.') });
    if (crt) {
      const subs = [...new Set(crt.flatMap((c) => String(c.name_value || '').split('\n')).map((s) => s.trim().toLowerCase().replace(/^\*\./, '')).filter((s) => s.endsWith(d) && s !== d))].sort();
      html += card({ title: `Subdomains seen in certificates (${subs.length})`, items: subs.slice(0, 150), note: subs.length ? '' : 'None found.', links: [['crt.sh', `https://crt.sh/?q=%25.${d}`]] });
    } else {
      html += card({ title: 'Subdomains', note: 'The certificate search (crt.sh) did not answer. It is often slow; try the button.', links: [['crt.sh', `https://crt.sh/?q=%25.${d}`]] });
    }
    status('');
    out(html);
    return '';
  }

  /* ---------------------------------------------------------------- email */
  const FREE_MAIL = /^(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|msn|icloud|me|mac|aol|proton|protonmail|pm|gmx|yandex|mail|zoho|qq|163|126|singnet|starhub|pacific)\.(com|me|net|com\.sg|net\.sg|sg|ru|de|co\.uk)$/i;
  const TEMP_MAIL = /(mailinator|guerrillamail|10minutemail|tempmail|temp-mail|throwaway|yopmail|sharklasers|getnada|dispostable|trashmail|maildrop|mohmal|emailondeck|fakeinbox|mintemail)\./i;
  async function runEmail(q) {
    const e = q.trim().toLowerCase();
    const m = e.match(/^([^@\s]+)@([a-z0-9.-]+\.[a-z]{2,})$/);
    if (!m) return out(card({ title: 'Email', verdict: 'Not an email address', level: 'warn' }));
    const [, local, domain] = m;
    status('Checking…');
    const mx = await doh(domain, 'MX');
    const free = FREE_MAIL.test(domain);
    const temp = TEMP_MAIL.test(domain);
    let verdict = temp ? 'Disposable (throwaway) email service' : mx && !mx.length ? 'This domain cannot receive email' : free ? 'Personal email provider' : 'Custom or company domain';
    const level = temp || (mx && !mx.length) ? 'bad' : free ? 'good' : 'warn';
    if (mx == null) verdict += ' · mail check did not answer';
    let html = card({
      title: 'Email address', verdict, level,
      rows: [['Mailbox name', local], ['Domain', domain], ['Accepts mail (MX)', mx == null ? 'Could not check' : mx.length ? `Yes · ${mx.slice(0, 3).join(', ')}` : 'No']],
      links: [['Breaches (Have I Been Pwned)', 'https://haveibeenpwned.com/'], ['Linked accounts (Epieos)', 'https://epieos.com/'],
        ['Google', `https://www.google.com/search?q=${enc(`"${e}"`)}`], ['Facebook search', `https://www.facebook.com/search/top?q=${enc(e)}`],
        ['Gravatar profile', `https://gravatar.com/${enc(local)}`]],
      html: `<div class="osint-links"><button type="button" class="btn filled small-btn" data-osint-go="username" data-q="${esc(local.replace(/\+.*$/, ''))}">Search “${esc(local.replace(/\+.*$/, ''))}” as a username</button></div>`,
      note: 'Have I Been Pwned and Epieos need the address pasted on their site. People often reuse the mailbox name as a username, so that search is worth running.',
    });
    if (!free && !temp) html += await runDomain(domain, true);
    status('');
    out(html);
  }

  /* ---------------------------------------------------------------- username */
  function runUsername(q) {
    const u = q.trim().replace(/^@/, '');
    if (!/^[A-Za-z0-9_.\-]{2,40}$/.test(u)) return out(card({ title: 'Username', verdict: 'Not a username', level: 'warn', note: 'Use 2–40 letters, numbers, dots, dashes or underscores, without spaces.' }));
    const x = (s) => `"${s}"`;
    out(card({
      title: `Search the web for “${u}”`,
      links: [['Google', `https://www.google.com/search?q=${enc(x(u))}`], ['Bing', `https://www.bing.com/search?q=${enc(x(u))}`],
        ['Yandex', `https://yandex.com/search/?text=${enc(x(u))}`], ['DuckDuckGo', `https://duckduckgo.com/?q=${enc(x(u))}`]],
      note: 'Exact-phrase searches. Google usually finds the most.',
    }) + card({
      title: 'Check about 700 sites at once',
      links: [['WhatsMyName', `https://whatsmyname.app/?q=${enc(u)}`], ['Instant Username', `https://instantusername.com/?q=${enc(u)}`]],
      note: 'These free sites test the handle on hundreds of sites in one go. If the name is not filled in, paste it on their page.',
    }) + card({
      title: 'Open the profile directly',
      links: [['Facebook', `https://www.facebook.com/${u}`], ['Instagram', `https://www.instagram.com/${u}/`], ['TikTok', `https://www.tiktok.com/@${u}`],
        ['X / Twitter', `https://x.com/${u}`], ['Threads', `https://www.threads.net/@${u}`], ['Telegram', `https://t.me/${u}`],
        ['LinkedIn', `https://www.linkedin.com/in/${u}`], ['YouTube', `https://www.youtube.com/@${u}`], ['Reddit', `https://www.reddit.com/user/${u}`],
        ['Carousell', `https://www.carousell.sg/u/${u}/`], ['Snapchat', `https://www.snapchat.com/add/${u}`], ['GitHub', `https://github.com/${u}`],
        ['Pinterest', `https://www.pinterest.com/${u}/`], ['Twitch', `https://www.twitch.tv/${u}`], ['Linktree', `https://linktr.ee/${u}`]],
      note: 'A profile that loads means the handle exists there. Treat matches as leads: the same handle on two sites can be two different people, so confirm with a second detail such as a photo, location or linked account.',
    }));
  }

  /* ---------------------------------------------------------------- image */
  function readExif(buf) {
    const v = new DataView(buf);
    if (v.byteLength < 4 || v.getUint16(0) !== 0xffd8) return { kind: 'notjpeg' };
    let off = 2;
    while (off + 4 < v.byteLength) {
      if (v.getUint8(off) !== 0xff) return { kind: 'none' };
      const marker = v.getUint8(off + 1);
      const len = v.getUint16(off + 2);
      if (marker === 0xe1 && v.getUint32(off + 4) === 0x45786966) return parseTiff(v, off + 10);
      if (marker === 0xda) break;
      off += 2 + len;
    }
    return { kind: 'none' };
  }
  function parseTiff(v, t) {
    const le = v.getUint16(t) === 0x4949;
    const u16 = (o) => v.getUint16(t + o, le);
    const u32 = (o) => v.getUint32(t + o, le);
    const SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
    const readIfd = (o) => {
      const tags = {};
      if (!o || t + o + 2 > v.byteLength) return tags;
      const n = u16(o);
      for (let i = 0; i < n; i++) {
        const e = o + 2 + i * 12;
        if (t + e + 12 > v.byteLength) break;
        const tag = u16(e); const type = u16(e + 2); const cnt = u32(e + 4);
        const size = (SIZE[type] || 1) * cnt;
        const vo = size > 4 ? u32(e + 8) : e + 8;
        if (t + vo + size > v.byteLength) continue;
        if (type === 2) { let s = ''; for (let k = 0; k < cnt; k++) { const c = v.getUint8(t + vo + k); if (!c) break; s += String.fromCharCode(c); } tags[tag] = s.trim(); }
        else if (type === 3) tags[tag] = u16(vo);
        else if (type === 4) tags[tag] = u32(vo);
        else if (type === 5) { const r = []; for (let k = 0; k < cnt; k++) { const d = u32(vo + k * 8 + 4); r.push(d ? u32(vo + k * 8) / d : 0); } tags[tag] = r; }
      }
      return tags;
    };
    const ifd0 = readIfd(u32(4));
    const exif = ifd0[0x8769] ? readIfd(ifd0[0x8769]) : {};
    const gps = ifd0[0x8825] ? readIfd(ifd0[0x8825]) : {};
    const dms = (a) => (Array.isArray(a) && a.length === 3 ? a[0] + a[1] / 60 + a[2] / 3600 : null);
    let lat = dms(gps[2]); let lon = dms(gps[4]);
    if (lat != null && gps[1] === 'S') lat = -lat;
    if (lon != null && gps[3] === 'W') lon = -lon;
    return {
      kind: 'exif', make: ifd0[0x010f], model: ifd0[0x0110], software: ifd0[0x0131], modified: ifd0[0x0132],
      taken: exif[0x9003], offset: exif[0x9011], lens: exif[0xa434], owner: exif[0xa430] || ifd0[0x013b],
      lat, lon, alt: Array.isArray(gps[6]) ? gps[6][0] : null,
    };
  }
  let imageFile = null;
  function initImage() {
    $('osintFile').addEventListener('change', async () => {
      const f = $('osintFile').files[0];
      if (!f) return;
      imageFile = f;
      const url = URL.createObjectURL(f);
      const meta = readExif(await f.arrayBuffer());
      const rows = [['File', f.name], ['Size', `${(f.size / 1024).toFixed(0)} KB · ${f.type || 'unknown type'}`]];
      let note;
      if (meta.kind === 'exif') {
        rows.push(['Taken', meta.taken ? `${meta.taken.replace(/^(\d+):(\d+):(\d+)/, '$3/$2/$1')}${meta.offset ? ` (UTC${meta.offset})` : ''}` : ''],
          ['Camera', [meta.make, meta.model].filter(Boolean).join(' ')], ['Lens', meta.lens], ['Software / edited with', meta.software],
          ['Last saved', meta.modified ? meta.modified.replace(/^(\d+):(\d+):(\d+)/, '$3/$2/$1') : ''], ['Owner name in file', meta.owner],
          ['GPS location', meta.lat != null ? `${meta.lat.toFixed(6)}, ${meta.lon.toFixed(6)}` : 'None in file']);
        note = meta.lat == null ? 'No location in the file. iPhone removes location when sharing unless “Location” is turned on under Options in the share sheet, and most apps (WhatsApp, Facebook, Telegram) strip it too.' : 'Location comes from the device that took the photo. It can be edited, so treat it as a lead.';
      } else {
        note = meta.kind === 'notjpeg' ? 'Only JPEG photos carry readable camera details here. Screenshots and PNG/WebP files usually have none.' : 'No camera details in this file. It was probably saved by an app that strips them.';
      }
      const links = meta.lat != null ? [['Open in Google Maps', `https://www.google.com/maps?q=${meta.lat},${meta.lon}`], ['Open in OneMap', `https://www.onemap.gov.sg/?lat=${meta.lat}&lng=${meta.lon}`]] : [];
      const share = navigator.canShare && navigator.canShare({ files: [f] });
      out(card({
        title: 'Photo details (read on this device, not uploaded)', rows, links, note,
        html: `<img class="osint-preview" src="${url}" alt="Selected image">`,
      }) + card({
        title: 'Reverse image search',
        html: `<div class="osint-links">
          <button type="button" class="btn filled small-btn" id="lensUpload">Google Lens</button>
          ${share ? '<button type="button" class="btn tinted small-btn" id="shareImg">Share to Google app…</button>' : ''}
          <a class="btn tinted small-btn" href="https://www.bing.com/visualsearch" target="_blank" rel="noopener noreferrer">Bing</a>
          <a class="btn tinted small-btn" href="https://yandex.com/images/" target="_blank" rel="noopener noreferrer">Yandex</a>
          <a class="btn tinted small-btn" href="https://tineye.com/" target="_blank" rel="noopener noreferrer">TinEye</a></div>`,
        note: 'Google no longer accepts photos sent from other websites. On a phone, Google Lens opens the share menu: pick Google Lens or the Google app. On a computer, the photo is copied and Lens opens: press Ctrl+V there. Bing, Yandex and TinEye need the photo uploaded on their page. These find where the same or similar pictures appear online.',
      }));
      $('lensUpload').addEventListener('click', () => lensUpload(f));
      if (share) $('shareImg').addEventListener('click', () => navigator.share({ files: [f] }).catch(() => {}));
    });
    $('osintImgUrlForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const u = $('osintImgUrl').value.trim();
      if (!/^https?:\/\//i.test(u)) { status('Paste a full image address starting with http:// or https://'); return; }
      status('');
      const x = enc(u);
      out(card({
        title: 'Reverse image search by web address',
        html: `<img class="osint-preview" src="${esc(u)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">`,
        links: [['Google Lens', `https://lens.google.com/uploadbyurl?url=${x}`], ['Bing', `https://www.bing.com/images/search?view=detailv2&iss=sbi&form=SBIVSP&sbisrc=UrlPaste&q=imgurl:${x}`],
          ['Yandex', `https://yandex.com/images/search?rpt=imageview&url=${x}`], ['TinEye', `https://tineye.com/search?url=${x}`]],
        note: 'Each button opens that search engine with the image already loaded. The address must point to the image itself (right-click or long-press the picture → copy image address).',
      }));
    });
  }
  async function lensUpload(file) {
    // Google now refuses photos posted from other websites (403, Nov 2026).
    // Phone: hand the photo to the share sheet (pick Google Lens / the Google app).
    // Computer: copy the photo, open Lens, and the user pastes it (Ctrl+V / Cmd+V).
    const touch = matchMedia('(pointer: coarse)').matches;
    if (touch && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    let copied = false;
    try {
      const png = (async () => {
        const bmp = await createImageBitmap(file);
        const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
        c.getContext('2d').drawImage(bmp, 0, 0);
        return new Promise((res) => c.toBlob(res, 'image/png'));
      })();
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
      copied = true;
    } catch (_) {}
    window.open('https://lens.google.com/', '_blank', 'noopener');
    status(copied ? 'Photo copied. On the Google Lens page, press Ctrl+V (Cmd+V on Mac) to search with it.' : 'Google Lens is open. Drag the photo onto it or choose “upload a file”.');
  }

  /* ---------------------------------------------------------------- NRIC / FIN (offline) */
  const NRIC_TABLE = { S: ['JZIHGFEDCBA', 0], T: ['JZIHGFEDCBA', 4], F: ['XWUTRQPNMLK', 0], G: ['XWUTRQPNMLK', 4], M: ['XWUTRQPNJLK', 3] };
  function nricCheck(id) {
    const m = String(id).toUpperCase().replace(/\s+/g, '').match(/^([STFGM])(\d{7})([A-Z])?$/);
    if (!m) return null;
    const [, p, d, given] = m;
    const sum = [2, 7, 6, 5, 4, 3, 2].reduce((s, w, i) => s + w * +d[i], 0);
    const [alpha, off] = NRIC_TABLE[p];
    const want = alpha[(sum + off) % 11];
    return { p, d, given: given || '', want, ok: given ? given === want : null };
  }
  function runNric(q) {
    const r = nricCheck(q);
    if (!r) return out(card({ title: 'NRIC · FIN', verdict: 'Not an NRIC or FIN', level: 'warn', note: 'Format: one letter (S, T, F, G or M), seven digits, one check letter, e.g. S1234567D.' }));
    const full = `${r.p}${r.d}${r.given || r.want}`;
    const kind = {
      S: 'Singapore citizen or PR, registered before 2000',
      T: 'Singapore citizen or PR, registered from 2000',
      F: 'Foreigner (FIN), issued before 2000',
      G: 'Foreigner (FIN), issued 2000 to 2021',
      M: 'Foreigner (FIN), issued from 2022',
    }[r.p];
    const yy = +r.d.slice(0, 2);
    let year = '';
    if (r.p === 'T') year = `20${r.d.slice(0, 2)}`;
    else if (r.p === 'S' && yy >= 68) year = `19${r.d.slice(0, 2)}`;
    const verdict = r.ok === null ? `Check letter should be ${r.want}` : r.ok ? 'Valid check letter' : `Check letter is wrong: should be ${r.want}, not ${r.given}`;
    const rows = [['Number', full], ['Type', kind]];
    if (year) rows.push(['Birth year (likely)', `${year}. For citizens born in Singapore, the first two digits are the birth year. For people who became PR or citizens later, they are usually the year of registration.`]);
    if (r.p === 'S' && yy < 68) rows.push(['Birth year', 'Not encoded: numbers starting 00–67 were issued in the first registration (1960s) or to later PRs.']);
    out(card({
      title: 'NRIC · FIN', verdict, level: r.ok === false ? 'bad' : 'good', rows,
      note: 'Checked on this device; nothing is sent. A valid check letter only means the number is well-formed, not that it belongs to anyone. There is no public lookup that returns a name or address for an NRIC; use official police systems for that. The M-series check uses the publicly reverse-engineered method.',
    }));
  }

  /* ---------------------------------------------------------------- IMEI (offline) */
  function luhnDigit(s) {
    let sum = 0;
    for (let i = 0; i < s.length; i++) {
      let n = +s[s.length - 1 - i];
      if (i % 2 === 0) { n *= 2; if (n > 9) n -= 9; }
      sum += n;
    }
    return String((10 - (sum % 10)) % 10);
  }
  function runImei(q) {
    const d = q.replace(/[\s\-/.]/g, '');
    if (!/^\d{14,16}$/.test(d)) return out(card({ title: 'IMEI', verdict: 'Not an IMEI', level: 'warn', note: 'An IMEI has 15 digits (14 without the check digit, 16 for IMEISV). Dial *#06# on the phone, or check the box or SIM tray.' }));
    const body = d.slice(0, 14);
    const want = luhnDigit(body);
    let verdict, level;
    if (d.length === 14) { verdict = `Check digit should be ${want}: full IMEI ${body}${want}`; level = 'good'; }
    else if (d.length === 16) { verdict = 'IMEISV (software version form): no check digit to verify'; level = 'good'; }
    else if (d[14] === want) { verdict = 'Valid IMEI check digit'; level = 'good'; }
    else { verdict = `Check digit is wrong: should be ${want}, not ${d[14]}. Likely a typo.`; level = 'bad'; }
    const imei = `${body}${d.length === 16 ? want : d.length === 15 ? d[14] : want}`;
    out(card({
      title: 'IMEI', verdict, level,
      rows: [['IMEI', imei], ['TAC (model code)', `${d.slice(0, 8)}: the first 8 digits identify the make and model`], ['Serial', d.slice(8, 14)]],
      links: [['Model (imei.info)', `https://www.imei.info/?imei=${enc(imei)}`], ['TAC lookup (Google)', `https://www.google.com/search?q=${enc(`TAC ${d.slice(0, 8)}`)}`]],
      note: 'Checked on this device. A valid check digit only means the number is well-formed. Dual-SIM phones have two IMEIs. Blacklist status is held by telcos, not public sites.',
    }));
  }

  /* ---------------------------------------------------------------- vehicle plate (offline) */
  const PLATE_LETTERS = 'AZYXUTSRPMLKJHGEDCB';
  function plateCheck(q) {
    const m = String(q).toUpperCase().replace(/[\s\-]/g, '').match(/^([A-Z]{1,3})(\d{1,4})([A-Z])?$/);
    if (!m) return null;
    const [, pre, num, given] = m;
    const two = pre.length === 3 ? pre.slice(1) : pre.length === 2 ? pre : ` ${pre}`;
    const v = [...two].map((c) => (c === ' ' ? 0 : c.charCodeAt(0) - 64)).concat([...num.padStart(4, '0')].map(Number));
    const sum = v.reduce((s, x, i) => s + x * [9, 4, 5, 4, 3, 2][i], 0);
    const want = PLATE_LETTERS[sum % 19];
    return { pre, num, given: given || '', want, ok: given ? given === want : null };
  }
  const PLATE_CLASS = [
    [/^SH/, 'Taxi (SH series)'], [/^(SBS|SMB|TIB)/, 'Public bus (SBS Transit / SMRT / Tower Transit)'], [/^PH/, 'Private hire car (PH)'], [/^S/, 'Private car (S series)'], [/^E/, 'Private car (early E series)'],
    [/^F/, 'Motorcycle (F series)'], [/^G/, 'Goods vehicle (G series)'], [/^Y/, 'Heavy goods vehicle / bus (Y series)'], [/^P[A-Z]/, 'Bus or private hire (P series)'],
    [/^Q/, 'Company-registered vehicle (Q series)'], [/^W/, 'Engineering plant / special vehicle (W series)'], [/^CB/, 'Company bus (CB)'], [/^TR/, 'Trailer (TR)'], [/^RU/, 'Recovery vehicle (RU)'],
  ];
  function runVehicle(q) {
    const r = plateCheck(q);
    if (!r) return out(card({ title: 'Vehicle plate', verdict: 'Not a Singapore plate format', level: 'warn', note: 'Format: 1–3 letters, 1–4 digits, one check letter, e.g. SBA 1234 Z. Malaysian plates have no check letter.' }));
    const full = `${r.pre} ${r.num} ${r.given || r.want}`;
    const cls = (PLATE_CLASS.find(([re]) => re.test(r.pre)) || [0, 'Not sure: special or older series'])[1];
    const verdict = r.ok === null ? `Check letter should be ${r.want}: ${full}` : r.ok ? 'Valid check letter' : `Check letter is wrong: should be ${r.want}, not ${r.given}. A misread plate, or a fake one.`;
    const plain = `${r.pre}${r.num}${r.given || r.want}`;
    const alts = plateCandidates(q);
    out(card({
      title: 'Vehicle plate', verdict, level: r.ok === false ? 'bad' : 'good',
      rows: [['Plate', full], ['Series', cls]].concat(alts.length ? [['Valid plates one misread away', alts.join(' · ')]] : []),
      html: `<div class="osint-links"><button type="button" class="btn filled small-btn" data-copy="${esc(plain)}">Copy ${esc(plain)}</button></div>`,
      links: [['Road tax expiry (LTA)', 'https://onemotoring.lta.gov.sg/content/onemotoring/home/digitalservices/Enquire_Road_Tax_Expiry_Date.html'],
        ['Google', `https://www.google.com/search?q=${enc(`"${plain}"`)}`], ['Carousell / sgCarMart', `https://www.google.com/search?q=${enc(`${plain} sgcarmart OR carousell`)}`]],
      note: 'Checked on this device. A wrong check letter usually means a misread digit or letter: try likely swaps (8/B, 0/D, 1/I). LTA does not accept the plate in the address, so copy it and paste it on the LTA page. Owner details are not public.',
    }));
  }
  function plateCandidates(q) {
    // For a plate with a wrong check letter, list common misreads that give a valid plate.
    const r = plateCheck(q); if (!r || r.ok !== false) return [];
    const swaps = { 0: 'D8', 8: 'B0', 1: '7', 7: '1', 5: '6S', 6: '58', 3: '8', B: '8', D: '0', S: '5' };
    const s = `${r.pre}${r.num}`; const res = new Set();
    for (let i = 0; i < s.length; i++) for (const c of (swaps[s[i]] || '')) {
      const t = s.slice(0, i) + c + s.slice(i + 1);
      const p = plateCheck(`${t}${r.given}`); if (p && p.ok) res.add(`${p.pre} ${p.num} ${r.given}`);
    }
    return [...res].slice(0, 8);
  }

  /* ---------------------------------------------------------------- crypto wallet */
  function cryptoKind(s) {
    if (/^(bc1[ac-hj-np-z02-9]{11,71}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/.test(s)) return 'btc';
    if (/^0x[0-9a-fA-F]{40}$/.test(s)) return 'eth';
    if (/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(s)) return 'tron';
    return null;
  }
  const USDT = { tron: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t', eth: '0xdAC17F958D2ee523a2206206994597C13D831ec7' };
  const fmt = (n, dp = 4) => Number(n).toLocaleString('en-SG', { maximumFractionDigits: dp });
  async function ethRpc(method, params) {
    const j = await getJSON('https://ethereum-rpc.publicnode.com', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }, 10000);
    return j && j.result;
  }
  async function runCrypto(q) {
    const a = q.trim();
    const k = cryptoKind(a);
    if (!k) return out(card({ title: 'Crypto wallet', verdict: 'Not a recognised wallet address', level: 'warn', note: 'Supported: Bitcoin (starts with 1, 3 or bc1), Ethereum and other EVM chains (0x + 40 characters), TRON (starts with T, 34 characters). USDT in scams is usually on TRON.' }));
    status('Checking the blockchain…');
    const rows = [['Address', a]];
    let links = [];
    let chainNote = '';
    if (k === 'btc') {
      const j = await getJSON(`https://mempool.space/api/address/${a}`, {}, 12000);
      rows.push(['Chain', 'Bitcoin']);
      if (j) {
        const c = j.chain_stats, m = j.mempool_stats;
        rows.push(['Balance', `${fmt((c.funded_txo_sum - c.spent_txo_sum) / 1e8, 8)} BTC`], ['Total received', `${fmt(c.funded_txo_sum / 1e8, 8)} BTC`], ['Transactions', `${c.tx_count}${m.tx_count ? ` (+${m.tx_count} pending)` : ''}`]);
      } else rows.push(['Balance', 'Could not check']);
      links = [['mempool.space', `https://mempool.space/address/${a}`], ['Blockchair', `https://blockchair.com/bitcoin/address/${a}`]];
    } else if (k === 'eth') {
      const pad = a.slice(2).toLowerCase().padStart(64, '0');
      const [bal, n, usdt] = await Promise.all([ethRpc('eth_getBalance', [a, 'latest']), ethRpc('eth_getTransactionCount', [a, 'latest']),
        ethRpc('eth_call', [{ to: USDT.eth, data: `0x70a08231${pad}` }, 'latest'])]);
      rows.push(['Chain', 'Ethereum (the same address can also exist on BNB Chain, Polygon, Arbitrum and others)'],
        ['ETH balance', bal ? `${fmt(Number(BigInt(bal)) / 1e18, 6)} ETH` : 'Could not check'],
        ['USDT (ERC-20)', usdt ? `${fmt(Number(BigInt(usdt)) / 1e6, 2)} USDT` : 'Could not check'],
        ['Transactions sent', n ? String(parseInt(n, 16)) : 'Could not check']);
      links = [['Etherscan', `https://etherscan.io/address/${a}`], ['BscScan (BNB Chain)', `https://bscscan.com/address/${a}`], ['Polygonscan', `https://polygonscan.com/address/${a}`], ['Blockscout', `https://eth.blockscout.com/address/${a}`]];
      chainNote = ' "Transactions sent" counts only outgoing transfers; incoming ones are on Etherscan.';
    } else {
      const j = await getJSON(`https://api.trongrid.io/v1/accounts/${a}`, {}, 12000);
      rows.push(['Chain', 'TRON']);
      const acc = j && j.data && j.data[0];
      if (j && !acc) rows.push(['Status', 'Not activated: this address has never received anything']);
      else if (acc) {
        const t = (acc.trc20 || []).find((o) => o[USDT.tron]);
        rows.push(['USDT (TRC-20)', `${fmt((t ? +t[USDT.tron] : 0) / 1e6, 2)} USDT`], ['TRX balance', `${fmt((acc.balance || 0) / 1e6, 2)} TRX`],
          ['First active', acc.create_time ? new Date(acc.create_time).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' }) : '']);
      } else rows.push(['Balance', 'Could not check']);
      links = [['Tronscan', `https://tronscan.org/#/address/${a}`], ['Tronscan USDT transfers', `https://tronscan.org/#/address/${a}/transfers`]];
    }
    status('');
    links.push(['Scam reports (Chainabuse)', `https://www.chainabuse.com/address/${a}`], ['Google', `https://www.google.com/search?q=${enc(`"${a}"`)}`]);
    out(card({
      title: 'Crypto wallet', verdict: { btc: 'Bitcoin address', eth: 'Ethereum / EVM address', tron: 'TRON address (USDT TRC-20 is common in scams)' }[k], level: 'good', rows, links,
      note: `Balances are live from public blockchain services; only the address is sent.${chainNote} To trace funds, open the explorer and follow the outgoing transfers. Deposits into an exchange (Binance, OKX, Coinhako and others) can be traced to an account holder by request to that exchange.`,
    }));
  }

  /* ---------------------------------------------------------------- suspicious link */
  const SHORTENERS = /^(bit\.ly|tinyurl\.com|t\.ly|t\.co|is\.gd|cutt\.ly|rebrand\.ly|ow\.ly|s\.id|shorturl\.at|rb\.gy|tiny\.cc|bit\.do|lnkd\.in|wa\.link|linktr\.ee|qrco\.de|goo\.su|v\.gd|u\.to)$/;
  const BRANDS = [
    ['singpass', /(^|\.)singpass\.gov\.sg$/], ['gov', /\.gov\.sg$/], ['dbs', /(^|\.)(dbs\.com(\.sg)?|posb\.com\.sg)$/], ['posb', /(^|\.)(dbs\.com(\.sg)?|posb\.com\.sg)$/],
    ['ocbc', /(^|\.)ocbc\.com(\.sg)?$/], ['uob', /(^|\.)uob\.com\.sg$/], ['cpf', /(^|\.)cpf\.gov\.sg$/], ['iras', /(^|\.)iras\.gov\.sg$/],
    ['ica', /(^|\.)ica\.gov\.sg$/], ['police', /(^|\.)police\.gov\.sg$/], ['onemotoring', /(^|\.)lta\.gov\.sg$/], ['lta', /(^|\.)lta\.gov\.sg$/],
    ['singpost', /(^|\.)singpost\.com$/], ['shopee', /(^|\.)shopee\.sg$/], ['lazada', /(^|\.)lazada\.sg$/], ['carousell', /(^|\.)carousell\.(sg|com)$/],
    ['paynow', /\.gov\.sg$|dbs|ocbc|uob/], ['paypal', /(^|\.)paypal\.com$/], ['apple', /(^|\.)apple\.com$/], ['microsoft', /(^|\.)(microsoft|live|office)\.com$/],
    ['grab', /(^|\.)grab\.com$/], ['ezlink', /(^|\.)ezlink\.com\.sg$/], ['simplygo', /(^|\.)simplygo\.com\.sg$/], ['ntuc', /(^|\.)fairprice\.com\.sg$/],
  ];
  const RISKY_TLD = /\.(top|xyz|icu|click|link|cyou|buzz|sbs|cfd|shop|online|site|live|rest|monster|bond|vip|help|support|info|cc|ws|pw|tk|ml|ga|cf|gq|work|fit|asia|lat|today)$/;
  async function runLink(q) {
    let raw = q.trim();
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) raw = `http://${raw}`;
    let u;
    try { u = new URL(raw); } catch (_) { return out(card({ title: 'Link check', verdict: 'Not a web address', level: 'warn', note: 'Paste the full link, e.g. https://example.com/login.' })); }
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    const flags = [];
    if (u.username || u.password || /@/.test(q.split('?')[0].replace(/^[a-z]+:\/\//i, '').split('/')[0])) flags.push(['bad', 'Has an @ before the site name: the real site is what comes after the @.']);
    if (isIPv4(host) || /^\[.*\]$/.test(host)) flags.push(['bad', 'Uses a bare IP address instead of a site name.']);
    if (/(^|\.)xn--/.test(host)) flags.push(['bad', 'Uses look-alike characters (punycode): the name may imitate a real site.']);
    if (SHORTENERS.test(host)) flags.push(['warn', 'Short link: it hides the real destination. urlscan.io shows where it goes.']);
    if (RISKY_TLD.test(host)) flags.push(['warn', `Ends in .${host.split('.').pop()}, a cheap domain ending often used for scam sites.`]);
    if (host.split('.').length > 4) flags.push(['warn', 'Many dots in the site name, a common trick to hide the real domain.']);
    if (u.protocol === 'http:' && /^http:/i.test(q.trim())) flags.push(['warn', 'Not encrypted (http, not https).']);
    const text = `${host}${u.pathname}`.toLowerCase();
    BRANDS.forEach(([b, real]) => { if (text.includes(b) && !real.test(host) && !flags.some((f) => f[1].includes(`"${b}"`))) flags.push(['bad', `Mentions "${b}" but is not that organisation's official site.`]); });
    if (/login|verify|update|secure|account|otp|refund|claim|reward|parcel|delivery|unlock|suspend/i.test(text)) flags.push(['warn', 'Wording common in phishing (login, verify, refund, parcel and similar).']);
    status('Checking the domain…');
    const reg = host.includes('.') && !isIPv4(host) ? host.split('.').slice(-(/\.(com|gov|edu|org|net)\.[a-z]{2}$/.test(host) ? 3 : 2)).join('.') : null;
    const rdap = reg ? await getJSON(`https://rdap.org/domain/${reg}`, {}, 9000) : null;
    status('');
    let regDate = '';
    if (rdap) {
      const ev = (rdap.events || []).find((e) => e.eventAction === 'registration');
      if (ev && ev.eventDate) {
        const days = Math.floor((Date.now() - new Date(ev.eventDate)) / 864e5);
        regDate = `${ev.eventDate.slice(0, 10)} (${days < 60 ? `${days} days ago` : days < 730 ? `${Math.round(days / 30)} months ago` : `${Math.round(days / 365)} years ago`})`;
        if (days < 90) flags.push(['bad', `Domain registered only ${days} days ago. Most scam sites are under 3 months old.`]);
      }
    }
    const bad = flags.filter((f) => f[0] === 'bad').length;
    const level = bad ? 'bad' : flags.length ? 'warn' : 'good';
    const verdict = bad ? 'High risk: strong signs of a scam or phishing link' : flags.length ? 'Caution: some warning signs' : 'No obvious warning signs (not proof it is safe)';
    const e = enc(u.href);
    out(card({
      title: 'Link check', verdict, level,
      rows: [['Link', u.href], ['Site', host], ['Registered domain', reg || ''], ['Domain registered', regDate || (reg ? 'Not shown by the registry' : '')]],
      items: flags.map((f) => `${f[0] === 'bad' ? '⚠️' : '•'} ${f[1]}`),
    }) + card({
      title: 'Check it safely',
      links: [['urlscan.io (screenshot, redirects)', `https://urlscan.io/search/#${enc(host)}`], ['Scan a new copy (urlscan.io)', 'https://urlscan.io/'],
        ['VirusTotal', `https://www.virustotal.com/gui/search/${enc(e)}`], ['Google Safe Browsing', `https://transparencyreport.google.com/safe-browsing/search?url=${e}`],
        ['ScamShield', 'https://www.scamshield.gov.sg/']],
      html: `<div class="osint-links"><button type="button" class="btn tinted small-btn" data-osint-go="domain" data-q="${esc(host)}">Domain details for ${esc(host)}</button></div>`,
      note: 'Do not open a suspected link directly on your own phone. These services visit it for you and show a screenshot and where it redirects.',
    }) + card({
      title: 'Save as evidence',
      links: [['Save to archive.today', `https://archive.ph/?run=1&url=${e}`], ['Save to Wayback Machine', `https://web.archive.org/save/${u.href}`], ['Past copies (Wayback)', `https://web.archive.org/web/*/${u.href}`]],
      note: 'Archiving makes a time-stamped copy that stays available after the scam site is taken down. Also screenshot the page with the address bar visible.',
    }));
  }

  /* ---------------------------------------------------------------- Malaysian IC (MyKad), offline */
  const MY_PB = {};
  [['01 21 22 23 24', 'Johor'], ['02 25 26 27', 'Kedah'], ['03 28 29', 'Kelantan'], ['04 30', 'Melaka'], ['05 31 59', 'Negeri Sembilan'],
    ['06 32 33', 'Pahang'], ['07 34 35', 'Penang'], ['08 36 37 38 39', 'Perak'], ['09 40', 'Perlis'], ['10 41 42 43 44', 'Selangor'],
    ['11 45 46', 'Terengganu'], ['12 47 48 49', 'Sabah'], ['13 50 51 52 53', 'Sarawak'], ['14 54 55 56 57', 'Kuala Lumpur'], ['15 58', 'Labuan'], ['16', 'Putrajaya'],
  ].forEach(([codes, s]) => codes.split(' ').forEach((c) => { MY_PB[c] = `${s}, Malaysia`; }));
  Object.assign(MY_PB, {
    60: 'Brunei', 61: 'Indonesia', 62: 'Cambodia', 63: 'Laos', 64: 'Myanmar', 65: 'Philippines', 66: 'Singapore', 67: 'Thailand', 68: 'Vietnam',
    71: 'Born outside Malaysia, registered before 2001', 72: 'Born outside Malaysia, registered before 2001', 74: 'China', 75: 'India', 76: 'Pakistan',
    77: 'Saudi Arabia', 78: 'Sri Lanka', 79: 'Bangladesh', 82: 'Unknown state', 83: 'Asia-Pacific (e.g. Australia, New Zealand)', 84: 'South America',
    85: 'Africa', 86: 'Western Europe', 87: 'Britain or Ireland', 88: 'Middle East', 89: 'Far East (e.g. Japan, Korea, Taiwan)',
    90: 'Caribbean or Central America', 91: 'North America', 92: 'Eastern Europe', 93: 'Other countries (e.g. Afghanistan, Nepal, Hong Kong)',
    98: 'Stateless', 99: 'Refugee, UN, Mecca or unspecified',
  });
  function myKad(q) {
    const d = String(q).replace(/[\s-]/g, '');
    if (!/^\d{12}$/.test(d)) return null;
    const yy = +d.slice(0, 2), mm = +d.slice(2, 4), dd = +d.slice(4, 6);
    const nowYY = new Date().getFullYear() % 100;
    const year = (yy <= nowYY ? 2000 : 1900) + yy;
    const dt = new Date(Date.UTC(year, mm - 1, dd));
    const dateOk = dt.getUTCMonth() === mm - 1 && dt.getUTCDate() === dd;
    const pb = d.slice(6, 8);
    return { d, year, dt, dateOk, pb, place: MY_PB[+pb] || MY_PB[pb] || null, male: +d[11] % 2 === 1 };
  }
  function runMyKad(q) {
    const r = myKad(q);
    if (!r) return out(card({ title: 'Malaysian IC (MyKad)', verdict: 'Not a MyKad number', level: 'warn', note: 'A MyKad number has 12 digits: YYMMDD-PB-####, e.g. 900101-14-5678.' }));
    const fmtd = `${r.d.slice(0, 6)}-${r.d.slice(6, 8)}-${r.d.slice(8)}`;
    const age = r.dateOk ? Math.floor((Date.now() - r.dt) / (365.2425 * 864e5)) : null;
    const problems = [];
    if (!r.dateOk) problems.push('The first six digits are not a real date, so the number is mistyped or not genuine.');
    if (!r.place) problems.push(`Place code ${r.pb} is not in use, so the number is mistyped or not genuine.`);
    out(card({
      title: 'Malaysian IC (MyKad)', verdict: problems.length ? 'Does not look like a genuine MyKad number' : 'Well-formed MyKad number', level: problems.length ? 'bad' : 'good',
      rows: [['IC number', fmtd],
        ['Date of birth', r.dateOk ? `${r.dt.toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })} (age ${age})` : 'Invalid date'],
        ['Place of birth', r.place ? `${r.place} (code ${r.pb})` : `Unknown code ${r.pb}`], ['Sex', r.male ? 'Male (last digit odd)' : 'Female (last digit even)']],
      items: problems,
      note: 'Decoded on this device; nothing is sent. The century is a guess (00 to this year = 2000s). Born-abroad codes 71/72 were used before 2001. Malaysia has no public name lookup for IC numbers.',
    }));
  }

  /* ---------------------------------------------------------------- Singapore bank account number, offline */
  // Lengths from the ABS FAST fact sheet (abs.org.sg, 2026) and bank guidance; branch code included where the bank requires it.
  const BANK_LEN = {
    6: ['MUFG Bank'],
    9: ['POSB (all 9-digit accounts are POSB)'],
    10: ['DBS (first 3 digits = branch code)', 'UOB (first 3 digits = branch code)', 'OCBC (older 10-digit, first 3 digits = branch code)', 'Standard Chartered', 'Citibank', 'CIMB (savings start with 1, current with 2)', 'Deutsche Bank'],
    11: ['Maybank', 'ICICI Bank', 'BNP Paribas', 'Mizuho Bank'],
    12: ['OCBC (3-digit branch code + 9 digits)', 'HSBC (3-digit branch code + 9 digits)'],
    14: ['State Bank of India (branch code + account)'],
    15: ['Bank of China'],
    18: ['HL Bank'],
  };
  function runBank(q) {
    const d = q.replace(/[\s\-.]/g, '');
    if (!/^\d{6,19}$/.test(d)) return out(card({ title: 'Bank account number', verdict: 'Enter the account number, digits only', level: 'warn', note: 'Dashes and spaces are fine; letters are not. For a PayNow number or UEN use the Phone or UEN tab.' }));
    const cands = (BANK_LEN[d.length] || []).slice();
    if (d.length === 10) {
      if (/^[12]/.test(d)) cands.sort((a, b) => (b.startsWith('CIMB') ? 1 : 0) - (a.startsWith('CIMB') ? 1 : 0));
    }
    const rows = [['Number', d], ['Length', `${d.length} digits`]];
    const items = [];
    if ((d.length === 15 || d.length === 16) && luhnDigit(d.slice(0, -1)) === d.slice(-1)) items.push('This passes the card-number check: it may be a credit or debit card number, not an account.');
    if (d.length === 9) items.push('9 digits: POSB. The branch code for all POSB accounts is 081.');
    if (d.length === 7) items.push('7 digits may be a DBS account written without its 3-digit branch code in front.');
    const verdict = cands.length === 1 ? cands[0] : cands.length ? `${cands.length} banks use ${d.length}-digit account numbers` : `No Singapore bank is known to use ${d.length}-digit numbers`;
    out(card({
      title: 'Bank account number', verdict, level: cands.length ? 'good' : 'warn', rows: rows.concat([['Possible banks', cands.join(' · ') || 'None known']]), items,
      note: 'Worked out from the number’s length only, on this device. Several banks share 10-digit numbers, so confirm with the bank (for example, by a production order). Digital banks (GXS, Trust, MariBank) are not covered yet. Account holder names are never public.',
    }));
  }

  /* ---------------------------------------------------------------- UEN / ACRA */
  const ACRA_SETS = [['d_3f960c10fed6145404ca7b821f263b87', 'ACRA'], ['d_b1d2b840ab9e993570c037b706b39bb8', 'Other agencies']];
  const UEN_TYPES = {
    LL: 'Limited liability partnership', LP: 'Limited partnership', FC: 'Foreign company', PF: 'Public accounting firm',
    RF: 'Representative office', SS: 'Society', CC: 'Charity', CS: 'Co-operative society', TU: 'Trade union', MB: 'Mosque or Muslim body',
    CP: 'Political party', NB: 'News bureau', GS: 'Government school', GA: 'Government agency', MC: 'Management corporation (strata)',
  };
  function uenKind(u) {
    if (/^\d{8}[A-Z]$/.test(u)) return 'Business (sole proprietor or partnership), registered with ACRA';
    if (/^(18|19|20)\d{7}[A-Z]$/.test(u)) return `Local company, registered in ${u.slice(0, 4)}`;
    const m = u.match(/^([TSR])(\d{2})([A-Z]{2})\d{4}[A-Z]$/);
    if (m) return `${UEN_TYPES[m[3]] || `Other entity (type code ${m[3]})`}, issued ${m[1] === 'T' ? '20' : m[1] === 'S' ? '19' : '18'}${m[2]}`;
    return null;
  }
  const label = (k) => k.replace(/_desc$|_description$/, '').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()).replace(/\bUen\b/g, 'UEN');
  async function runUEN(q) {
    const raw = q.trim();
    const u = raw.toUpperCase().replace(/\s+/g, '');
    const kind = uenKind(u);
    status('Searching ACRA open data…');
    let rows = [];
    let failed = 0;
    if (kind) {
      const res = await Promise.all(ACRA_SETS.map(([id]) => getJSON(`https://data.gov.sg/api/action/datastore_search?resource_id=${id}&filters=${enc(JSON.stringify({ uen: u }))}&limit=5`, {}, 15000)));
      res.forEach((r) => { if (!r || !r.result) failed++; else rows = rows.concat(r.result.records || []); });
    } else {
      if (raw.length < 3) { status(''); return out(card({ title: 'UEN · ACRA', verdict: 'Enter a UEN or at least 3 letters of a name', level: 'warn' })); }
      const r = await getJSON(`https://data.gov.sg/api/action/datastore_search?resource_id=${ACRA_SETS[0][0]}&q=${enc(raw)}&limit=20`, {}, 15000);
      if (!r || !r.result) failed++; else rows = r.result.records || [];
    }
    status('');
    const links = [['BizFile+ (ACRA)', 'https://www.bizfile.gov.sg/'], ['UEN search (uen.gov.sg)', 'https://www.uen.gov.sg/'],
      kind ? ['OpenCorporates', `https://opencorporates.com/companies/sg/${enc(u)}`] : ['OpenCorporates', `https://opencorporates.com/companies/sg?q=${enc(raw)}`],
      ['Google', `https://www.google.com/search?q=${enc(`"${kind ? u : raw}"`)}`]];
    let html = '';
    if (kind) html += card({ title: 'UEN format', verdict: kind, level: 'good', rows: [['UEN', u]] });
    if (failed && !rows.length) {
      html += card({ title: 'ACRA open data', verdict: 'The ACRA data service did not answer', level: 'warn', links,
        note: 'data.gov.sg limits how often it can be searched without an account. Wait a minute and try again, or use the buttons.' });
    } else if (!rows.length) {
      html += card({ title: 'ACRA open data', verdict: kind ? 'No entity found with this UEN' : 'No entity names match', level: 'warn', links,
        note: kind ? 'A correctly formatted UEN that is not on the register may be mistyped or made up. Check on BizFile+.' : 'Try fewer words, or the exact registered name.' });
    } else {
      rows.slice(0, 20).forEach((rec) => {
        const status_ = rec.uen_status_desc || rec.entity_status_description || '';
        const r = Object.entries(rec).filter(([k, v]) => !k.startsWith('_') && v && v !== 'na' && v !== 'NA').map(([k, v]) => [label(k), v]);
        html += card({ title: rec.entity_name || 'Entity', verdict: status_ ? `${status_}${rec.entity_type_desc ? ` · ${rec.entity_type_desc}` : ''}` : '', level: /^registered$|live/i.test(status_) ? 'good' : 'warn', rows: r });
      });
      html += card({ title: 'More detail', links, note: `From ACRA's open data on data.gov.sg, updated monthly. Officers, shareholders and filings are only in the paid BizFile+ business profile.${!kind && rows.length >= 20 ? ' Showing the first 20 matches.' : ''}` });
    }
    out(html);
  }

  /* ---------------------------------------------------------------- tabs and wiring */
  function detect(q) {
    const s = q.trim();
    if (cryptoKind(s)) return 'crypto';
    if (/^[STFGM]\d{7}[A-Z]$/i.test(s.replace(/\s+/g, ''))) return 'nric';
    if (/^\d{6}-\d{2}-\d{4}$/.test(s) && myKad(s).dateOk && myKad(s).place) return 'mykad';
    const dg = s.replace(/[\s\-/]/g, '');
    if (/^\d{15}$/.test(dg) && luhnDigit(dg.slice(0, 14)) === dg[14] && !/^\+/.test(s)) return 'imei';
    { const pc = plateCheck(s); if (pc && pc.ok && /^[A-Z]{1,3}\s?\d{1,4}\s?[A-Z]$/i.test(s)) return 'vehicle'; }
    if (/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(s)) return 'email';
    if (/^https?:\/\/|^[a-z0-9.-]+\.[a-z]{2,}\/\S/i.test(s)) return 'link';
    if (isIPv4(s) || isIPv6(s) || /\.onion\/?$/i.test(s)) return 'ip';
    if (uenKind(s.toUpperCase().replace(/\s+/g, ''))) return 'uen';
    const digits = s.replace(/[\s\-().]/g, '');
    if (/^\+?\d{7,15}$/.test(digits)) return 'phone';
    if (/^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/.*)?$/i.test(s)) return 'domain';
    return null;
  }
  function setTab(t, keepOut) {
    tab = t;
    document.querySelectorAll('#osintTabs .chip').forEach((c) => c.setAttribute('aria-selected', String(c.dataset.t === t)));
    const def = TABS.find((x) => x[0] === t);
    $('osintForm').hidden = t === 'image';
    $('osintImage').hidden = t !== 'image';
    $('osintInput').placeholder = def[2];
    $('osintInput').inputMode = t === 'phone' || t === 'imei' || t === 'bank' || t === 'mykad' ? 'tel' : t === 'email' ? 'email' : t === 'link' ? 'url' : 'text';
    if (!keepOut) { out(''); status(''); }
    if (location.hash !== `#osint/${t}`) history.replaceState(null, '', `#osint/${t}`);
  }
  async function run() {
    const q = $('osintInput').value.trim();
    if (!q) return;
    const d = detect(q);
    // Obvious mismatch (e.g. an email typed on the Phone tab): switch to the right tab.
    const keep = (tab === 'username' && d === 'domain') || (tab === 'uen' && d === 'phone') || (tab === 'domain' && d === 'link') || (tab === 'link' && d === 'domain')
      || (tab === 'vehicle' && d !== 'link') || (tab === 'imei' && d === 'phone') || (tab === 'phone' && d === 'imei')
      || ((tab === 'bank' || tab === 'mykad') && ['phone', 'imei', 'mykad'].includes(d));
    if (d && d !== tab && !keep) setTab(d, true);
    $('osintGo').disabled = true;
    try {
      if (tab === 'phone') runPhone(q);
      else if (tab === 'ip') await runIP(q);
      else if (tab === 'domain') await runDomain(q);
      else if (tab === 'email') await runEmail(q);
      else if (tab === 'username') runUsername(q);
      else if (tab === 'uen') await runUEN(q);
      else if (tab === 'link') await runLink(q);
      else if (tab === 'crypto') await runCrypto(q);
      else if (tab === 'vehicle') runVehicle(q);
      else if (tab === 'imei') runImei(q);
      else if (tab === 'nric') runNric(q);
      else if (tab === 'mykad') runMyKad(q);
      else if (tab === 'bank') runBank(q);
    } catch (err) {
      console.error(err); status('Something went wrong with this check. Try again.');
    } finally { $('osintGo').disabled = false; }
  }

  window.loadOsint = function loadOsint() {
    if (!bound) {
      bound = true;
      $('osintTabs').innerHTML = TABS.map(([t, n]) => `<button type="button" class="chip" role="tab" data-t="${t}">${esc(n)}</button>`).join('');
      $('osintTabs').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) { setTab(b.dataset.t); if (b.dataset.t !== 'image') $('osintInput').focus(); } });
      $('osintForm').addEventListener('submit', (e) => { e.preventDefault(); run(); });
      $('osintOut').addEventListener('click', (e) => {
        const cp = e.target.closest('[data-copy]');
        if (cp) { navigator.clipboard.writeText(cp.dataset.copy).then(() => { cp.textContent = 'Copied'; }, () => {}); return; }
        const b = e.target.closest('[data-osint-go]');
        if (b) { setTab(b.dataset.osintGo); $('osintInput').value = b.dataset.q; run(); }
      });
      initImage();
    }
    const m = location.hash.match(/^#osint\/(\w+)/);
    setTab(m && TABS.some((x) => x[0] === m[1]) ? m[1] : tab, true);
  };

  // Exposed for automated tests only.
  window.__osint = { parsePhone, readExif, uenKind, detect, specialRange, inRanges, nricCheck, plateCheck, luhnDigit, cryptoKind, myKad };
})();
