"""Combines the three detection layers into one risk score and label.

    risk = clip( 100 * P_ml  +  sum(rule points)  +  sum(intel points), 0, 100 )

Overrides:
  * Listed in Google Safe Browsing      -> risk >= 95
  * Popular trusted domain (Tranco top 10k, not a public hosting platform)
    -> risk capped at 25 (allow-list, reduces false positives)
"""
from __future__ import annotations

import time
from datetime import datetime, timezone

from features import parse_url

from app.core.config import get_settings
from app.services.intel import run_intel
from app.services.predictor import get_predictor
from app.services.rules import evaluate_rules


def label_for(score: int) -> str:
    s = get_settings()
    if score >= s.phishing_threshold:
        return "phishing"
    if score >= s.suspicious_threshold:
        return "suspicious"
    return "safe"


def analyze_url(url: str, deep_scan: bool = True) -> dict:
    t0 = time.perf_counter()
    s = get_settings()
    p = parse_url(url)
    if not p["host"] or "." not in p["host"] and p["host"] != "localhost":
        raise ValueError("URL tidak valid: host/domain tidak ditemukan")

    ml = get_predictor().predict(url)
    proba = ml["probability"]
    feats = ml["features"]

    reasons: list[dict] = [{
        "source": "ml",
        "code": "ml_model",
        "description": f"Model machine learning memprediksi probabilitas phishing {proba * 100:.1f}%",
        "impact": round(proba * 100, 1),
        "severity": "critical" if proba >= 0.9 else "high" if proba >= 0.7 else "medium" if proba >= 0.4 else "info",
    }]
    rule_reasons, ctx = evaluate_rules(p, feats)
    reasons += rule_reasons

    intel_details: dict = {"enabled": False}
    if deep_scan and s.enable_network_checks:
        intel_reasons, intel_details = run_intel(p, bool(feats["has_ip"]))
        reasons += intel_reasons

    raw = sum(r["impact"] for r in reasons)
    score = max(0.0, min(100.0, raw))

    listed = any(r["code"] == "safe_browsing" for r in reasons)
    rank = ctx["tranco_rank"]
    if listed:
        score = max(score, 95)
    elif rank and rank <= 10_000:
        score = min(score, 25)

    score_i = int(round(score))
    reasons.sort(key=lambda r: (r["source"] != "ml", -abs(r["impact"])))

    details = {
        "scheme": p["scheme"],
        "host": p["host"],
        "subdomain": p["subdomain"],
        "domain": p["domain"],
        "registered_domain": p["registered_domain"],
        "tld": p["suffix"],
        "port": p["port"],
        "path": p["path"],
        "query": p["query"],
        "tranco_rank": rank,
        "official_brand": ctx["official_brand"],
        "closest_brand": ctx["brand"]["closest_brand"] if ctx["brand"]["brand_distance"] <= 2 else None,
        "ugc_platform": ctx["ugc_platform"],
        "ml": {
            "model": get_predictor().model_name,
            "probability": round(proba, 4),
            "explanation": ml["explanation"],
        },
        "intel": intel_details,
        "score_breakdown": {
            "ml": round(proba * 100, 1),
            "rules": round(sum(r["impact"] for r in reasons if r["source"] == "rule"), 1),
            "intel": round(sum(r["impact"] for r in reasons if r["source"] == "intel"), 1),
            "raw_total": round(raw, 1),
            "override": "safe_browsing" if listed else ("trusted_allowlist" if rank and rank <= 10_000 and raw > 25 else None),
        },
        "features": feats,
    }
    return {
        "url": url,
        "normalized_url": p["normalized"],
        "domain": p["host"],
        "label": label_for(score_i),
        "risk_score": score_i,
        "ml_probability": round(proba, 4),
        "reasons": reasons,
        "details": details,
        "scanned_at": datetime.now(timezone.utc),
        "elapsed_ms": int((time.perf_counter() - t0) * 1000),
    }
