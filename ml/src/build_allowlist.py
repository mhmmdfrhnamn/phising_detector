"""Build backend/app/data/tranco_top.txt (top-100k popular domains, Tranco list)
used by the rule engine as an allow-list signal.

Download: https://tranco-list.eu/top-1m.csv.zip -> ml/data/raw/top-1m.csv
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "ml" / "data" / "raw" / "top-1m.csv"
DST = ROOT / "backend" / "app" / "data" / "tranco_top.txt"
TOP_N = 100_000

domains = []
with SRC.open(encoding="utf-8") as fh:
    for line in fh:
        _, d = line.strip().split(",", 1)
        domains.append(d.lower())
        if len(domains) >= TOP_N:
            break
DST.parent.mkdir(parents=True, exist_ok=True)
DST.write_text("\n".join(domains), encoding="utf-8")
print(f"wrote {len(domains):,} domains to {DST}")
