# Hambalang Search Guide

Singapore offence lookup: arrestable, bailable, process and maximum punishment, with direct links to Singapore Statutes Online.

- **Penal Code:** the CPC 2010 First Schedule.
- **Other Acts:** the Act's own arrest power where one exists, otherwise the CPC First Schedule default for offences against other laws (≥3 years → arrestable, not bailable).
- **Quick arrest check:** for offences not yet indexed, pick the Act and maximum punishment.
- **Charge:** type an offence code (`379`, `PC 420`, `POHA 3`) for a draft charge with `[placeholders]` and a filled-in sample, both copyable.
- **Property:** an exhibit list that writes standard descriptions (phones, cash with totals, cards by last 4 digits, jewellery, vehicles, suspected drugs, weapons, computers, documents) and a draft s.370(1) report to court with the one-year date, the matching s.370(2) order and the s.371/372 value thresholds. Runs on the device; nothing typed is saved.
- **OSINT:** phone, IP / VPN / Tor, domain, email, username, image and UEN / ACRA checks.

## OSINT tab

Runs entirely in the browser; there is no server.

- **Phone:** offline, from Google's libphonenumber data in `js/osint-phone.js` (country, line type, the telco a number block was first issued to). Rebuild with `pip install phonenumbers && python3 scripts/build_osint_phone.py`.
- **IP / VPN / Tor, domain, email, UEN:** free public services that allow browser requests: ipinfo.io, the Tor directory (Onionoo), RDAP, Google DNS-over-HTTPS, crt.sh, data.gov.sg (ACRA open data), and the X4BNet VPN and datacentre lists on GitHub. Only what the user types is sent to them; if one does not answer, the result says so. proxycheck.io stopped answering browser pages in Nov 2026, so it is a link-out.
- **Image:** camera details and GPS are read on the device. Reverse search opens Google Lens, Bing, Yandex or TinEye. Google blocks photo uploads from other sites since Nov 2026, so on a phone the Lens button uses the share menu, and on a computer it copies the photo for pasting into Lens.
- **Link · URL:** phishing signs checked on the device (brand names on unofficial sites, look-alike characters, short links, risky endings, @ tricks), domain age from RDAP, then urlscan.io, VirusTotal, Google Safe Browsing and archive buttons to save evidence.
- **Crypto wallet:** detects Bitcoin, Ethereum/EVM and TRON addresses; live balances from mempool.space, the publicnode Ethereum RPC (ETH and USDT) and TronGrid (TRX and USDT); explorer and Chainabuse links.
- **Vehicle plate, IMEI, NRIC · FIN:** check letters/digits worked out on the device (plate mod-19 checksum, IMEI Luhn, NRIC/FIN mod-11). Nothing is sent. Wrong plate letters list valid plates one misread away. No public service returns an owner or person for these.
- **Malaysian IC, bank account:** MyKad numbers decoded on the device (date of birth, place of birth, sex). Singapore bank account numbers matched to banks by length (ABS FAST fact sheet), with a card-number warning.
- **Username:** link-outs only. Sites block other pages from checking profiles, so bulk checks go through WhatsMyName and similar free sites.

Static site with no build step and no runtime dependencies. Open `index.html` through any static server (`python3 -m http.server`).

Data format and sources: [`data/README.md`](data/README.md). Validate with `python3 scripts/validate.py`.

Reference only, not legal advice.

## Private (password-protected) site

The published site is encrypted. `.github/workflows/deploy.yml` builds `dist/` with `scripts/build-encrypted.mjs`, which packs all data into one AES-256-GCM file (`data/vault.json`, key derived with PBKDF2-SHA256 over 600,000 iterations). The page asks for the password and decrypts the data in the browser. The password lives only in the GitHub secret `SITE_PASSWORD`.

One-time setup:
1. **Settings → Secrets and variables → Actions → New repository secret.** Name: `SITE_PASSWORD`, value: a passphrase of 12+ characters.
2. **Settings → Pages → Build and deployment → Source:** choose **GitHub Actions**.
3. Merge to `main`. The workflow deploys the encrypted site.

What this protects: the deployed website. What it does not protect: this repository's source and its git history. Make the repository private if those must be hidden too (Pages from a private repo requires a paid GitHub plan).

## Automatic updates

A scheduled Claude review runs every Monday and Thursday (2:37pm SGT) and pushes its changes to a `claude/data-review-<date>` branch. `.github/workflows/auto-merge.yml` then merges that branch into `main` and redeploys the site, but only if every check passes:

1. `scripts/validate.py`: data is well-formed.
2. `scripts/safety_check.py`: nothing deleted, no statute removed, no Act losing more than 5% of its rows, no drop in charge templates or NPC boundaries, no placeholder text.
3. The encrypted build succeeds.

If any check fails, the branch is left unmerged and the failed run shows in the Actions tab. To stop auto-merging, delete `.github/workflows/auto-merge.yml` or disable it under Actions.

## Display settings

The slider icon in the top bar opens the Appearance Studio (`js/display.js`). Everything is saved on the device and applies live.

- **Classic UI:** one tap restores the original look (layout, colours, icons, motion). It keeps your text size and font, and the same button brings your own look back.
- **Layouts:** Modern Split (sticky search, list and detail side by side), Atelier Editorial (serif reading column), Compact Reference (dense rows), Omni-Hub (one smart box for sections, postcodes, IDs, phones, plates), Classic Original.
- **Themes:** Atelier Noir Gold, Quiet Luxury Ivory, Swiss Minimal, Velvet Emerald, Porcelain Silk, Daylight Frost, Champagne Frost, plus Default, Outlook blue, Navy, Forest, Sepia, High contrast. All have light and dark.
- **Animation:** Lively, Medium, Subtle, None. Only `transform` and `opacity` are animated, and the OS reduced-motion setting starts it at None.
- **Icons:** Realistic, Emoji, Minimal, None. Arrest, bail and process symbols stay in every style.
- **Font and size:** system, modern sans, editorial serif, architectural grotesk, monospace and accessible fonts; S / M / L / XL, a slider or A− / A+ (the root rem is scaled, no CSS zoom). `?classic` in the address opens the Classic UI.
