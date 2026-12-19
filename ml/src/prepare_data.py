"""
Build the training dataset for PhishGuard.

Sources
-------
1. PhiUSIIL Phishing URL Dataset (UCI, 2024) – 235,795 URLs.
   NOTE: in PhiUSIIL label 1 = legitimate, 0 = phishing (we invert it).
   Its legitimate URLs are ALL homepages of the form "https://www.<domain>",
   which is a strong dataset artefact (any URL with a path / http would be
   "phishing"). To prevent the model from learning this shortcut we add:
2. Malicious URLs Dataset (Kaggle, sid321axn, "malicious_phish.csv")
   – benign URLs with real paths/queries + additional phishing URLs.
   Classes 'defacement' and 'malware' are dropped (out of scope).

Output: ml/data/processed/dataset.csv  (columns: url, label, source)
        label: 1 = phishing, 0 = legitimate
"""
from __future__ import annotations

import re
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
OUT = ROOT / "data" / "processed"
SEED = 42
MAX_BENIGN_EXTRA = 200_000  # cap so homepage vs deep-URL legit samples stay balanced


def canonical(url: str) -> str:
    u = str(url).strip().lower()
    u = re.sub(r"^[a-z][a-z0-9+.-]*://", "", u)
    u = u[4:] if u.startswith("www.") else u
    return u.rstrip("/")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)

    phi = pd.read_csv(RAW / "PhiUSIIL_Phishing_URL_Dataset.csv", usecols=["URL", "label"])
    phi = pd.DataFrame({"url": phi["URL"], "label": 1 - phi["label"], "source": "phiusiil"})

    mal = pd.read_csv(RAW / "malicious_phish.csv")
    mal = mal[mal["type"].isin(["benign", "phishing"])]
    mal = pd.DataFrame({"url": mal["url"], "label": (mal["type"] == "phishing").astype(int), "source": "malicious_phish"})
    benign = mal[mal.label == 0].sample(n=min(MAX_BENIGN_EXTRA, (mal.label == 0).sum()), random_state=SEED)
    mal = pd.concat([benign, mal[mal.label == 1]])

    df = pd.concat([phi, mal], ignore_index=True)
    df["url"] = df["url"].astype(str).str.strip()
    df = df[df["url"].str.len().between(4, 2000)]
    df["key"] = df["url"].map(canonical)

    before = len(df)
    # remove URLs that appear with BOTH labels (label noise), then duplicates
    conflict = df.groupby("key")["label"].nunique()
    df = df[~df["key"].isin(conflict[conflict > 1].index)]
    df = df.drop_duplicates("key").drop(columns="key").sample(frac=1, random_state=SEED).reset_index(drop=True)

    df.to_csv(OUT / "dataset.csv", index=False)
    print(f"rows before cleaning: {before:,} -> after: {len(df):,}")
    print(df.groupby(["source", "label"]).size().rename("count").to_string())
    print("total label distribution:", df["label"].value_counts().to_dict())


if __name__ == "__main__":
    main()
