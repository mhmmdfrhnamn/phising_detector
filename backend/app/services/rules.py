"""Rule-based heuristic engine (layer 2).

Each rule inspects the parsed URL / features and may add (or subtract)
risk points with a human readable explanation in Indonesian.
"""
from __future__ import annotations

from functools import lru_cache

from features import BRANDS, brand_analysis

from app.core.config import get_settings

# Hosts/platforms where anyone can publish content. Popular, but frequently
# abused for phishing, so they never get the "trusted domain" bonus.
UGC_HOSTS = {
    "sites.google.com", "docs.google.com", "drive.google.com", "forms.gle", "script.google.com",
    "storage.googleapis.com", "firebasestorage.googleapis.com", "dl.dropboxusercontent.com",
    "onedrive.live.com", "1drv.ms", "translate.goog", "t.me", "linktr.ee",
}
UGC_REGISTERED = {
    "github.io", "gitlab.io", "pages.dev", "workers.dev", "netlify.app", "vercel.app",
    "herokuapp.com", "firebaseapp.com", "web.app", "appspot.com", "blogspot.com",
    "wordpress.com", "wixsite.com", "weebly.com", "000webhostapp.com", "webflow.io",
    "glitch.me", "repl.co", "replit.dev", "replit.app", "notion.site", "ipfs.io",
    "typeform.com", "jotform.com", "ngrok.io", "ngrok-free.app", "ngrok.app",
    "trycloudflare.com", "azurewebsites.net", "windows.net", "amazonaws.com",
    "cloudfront.net", "myshopify.com", "square.site", "godaddysites.com", "mailchi.mp",
    "canva.site", "framer.website", "framer.app", "sharepoint.com", "my.canva.site",
    "googleusercontent.com", "r2.dev", "surge.sh", "render.com", "onrender.com",
    "fly.dev", "bit.ly", "tinyurl.com", "duckdns.org", "no-ip.com", "ddns.net",
}


@lru_cache
def tranco_ranks() -> dict[str, int]:
    path = get_settings().data_dir / "tranco_top.txt"
    ranks: dict[str, int] = {}
    if path.exists():
        for i, line in enumerate(path.read_text(encoding="utf-8").split(), 1):
            ranks.setdefault(line.strip().lower(), i)
    return ranks


def is_ugc_platform(p: dict) -> bool:
    return p["host_no_www"] in UGC_HOSTS or p["registered_domain"] in UGC_REGISTERED


def trusted_rank(p: dict) -> int | None:
    if is_ugc_platform(p):
        return None
    return tranco_ranks().get(p["registered_domain"])


def official_brand(p: dict) -> str | None:
    for brand, domains in BRANDS.items():
        if p["registered_domain"] in domains:
            return brand
    return None


def evaluate_rules(p: dict, f: dict) -> tuple[list[dict], dict]:
    """Return (reasons, context). Each reason: code, description, impact, severity."""
    reasons: list[dict] = []

    def add(code, desc, impact, severity):
        reasons.append({"source": "rule", "code": code, "description": desc, "impact": impact, "severity": severity})

    brand = brand_analysis(p)
    rank = trusted_rank(p)
    official = official_brand(p)

    # ---------------- risky signals
    if f["has_ip"]:
        add("ip_address", "Menggunakan alamat IP sebagai host, bukan nama domain", 25, "high")
    if brand["typosquat"]:
        add("typosquatting", f"Nama domain '{p['domain']}' sangat mirip brand '{brand['closest_brand']}' (typosquatting)", 35, "critical")
    if brand["brand_abused"] and not official:
        add("brand_abuse", f"Menyebut brand '{brand['brand_abused']}' di subdomain/path, padahal bukan domain resminya", 25, "high")
    if f["num_at"] > 0:
        add("at_symbol", "Mengandung simbol '@' yang dapat menyamarkan tujuan sebenarnya", 15, "medium")
    if f["has_punycode"]:
        add("punycode", "Menggunakan punycode/IDN (xn--), indikasi serangan homograph", 25, "high")
    if f["is_suspicious_tld"]:
        add("suspicious_tld", f"Ekstensi domain '.{p['suffix']}' sering disalahgunakan untuk phishing", 10, "medium")
    if f["is_shortener"]:
        add("shortener", "Menggunakan URL shortener yang menyembunyikan alamat tujuan", 15, "medium")
    if f["num_suspicious_keywords"] >= 2 and not rank:
        add("keywords", f"Mengandung {int(f['num_suspicious_keywords'])} kata kunci sensitif (login, verify, account, dll.)", 10, "medium")
    if f["num_subdomains"] >= 3:
        add("many_subdomains", f"Memiliki {int(f['num_subdomains'])} level subdomain (struktur tidak wajar)", 10, "medium")
    if f["has_port"]:
        add("non_standard_port", f"Menggunakan port tidak standar ({p['port']})", 10, "medium")
    if not f["is_https"]:
        add("no_https", "Tidak menggunakan HTTPS (koneksi tidak terenkripsi)", 5, "low")
    if f["has_suspicious_extension"]:
        add("suspicious_file", "Mengarah ke file yang berpotensi berbahaya (.exe, .apk, .zip, dll.)", 15, "high")
    if f["double_slash_in_path"]:
        add("redirect_pattern", "Terdapat pola '//' di path yang sering dipakai untuk redirect", 10, "medium")
    if f["url_length"] > 120:
        add("long_url", f"URL sangat panjang ({int(f['url_length'])} karakter)", 5, "low")
    if f["has_email_in_url"]:
        add("email_in_url", "Mengandung alamat email di URL (pola umum link phishing tertarget)", 10, "medium")
    if is_ugc_platform(p):
        add("ugc_platform", f"Di-hosting di platform publik ({p['registered_domain']}) yang sering disalahgunakan", 5, "low")

    # ---------------- trust signals
    if official:
        add("official_brand", f"Domain resmi milik brand '{official}'", -30, "info")
    if rank:
        add("trusted_domain", f"Domain termasuk situs populer dunia (peringkat Tranco #{rank:,})", -25 if rank <= 10_000 else -10, "info")

    context = {"brand": brand, "tranco_rank": rank, "official_brand": official, "ugc_platform": is_ugc_platform(p)}
    return reasons, context
