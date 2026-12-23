"""ML layer (layer 1): loads the trained LightGBM model and explains each prediction.

Supports three backends automatically:
  1. Pure-Python LightGBM evaluator (ml/models/model_lite.json.gz) — zero numpy/scipy/lightgbm
     needed, ~0.6 MB, ~3ms/URL, ideal for Vercel serverless (<30 MB bundle).
  2. Native LightGBM Booster (ml/models/model.txt) with exact TreeSHAP.
  3. Joblib bundle (ml/models/model.joblib) fallback.
"""
from __future__ import annotations

import gzip
import json
import math
import os
import threading
from functools import lru_cache
from typing import Any

from features import FEATURE_NAMES, extract_features

from app.core.config import get_settings

FEATURE_LABELS: dict[str, str] = {
    "url_length": "Panjang alamat link",
    "hostname_length": "Panjang nama situs",
    "path_length": "Panjang jalur halaman",
    "query_length": "Panjang parameter link",
    "num_path_segments": "Jumlah bagian halaman",
    "num_dots": "Jumlah tanda titik (.)",
    "num_hyphens": "Jumlah tanda hubung (-)",
    "num_underscores": "Jumlah garis bawah (_)",
    "num_slashes": "Jumlah garis miring (/)",
    "num_at": "Jumlah simbol @",
    "num_question": "Jumlah tanda tanya (?)",
    "num_equals": "Jumlah tanda sama dengan (=)",
    "num_ampersand": "Jumlah simbol &",
    "num_percent": "Jumlah simbol %",
    "num_tilde": "Jumlah simbol ~",
    "num_digits": "Jumlah angka di link",
    "digit_ratio": "Porsi angka dalam link",
    "letter_ratio": "Porsi huruf dalam link",
    "special_char_ratio": "Porsi simbol khusus",
    "entropy_url": "Keacakan karakter link",
    "entropy_hostname": "Keacakan nama situs",
    "num_subdomains": "Jumlah subdomain",
    "domain_length": "Panjang nama domain",
    "domain_has_digits": "Domain mengandung angka",
    "domain_hyphens": "Tanda hubung di domain",
    "tld_length": "Panjang akhiran situs",
    "is_suspicious_tld": "Akhiran situs mencurigakan",
    "has_ip": "Alamat berupa angka IP",
    "has_port": "Port tidak standar",
    "is_https": "Menggunakan HTTPS",
    "has_punycode": "Karakter samaran (punycode)",
    "is_shortener": "Link pemendek",
    "double_slash_in_path": "Pola pengalihan // di link",
    "num_suspicious_keywords": "Kata kunci sensitif",
    "brand_in_subdomain_or_path": "Nama merek di luar situs resmi",
    "brand_typosquat": "Mirip nama merek terkenal",
    "min_brand_distance": "Kemiripan dengan nama merek",
    "longest_token": "Kata terpanjang di link",
    "avg_token_length": "Rata-rata panjang kata",
    "max_consecutive_char": "Huruf berulang berturut-turut",
    "has_suspicious_extension": "Mengarah ke file berisiko",
    "has_encoded_chars": "Karakter tersandi (%xx)",
    "vowel_ratio_domain": "Porsi huruf vokal di domain",
    "has_email_in_url": "Alamat email di dalam link",
}

_BINARY = {k for k in FEATURE_NAMES if k.startswith(("is_", "has_", "domain_has", "brand_")) or k in ("double_slash_in_path",)}


def _fmt(name: str, value: float) -> str:
    if name in _BINARY:
        return "ya" if value else "tidak"
    if name.endswith("ratio") or name.startswith("entropy"):
        return f"{value:.2f}"
    return str(int(value)) if float(value).is_integer() else f"{value:.2f}"


def _eval_lite_trees(trees: list, x: list[float]) -> tuple[float, list[float]]:
    contrib = [0.0] * len(x)
    raw = 0.0
    for tree in trees:
        path: list[int] = []
        cur = tree
        while isinstance(cur, list):
            feat, thr, def_left, left, right = cur
            v = x[feat]
            go_left = (v <= thr) if not math.isnan(v) else bool(def_left)
            path.append(feat)
            cur = left if go_left else right
        leaf = float(cur)
        raw += leaf
        if path:
            share = leaf / len(path)
            for f in path:
                contrib[f] += share
    proba = 1.0 / (1.0 + math.exp(-max(-50.0, min(50.0, raw))))
    return proba, contrib


class Predictor:
    def __init__(self):
        s = get_settings()
        self.metrics = json.loads(s.metrics_path.read_text(encoding="utf-8")) if s.metrics_path.exists() else {}
        self.model_name: str = self.metrics.get("best_model", "LightGBM")
        self.feature_names: list[str] = self.metrics.get("features", [f for f in FEATURE_NAMES if f != "is_https"])
        self.model: Any = None
        self._trees: list | None = None
        self._mode = "lite"

        use_lite = bool(os.environ.get("VERCEL"))
        if not use_lite and s.lgbm_model_path.exists():
            try:
                import lightgbm as lgb

                self.model = lgb.Booster(model_file=str(s.lgbm_model_path))
                self._mode = "booster"
                return
            except ImportError:
                pass

        if s.lite_model_path.exists():
            with gzip.open(s.lite_model_path, "rt", encoding="utf-8") as fh:
                self._trees = json.load(fh)["trees"]
            self._mode = "lite"
            return

        import joblib

        bundle = joblib.load(s.model_path)
        self.model = bundle["model"]
        self.model_name = bundle.get("model_name", type(self.model).__name__)
        self.feature_names = bundle.get("feature_names", FEATURE_NAMES)
        self._mode = "joblib"

    def predict(self, url: str, top_k: int = 6) -> dict:
        feats = extract_features(url)
        vec = [feats[k] for k in self.feature_names]

        if self._mode == "lite" and self._trees is not None:
            proba, row = _eval_lite_trees(self._trees, vec)
        else:
            import numpy as np

            X = np.array([vec], dtype=float)
            if self._mode == "booster":
                proba = float(np.asarray(self.model.predict(X)).ravel()[0])
                row = np.asarray(self.model.predict(X, pred_contrib=True))[0, :-1].tolist()
            else:
                proba = float(np.asarray(self.model.predict_proba(X))[0, 1])
                row = [0.0] * len(self.feature_names)

        order = sorted(range(len(row)), key=lambda i: -abs(row[i]))[:top_k]
        total = sum(abs(v) for v in row) or 1.0
        explanation = []
        for i in order:
            if abs(row[i]) < 1e-6:
                continue
            name = self.feature_names[i]
            explanation.append({
                "feature": name,
                "label": FEATURE_LABELS.get(name, name),
                "value": _fmt(name, feats[name]),
                "shap": round(float(row[i]), 4),
                "weight": round(float(abs(row[i]) / total), 4),
                "direction": "phishing" if row[i] > 0 else "legitimate",
            })
        return {"probability": proba, "features": feats, "explanation": explanation}


_predictor: Predictor | None = None
_init_lock = threading.Lock()


def get_predictor() -> Predictor:
    global _predictor
    if _predictor is None:
        with _init_lock:
            if _predictor is None:
                _predictor = Predictor()
    return _predictor


@lru_cache
def model_available() -> bool:
    s = get_settings()
    return s.lite_model_path.exists() or s.lgbm_model_path.exists() or s.model_path.exists()
