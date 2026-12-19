"""Exploratory Data Analysis (EDA) for PhishGuard.

Generates clean publication-ready charts in ml/reports/figures/ (and copies
them to docs/images/) for the UAS report:
  - eda_class_distribution.png
  - eda_url_length.png
  - eda_top_tlds.png
  - eda_feature_correlation.png
"""
from __future__ import annotations

import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402
import seaborn as sns  # noqa: E402
import tldextract  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "processed" / "dataset.csv"
FEAT = ROOT / "data" / "processed" / "features.pkl"
FIG = ROOT / "reports" / "figures"

sns.set_theme(style="whitegrid")


def main() -> None:
    FIG.mkdir(parents=True, exist_ok=True)
    df = pd.read_csv(DATA)
    df["label_name"] = df["label"].map({0: "Legitimate", 1: "Phishing"})

    # 1. Class distribution by source
    fig, axes = plt.subplots(1, 2, figsize=(10, 4))
    counts = df["label_name"].value_counts()
    axes[0].bar(counts.index, counts.values, color=["#10b981", "#ef4444"])
    axes[0].set_title("Distribusi Kelas Total")
    axes[0].set_ylabel("Jumlah URL")
    for i, v in enumerate(counts.values):
        axes[0].text(i, v + 3000, f"{v:,}\n({v/len(df)*100:.1f}%)", ha="center", fontsize=9)

    ct = pd.crosstab(df["source"], df["label_name"])
    ct.plot(kind="bar", ax=axes[1], color=["#10b981", "#ef4444"], rot=0)
    axes[1].set_title("Distribusi Kelas per Sumber Dataset")
    axes[1].set_xlabel("Sumber")
    axes[1].set_ylabel("Jumlah URL")
    plt.tight_layout()
    plt.savefig(FIG / "eda_class_distribution.png", dpi=150)
    plt.close()

    # 2. URL length distribution
    df["url_len"] = df["url"].str.len().clip(upper=200)
    plt.figure(figsize=(8, 4.2))
    for name, color in [("Legitimate", "#10b981"), ("Phishing", "#ef4444")]:
        sub = df[df["label_name"] == name]["url_len"]
        sns.kdeplot(sub, label=f"{name} (median={sub.median():.0f})", fill=True, alpha=0.3, color=color)
    plt.xlabel("Panjang URL (dibatasi 200 karakter)")
    plt.ylabel("Densitas")
    plt.title("Distribusi Panjang URL: Legitimate vs Phishing")
    plt.legend()
    plt.tight_layout()
    plt.savefig(FIG / "eda_url_length.png", dpi=150)
    plt.close()

    # 3. Top TLDs in phishing
    ext = tldextract.TLDExtract(suffix_list_urls=())
    sample = df[df["label"] == 1].sample(n=min(50_000, (df["label"] == 1).sum()), random_state=42)
    tlds = sample["url"].map(lambda u: ext(u).suffix.split(".")[-1] if ext(u).suffix else "none")
    top_tlds = tlds.value_counts().head(12)[::-1]
    plt.figure(figsize=(7, 4.5))
    plt.barh(top_tlds.index, top_tlds.values, color="#f97316")
    plt.title("12 TLD Terbanyak pada URL Phishing (sampel 50k)")
    plt.xlabel("Jumlah URL")
    plt.tight_layout()
    plt.savefig(FIG / "eda_top_tlds.png", dpi=150)
    plt.close()

    # 4. Feature correlation with label (if features.pkl exists)
    if FEAT.exists():
        f_df = pd.read_pickle(FEAT)
        num_cols = [c for c in f_df.columns if c not in ("label", "source", "is_https")]
        corr = f_df[num_cols].corrwith(f_df["label"]).dropna().sort_values()
        top_corr = pd.concat([corr.head(8), corr.tail(10)])
        plt.figure(figsize=(8, 5.5))
        colors = ["#10b981" if v < 0 else "#ef4444" for v in top_corr.values]
        plt.barh(top_corr.index, top_corr.values, color=colors)
        plt.axvline(0, color="#64748b", lw=0.8)
        plt.title("Korelasi Fitur dengan Label Phishing (Pearson r)")
        plt.xlabel("Korelasi (positif = indikasi phishing)")
        plt.tight_layout()
        plt.savefig(FIG / "eda_feature_correlation.png", dpi=150)
        plt.close()

    summary = {
        "total_urls": int(len(df)),
        "legitimate": int((df["label"] == 0).sum()),
        "phishing": int((df["label"] == 1).sum()),
        "median_len_legit": float(df[df["label"] == 0]["url"].str.len().median()),
        "median_len_phish": float(df[df["label"] == 1]["url"].str.len().median()),
        "mean_len_legit": round(float(df[df["label"] == 0]["url"].str.len().mean()), 1),
        "mean_len_phish": round(float(df[df["label"] == 1]["url"].str.len().mean()), 1),
    }
    (ROOT / "reports" / "eda_summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print("[eda] done:", summary)


if __name__ == "__main__":
    main()
