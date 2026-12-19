"""ML layer (layer 1): loads the trained model and explains each prediction."""
from __future__ import annotations

import json
import threading
from functools import lru_cache

import joblib
import numpy as np

from features import FEATURE_NAMES, extract_features

from app.core.config import get_settings

# Indonesian, human-readable explanation for each feature.
FEATURE_LABELS: dict[str, str] = {
    "url_length": "Panjang URL",
    "hostname_length": "Panjang hostname",
    "path_length": "Panjang path",
    "query_length": "Panjang query string",
    "num_path_segments": "Jumlah segmen path",
    "num_dots": "Jumlah titik (.)",
    "num_hyphens": "Jumlah tanda hubung (-)",
    "num_underscores": "Jumlah underscore (_)",
    "num_slashes": "Jumlah garis miring (/)",
    "num_at": "Jumlah simbol @",
    "num_question": "Jumlah tanda tanya (?)",
    "num_equals": "Jumlah tanda sama dengan (=)",
    "num_ampersand": "Jumlah simbol &",
    "num_percent": "Jumlah simbol %",
    "num_tilde": "Jumlah simbol ~",
    "num_digits": "Jumlah digit angka",
    "digit_ratio": "Rasio angka dalam URL",
    "letter_ratio": "Rasio huruf dalam URL",
    "special_char_ratio": "Rasio karakter spesial",
    "entropy_url": "Keacakan karakter URL (entropi)",
    "entropy_hostname": "Keacakan karakter hostname (entropi)",
    "num_subdomains": "Jumlah subdomain",
    "domain_length": "Panjang nama domain",
    "domain_has_digits": "Nama domain mengandung angka",
    "domain_hyphens": "Tanda hubung di nama domain",
    "tld_length": "Panjang TLD",
    "is_suspicious_tld": "TLD mencurigakan",
    "has_ip": "Host berupa alamat IP",
    "has_port": "Port tidak standar",
    "is_https": "Menggunakan HTTPS",
    "has_punycode": "Menggunakan punycode",
    "is_shortener": "URL shortener",
    "double_slash_in_path": "Pola // di path",
    "num_suspicious_keywords": "Kata kunci sensitif",
    "brand_in_subdomain_or_path": "Nama brand di luar domain resmi",
    "brand_typosquat": "Typosquatting brand",
    "min_brand_distance": "Kemiripan dengan nama brand",
    "longest_token": "Kata terpanjang dalam URL",
    "avg_token_length": "Rata-rata panjang kata",
    "max_consecutive_char": "Karakter berulang berturut-turut",
    "has_suspicious_extension": "Ekstensi file berbahaya",
    "has_encoded_chars": "Karakter ter-encode (%xx)",
    "vowel_ratio_domain": "Rasio huruf vokal di domain",
    "has_email_in_url": "Alamat email di URL",
}

_BINARY = {k for k in FEATURE_NAMES if k.startswith(("is_", "has_", "domain_has", "brand_")) or k in ("double_slash_in_path",)}


def _fmt(name: str, value: float) -> str:
    if name in _BINARY:
        return "ya" if value else "tidak"
    if name.endswith("ratio") or name.startswith("entropy"):
        return f"{value:.2f}"
    return str(int(value)) if float(value).is_integer() else f"{value:.2f}"


class Predictor:
    def __init__(self):
        s = get_settings()
        bundle = joblib.load(s.model_path)
        self.model = bundle["model"]
        self.model_name: str = bundle.get("model_name", type(self.model).__name__)
        self.feature_names: list[str] = bundle.get("feature_names", FEATURE_NAMES)
        self.base_rate: float = bundle.get("base_rate", 0.5)
        self._shap = None
        self._lock = threading.Lock()
        self.metrics = json.loads(s.metrics_path.read_text(encoding="utf-8")) if s.metrics_path.exists() else {}

    # -- contributions (SHAP values in log-odds space) ------------------
    def _contributions(self, X: np.ndarray) -> np.ndarray | None:
        m = self.model
        try:
            if hasattr(m, "get_booster"):  # XGBoost: native TreeSHAP
                import xgboost as xgb

                return m.get_booster().predict(xgb.DMatrix(X, feature_names=self.feature_names), pred_contribs=True)[:, :-1]
            if type(m).__name__.startswith("LGBM"):  # LightGBM: native TreeSHAP
                return m.predict(X, pred_contrib=True)[:, :-1]
            if hasattr(m, "coef_"):  # linear model (possibly in a pipeline)
                return (X - getattr(self, "_mean", 0)) * m.coef_[0]
            with self._lock:
                if self._shap is None:
                    import shap

                    self._shap = shap.TreeExplainer(m)
            vals = self._shap.shap_values(X)
            vals = np.asarray(vals)
            if vals.ndim == 3:  # (n, features, classes)
                vals = vals[..., 1]
            return vals
        except Exception:  # noqa: BLE001 - explanation is a nice-to-have
            return None

    def predict(self, url: str, top_k: int = 6) -> dict:
        feats = extract_features(url)
        X = np.array([[feats[k] for k in self.feature_names]], dtype=float)
        proba = float(self.model.predict_proba(X)[0, 1])
        contrib = self._contributions(X)
        explanation = []
        if contrib is not None:
            row = contrib[0]
            order = np.argsort(-np.abs(row))[:top_k]
            total = np.abs(row).sum() or 1.0
            for i in order:
                name = self.feature_names[i]
                if abs(row[i]) < 1e-6:
                    continue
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
    return get_settings().model_path.exists()
