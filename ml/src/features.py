"""
URL feature extraction for PhishGuard.

All features are computed purely from the URL string (no network access),
so they are fast and deterministic. The SAME module is used for training
(ml/src/train.py) and for inference (backend), guaranteeing consistency.
"""
from __future__ import annotations

import ipaddress
import math
import re
from collections import Counter
from functools import lru_cache
from urllib.parse import urlsplit, unquote

import tldextract

# Offline extractor (uses the bundled public-suffix snapshot, no HTTP).
_EXTRACT = tldextract.TLDExtract(suffix_list_urls=())

SUSPICIOUS_TLDS = {
    "xyz", "top", "tk", "ml", "ga", "cf", "gq", "buzz", "club", "online", "site",
    "icu", "live", "work", "click", "link", "rest", "fit", "cyou", "monster",
    "shop", "store", "support", "info", "cam", "quest", "sbs", "cfd", "mom",
    "lol", "pw", "cc", "ws", "su", "zip", "mov", "country", "kim", "gdn", "bid",
    "win", "loan", "date", "racing", "review", "stream", "download", "xin",
}

SHORTENERS = {
    "bit.ly", "goo.gl", "tinyurl.com", "t.co", "ow.ly", "is.gd", "buff.ly",
    "adf.ly", "bitly.com", "cutt.ly", "rebrand.ly", "shorturl.at", "rb.gy",
    "tiny.cc", "s.id", "shorte.st", "v.gd", "lnkd.in", "t.ly", "bl.ink",
    "qrco.de", "short.io", "tr.im", "x.co", "soo.gd", "clck.ru",
}

SUSPICIOUS_KEYWORDS = [
    "login", "log-in", "signin", "sign-in", "verify", "verification", "account",
    "update", "secure", "security", "banking", "confirm", "password", "webscr",
    "ebayisapi", "suspend", "unlock", "wallet", "recover", "support", "billing",
    "invoice", "payment", "authenticate", "auth", "validate", "credential",
    "free", "bonus", "gift", "prize", "claim", "reward", "lucky", "airdrop",
    "token", "session", "alert", "limited", "restore", "helpdesk",
]

# brand -> official registered domains (used for typosquatting & brand abuse).
BRANDS: dict[str, set[str]] = {
    "paypal": {"paypal.com"}, "google": {"google.com", "google.co.id"},
    "facebook": {"facebook.com", "fb.com"}, "instagram": {"instagram.com"},
    "whatsapp": {"whatsapp.com", "whatsapp.net"}, "microsoft": {"microsoft.com"},
    "office": {"office.com"}, "outlook": {"outlook.com", "live.com"},
    "apple": {"apple.com"}, "icloud": {"icloud.com"}, "amazon": {"amazon.com"},
    "netflix": {"netflix.com"}, "linkedin": {"linkedin.com"},
    "twitter": {"twitter.com", "x.com"}, "yahoo": {"yahoo.com"},
    "dropbox": {"dropbox.com"}, "adobe": {"adobe.com"}, "ebay": {"ebay.com"},
    "steam": {"steampowered.com", "steamcommunity.com"}, "binance": {"binance.com"},
    "coinbase": {"coinbase.com"}, "metamask": {"metamask.io"},
    "telegram": {"telegram.org"}, "tiktok": {"tiktok.com"}, "dhl": {"dhl.com"},
    "fedex": {"fedex.com"}, "chase": {"chase.com"}, "wellsfargo": {"wellsfargo.com"},
    "bankofamerica": {"bankofamerica.com"}, "github": {"github.com"},
    # Indonesia
    "klikbca": {"klikbca.com"}, "bca": {"bca.co.id", "klikbca.com"},
    "bri": {"bri.co.id"}, "bni": {"bni.co.id"}, "mandiri": {"bankmandiri.co.id"},
    "livin": {"bankmandiri.co.id"}, "btn": {"btn.co.id"}, "cimb": {"cimbniaga.co.id"},
    "jenius": {"jenius.com"}, "dana": {"dana.id"}, "ovo": {"ovo.id"},
    "gopay": {"gopay.co.id"}, "gojek": {"gojek.com"}, "shopee": {"shopee.co.id", "shopee.com"},
    "tokopedia": {"tokopedia.com"}, "bukalapak": {"bukalapak.com"},
    "lazada": {"lazada.co.id"}, "telkomsel": {"telkomsel.com"},
    "pajak": {"pajak.go.id"}, "bpjs": {"bpjsketenagakerjaan.go.id", "bpjs-kesehatan.go.id"},
}
# Short brand names cause many false matches for substring checks.
_SUBSTRING_BRANDS = [b for b in BRANDS if len(b) >= 5]

SUSPICIOUS_EXTENSIONS = (".exe", ".scr", ".zip", ".rar", ".apk", ".bat", ".js", ".vbs", ".msi", ".jar")

FEATURE_NAMES: list[str] = [
    "url_length", "hostname_length", "path_length", "query_length", "num_path_segments",
    "num_dots", "num_hyphens", "num_underscores", "num_slashes", "num_at",
    "num_question", "num_equals", "num_ampersand", "num_percent", "num_tilde",
    "num_digits", "digit_ratio", "letter_ratio", "special_char_ratio",
    "entropy_url", "entropy_hostname", "num_subdomains", "domain_length",
    "domain_has_digits", "domain_hyphens", "tld_length", "is_suspicious_tld",
    "has_ip", "has_port", "is_https", "has_punycode", "is_shortener",
    "double_slash_in_path", "num_suspicious_keywords", "brand_in_subdomain_or_path",
    "brand_typosquat", "min_brand_distance", "longest_token", "avg_token_length",
    "max_consecutive_char", "has_suspicious_extension", "has_encoded_chars",
    "vowel_ratio_domain", "has_email_in_url",
]


# ---------------------------------------------------------------- helpers
def normalize_url(url: str) -> str:
    url = (url or "").strip().strip('"').strip("'")
    if not re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*://", url):
        url = "http://" + url
    return url


def shannon_entropy(s: str) -> float:
    if not s:
        return 0.0
    counts = Counter(s)
    n = len(s)
    return -sum((c / n) * math.log2(c / n) for c in counts.values())


@lru_cache(maxsize=50_000)
def levenshtein(a: str, b: str) -> int:
    if a == b:
        return 0
    if len(a) < len(b):
        a, b = b, a
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def _is_ip(host: str) -> bool:
    try:
        ipaddress.ip_address(host.strip("[]"))
        return True
    except ValueError:
        # hex / decimal encoded IPs like 0x7f000001 or 3232235777
        return bool(re.fullmatch(r"(0x[0-9a-f]+|\d{8,10})", host))


def _max_consecutive(s: str) -> int:
    best = cur = 0
    prev = None
    for ch in s:
        cur = cur + 1 if ch == prev else 1
        best = max(best, cur)
        prev = ch
    return best


def parse_url(url: str) -> dict:
    """Split a URL into the parts used by features, rules and the UI."""
    norm = normalize_url(url)
    try:
        parts = urlsplit(norm)
        host = (parts.hostname or "").lower()
        port = parts.port
    except ValueError:
        parts = urlsplit(norm.replace("[", "").replace("]", ""))
        host, port = (parts.netloc.split(":")[0].lower(), None)
    ext = _EXTRACT(host)
    host_no_www = host[4:] if host.startswith("www.") else host
    sub = ext.subdomain
    if sub == "www":
        sub = ""
    elif sub.startswith("www."):
        sub = sub[4:]
    registered = ext.top_domain_under_public_suffix if hasattr(ext, "top_domain_under_public_suffix") else ext.registered_domain
    return {
        "normalized": norm,
        "scheme": parts.scheme.lower(),
        "host": host,
        "host_no_www": host_no_www,
        "port": port,
        "path": parts.path or "",
        "query": parts.query or "",
        "subdomain": sub,
        "domain": ext.domain.lower(),
        "suffix": ext.suffix.lower(),
        "registered_domain": (registered or host).lower(),
    }


def brand_analysis(p: dict) -> dict:
    """Detect brand impersonation: typosquatting and brand-name abuse."""
    domain = p["domain"]
    registered = p["registered_domain"]
    best_brand, best_dist = None, 99
    for brand in BRANDS:
        if abs(len(brand) - len(domain)) > 2:
            continue
        d = levenshtein(domain, brand)
        if d < best_dist:
            best_brand, best_dist = brand, d
    official = registered in BRANDS.get(best_brand or "", set())
    # typosquat: 1-2 edits away from a brand (e.g. paypa1, g00gle) but not official
    typosquat = best_brand is not None and 0 < best_dist <= (1 if len(domain) <= 5 else 2) and not official
    # exact brand label but on a non-official registered domain (paypal.com-secure.xyz -> domain "com-secure")
    if best_dist == 0 and not official and best_brand:
        typosquat = True

    rest = (p["subdomain"] + "/" + p["path"] + "?" + p["query"]).lower()
    abused = None
    for brand in _SUBSTRING_BRANDS:
        if brand in rest or (brand in domain and domain != brand):
            if registered not in BRANDS[brand]:
                abused = brand
                break
    return {
        "closest_brand": best_brand,
        "brand_distance": best_dist if best_brand else 99,
        "typosquat": bool(typosquat),
        "brand_abused": abused,
    }


# ---------------------------------------------------------------- main API
def extract_features(url: str) -> dict[str, float]:
    p = parse_url(url)
    full = p["normalized"]
    # Remove scheme + leading "www." so that dataset artefacts (e.g. every
    # legitimate sample starting with https://www.) do not leak into features.
    body = re.sub(r"^[a-zA-Z][a-zA-Z0-9+.-]*://", "", full)
    if body.lower().startswith("www."):
        body = body[4:]
    body = body.rstrip("/")
    host = p["host_no_www"]
    path, query = p["path"], p["query"]
    if path == "/":
        path = ""

    n = max(len(body), 1)
    digits = sum(c.isdigit() for c in body)
    letters = sum(c.isalpha() for c in body)
    specials = n - digits - letters

    lower = body.lower()
    tokens = [t for t in re.split(r"[^a-zA-Z0-9]", body) if t]
    domain = p["domain"]
    vowels = sum(c in "aeiou" for c in domain)
    brand = brand_analysis(p)

    f = {
        "url_length": len(body),
        "hostname_length": len(host),
        "path_length": len(path),
        "query_length": len(query),
        "num_path_segments": len([s for s in path.split("/") if s]),
        "num_dots": body.count("."),
        "num_hyphens": body.count("-"),
        "num_underscores": body.count("_"),
        "num_slashes": body.count("/"),
        "num_at": body.count("@"),
        "num_question": body.count("?"),
        "num_equals": body.count("="),
        "num_ampersand": body.count("&"),
        "num_percent": body.count("%"),
        "num_tilde": body.count("~"),
        "num_digits": digits,
        "digit_ratio": digits / n,
        "letter_ratio": letters / n,
        "special_char_ratio": specials / n,
        "entropy_url": shannon_entropy(body),
        "entropy_hostname": shannon_entropy(host),
        "num_subdomains": len([s for s in p["subdomain"].split(".") if s]),
        "domain_length": len(domain),
        "domain_has_digits": int(any(c.isdigit() for c in domain)),
        "domain_hyphens": domain.count("-"),
        "tld_length": len(p["suffix"]),
        "is_suspicious_tld": int(p["suffix"].split(".")[-1] in SUSPICIOUS_TLDS),
        "has_ip": int(_is_ip(p["host"])),
        "has_port": int(p["port"] is not None and p["port"] not in (80, 443)),
        "is_https": int(p["scheme"] == "https"),
        "has_punycode": int("xn--" in host),
        "is_shortener": int(p["registered_domain"] in SHORTENERS or host in SHORTENERS),
        "double_slash_in_path": int("//" in path),
        "num_suspicious_keywords": sum(k in lower for k in SUSPICIOUS_KEYWORDS),
        "brand_in_subdomain_or_path": int(brand["brand_abused"] is not None),
        "brand_typosquat": int(brand["typosquat"]),
        "min_brand_distance": min(brand["brand_distance"], 10),
        "longest_token": max((len(t) for t in tokens), default=0),
        "avg_token_length": (sum(len(t) for t in tokens) / len(tokens)) if tokens else 0.0,
        "max_consecutive_char": _max_consecutive(body),
        "has_suspicious_extension": int(path.lower().endswith(SUSPICIOUS_EXTENSIONS)),
        "has_encoded_chars": int(bool(re.search(r"%[0-9a-fA-F]{2}", body)) or unquote(body) != body),
        "vowel_ratio_domain": vowels / max(len(domain), 1),
        "has_email_in_url": int(bool(re.search(r"[\w.+-]+@[\w-]+\.[\w.]+", body))),
    }
    return {k: float(f[k]) for k in FEATURE_NAMES}


def extract_many(urls) -> "list[list[float]]":
    return [[feat[k] for k in FEATURE_NAMES] for feat in map(extract_features, urls)]
