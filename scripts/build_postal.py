#!/usr/bin/env python3
"""Build data/geo/postal.json: every Singapore postal code with its location.

OneMap's address search now needs a login, so the NPC finder looks addresses up
on the device instead. Sources are free copies of OneMap's postal code data
(Singapore Open Data Licence):
  - faezlatiff/SingaporePostalToLatLong, postal_codes_22_06_2023.json (main)
  - isen-ng/singapore-postal-codes-1, database.json.gz (June 2020, fills gaps)

Usage: python3 scripts/build_postal.py <2023.json> <2020 database.json.gz>
Output rows: "postal|lat|lng|address", one per line, lat/lng to 5 decimals (~1 m).
"""
import gzip, json, pathlib, re, sys, datetime

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "geo" / "postal.json"
SG = (1.15, 1.48, 103.6, 104.1)  # lat/lng box around Singapore

def ok(lat, lng):
    return SG[0] <= lat <= SG[1] and SG[2] <= lng <= SG[3]

def clean(addr):
    addr = re.sub(r"\s+SINGAPORE\s+\d{6}$", "", addr.strip())
    return re.sub(r"\s+", " ", addr).replace("|", "/")

rows = {}
main = json.loads(pathlib.Path(sys.argv[1]).read_text())
for p, r in main.items():
    if not re.fullmatch(r"\d{6}", p):
        continue
    try:
        lat, lng = float(r["lat"]), float(r["lon"])
    except (KeyError, ValueError):
        continue
    if ok(lat, lng):
        rows[p] = (lat, lng, clean(r.get("address", "")))
n_main = len(rows)

with gzip.open(sys.argv[2], "rt") as f:
    for r in json.load(f):
        p = r.get("POSTAL", "")
        if p in rows or not re.fullmatch(r"\d{6}", p):
            continue
        try:
            lat, lng = float(r["LATITUDE"]), float(r["LONGITUDE"])
        except (KeyError, ValueError):
            continue
        if ok(lat, lng):
            rows[p] = (lat, lng, clean(r.get("ADDRESS", "")))

text = "\n".join(f"{p}|{lat:.5f}|{lng:.5f}|{a}" for p, (lat, lng, a) in sorted(rows.items()))
OUT.write_text(json.dumps({
    "source": "OneMap (Singapore Land Authority) postal code data, community copies dated 22 Jun 2023 and Jun 2020. Singapore Open Data Licence.",
    "sourceUpdated": "22/06/2023",
    "built": datetime.date.today().strftime("%d/%m/%Y"),
    "count": len(rows),
    "rows": text,
}, ensure_ascii=False, separators=(",", ":")))
print(f"{OUT.relative_to(ROOT)}: {len(rows)} postal codes ({n_main} from 2023, {len(rows) - n_main} from 2020), {OUT.stat().st_size // 1024} KB")
