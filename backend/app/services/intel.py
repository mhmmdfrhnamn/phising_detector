"""Threat-intelligence layer (layer 3): WHOIS age, DNS, SSL, Google Safe Browsing.

Every check is optional, time-limited and fails gracefully, so the system
keeps working offline or when a service is slow.
"""
from __future__ import annotations

import socket
import ssl
from concurrent.futures import ThreadPoolExecutor, wait
from datetime import datetime, timezone
from functools import lru_cache

import httpx

from app.core.config import get_settings

_POOL = ThreadPoolExecutor(max_workers=16)


def _to_dt(value):
    if isinstance(value, list):
        value = min((v for v in value if v), default=None)
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    return None


@lru_cache(maxsize=2048)
def whois_lookup(domain: str) -> dict:
    import whois  # python-whois

    w = whois.whois(domain)
    created = _to_dt(w.creation_date)
    expires = _to_dt(w.expiration_date)
    age_days = (datetime.now(timezone.utc) - created).days if created else None
    return {
        "registrar": (w.registrar if isinstance(w.registrar, str) else None),
        "created": created.date().isoformat() if created else None,
        "expires": expires.date().isoformat() if expires else None,
        "age_days": age_days,
        "country": w.get("country") if hasattr(w, "get") else None,
    }


@lru_cache(maxsize=2048)
def dns_lookup(host: str) -> dict:
    try:
        infos = socket.getaddrinfo(host, None)
        ips = sorted({i[4][0] for i in infos})
        return {"resolves": True, "ips": ips[:5]}
    except socket.gaierror:
        return {"resolves": False, "ips": []}


def ssl_lookup(host: str, port: int = 443, timeout: float = 4.0) -> dict:
    ctx = ssl.create_default_context()
    try:
        with socket.create_connection((host, port), timeout=timeout) as sock:
            with ctx.wrap_socket(sock, server_hostname=host) as s:
                cert = s.getpeercert()
        issuer = dict(x[0] for x in cert.get("issuer", []))
        not_after = datetime.strptime(cert["notAfter"], "%b %d %H:%M:%S %Y %Z").replace(tzinfo=timezone.utc)
        not_before = datetime.strptime(cert["notBefore"], "%b %d %H:%M:%S %Y %Z").replace(tzinfo=timezone.utc)
        return {
            "valid": True,
            "issuer": issuer.get("organizationName") or issuer.get("commonName"),
            "valid_from": not_before.date().isoformat(),
            "valid_until": not_after.date().isoformat(),
            "cert_age_days": (datetime.now(timezone.utc) - not_before).days,
        }
    except ssl.SSLCertVerificationError as e:
        return {"valid": False, "error": e.verify_message or "verifikasi sertifikat gagal"}
    except (OSError, ssl.SSLError) as e:
        return {"valid": None, "error": type(e).__name__}


def safe_browsing_lookup(url: str, api_key: str, timeout: float) -> dict:
    body = {
        "client": {"clientId": "phishguard", "clientVersion": "1.0"},
        "threatInfo": {
            "threatTypes": ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
            "platformTypes": ["ANY_PLATFORM"],
            "threatEntryTypes": ["URL"],
            "threatEntries": [{"url": url}],
        },
    }
    r = httpx.post(f"https://safebrowsing.googleapis.com/v4/threatMatches:find?key={api_key}", json=body, timeout=timeout)
    r.raise_for_status()
    matches = r.json().get("matches", [])
    return {"listed": bool(matches), "threats": sorted({m["threatType"] for m in matches})}


def run_intel(p: dict, is_ip: bool) -> tuple[list[dict], dict]:
    """Run all network checks concurrently. Returns (reasons, details)."""
    s = get_settings()
    reasons: list[dict] = []
    details: dict = {"enabled": True}

    def add(code, desc, impact, severity):
        reasons.append({"source": "intel", "code": code, "description": desc, "impact": impact, "severity": severity})

    host = p["host"]
    jobs = {"dns": _POOL.submit(dns_lookup, host)}
    if not is_ip and p["registered_domain"]:
        jobs["whois"] = _POOL.submit(whois_lookup, p["registered_domain"])
    if p["scheme"] == "https":
        jobs["ssl"] = _POOL.submit(ssl_lookup, host, p["port"] or 443, s.network_timeout - 1)
    if s.safe_browsing_api_key:
        jobs["safe_browsing"] = _POOL.submit(safe_browsing_lookup, p["normalized"], s.safe_browsing_api_key, s.network_timeout)

    wait(jobs.values(), timeout=s.network_timeout)
    for name, fut in jobs.items():
        if not fut.done():
            details[name] = {"error": "timeout"}
            continue
        try:
            details[name] = fut.result()
        except Exception as e:  # noqa: BLE001 - every intel source is best-effort
            details[name] = {"error": type(e).__name__}

    dns = details.get("dns", {})
    if dns.get("resolves") is False:
        add("dns_unresolved", "Domain tidak dapat di-resolve (tidak aktif / sudah di-takedown)", 15, "medium")

    age = details.get("whois", {}).get("age_days")
    if age is not None:
        if age < 30:
            add("domain_very_new", f"Domain baru dibuat {age} hari yang lalu", 25, "high")
        elif age < 180:
            add("domain_new", f"Domain relatif baru (umur {age} hari)", 10, "medium")
        elif age > 3 * 365:
            add("domain_old", f"Domain sudah berumur {age // 365} tahun", -10, "info")

    sslr = details.get("ssl")
    if sslr and sslr.get("valid") is False:
        add("ssl_invalid", f"Sertifikat SSL tidak valid ({sslr.get('error')})", 15, "high")
    elif sslr and sslr.get("valid") and sslr.get("cert_age_days", 99) < 7:
        add("ssl_new", "Sertifikat SSL baru diterbitkan beberapa hari lalu", 5, "low")

    sb = details.get("safe_browsing")
    if sb and sb.get("listed"):
        add("safe_browsing", "Terdaftar di Google Safe Browsing sebagai: " + ", ".join(sb["threats"]), 100, "critical")
    return reasons, details
