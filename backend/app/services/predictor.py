"""ML layer (layer 1): loads the trained model and explains each prediction.

Prefers native LightGBM booster (ml/models/model.txt) so production / serverless
deployments (e.g. Vercel) do not need scikit-learn, scipy, or joblib.
Falls back to ml/models/model.joblib if model.txt is not present.
"""
from __future__ import annotations

import json
import threading
from functools import lru_cache
from typing import Any

import numpy as np

from features import FEATURE_NAMES, extract_features

from app.core.config import get_settings

# Indonesian, human-readable explanation for each feature.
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


class Predictor:
    def __init__(self):
        s = get_settings()
        self.metrics = json.loads(s.metrics_path.read_text(encoding="utf-8")) if s.metrics_path.exists() else {}
        self._shap = None
        self._lock = threading.Lock()
        self._is_booster = False

        self.model: Any = None
        if s.lgbm_model_path.exists():
            import lightgbm as lgb

            self.model = lgb.Booster(model_file=str(s.lgbm_model_path))
            self._is_booster = True
            self.model_name: str = self.metrics.get("best_model", "LightGBM")
            self.feature_names: list[str] = self.metrics.get("features", [f for f in FEATURE_NAMES if f != "is_https"])
        else:
            import joblib

            bundle = joblib.load(s.model_path)
            self.model = bundle["model"]
            self.model_name = bundle.get("model_name", type(self.model).__name__)
            self.feature_names = bundle.get("feature_names", FEATURE_NAMES)

    def _contributions(self, X: np.ndarray) -> np.ndarray | None:
        m = self.model
        try:
            if self._is_booster:
                return np.asarray(m.predict(X, pred_contrib=True))[:, :-1]
            if hasattr(m, "get_booster"):
                import xgboost as xgb

                return m.get_booster().predict(xgb.DMatrix(X, feature_names=self.feature_names), pred_contribs=True)[:, :-1]
            if type(m).__name__.startswith("LGBM"):
                return np.asarray(m.predict(X, pred_contrib=True))[:, :-1]
            if hasattr(m, "coef_"):
                return (X - getattr(self, "_mean", 0)) * m.coef_[0]
            with self._lock:
                if self._shap is None:
                    import shap

                    self._shap = shap.TreeExplainer(m)
            vals = np.asarray(self._shap.shap_values(X))
            return vals[..., 1] if vals.ndim == 3 else vals
        except Exception:  # noqa: BLE001
            return None

    def predict(self, url: str, top_k: int = 6) -> dict:
        feats = extract_features(url)
        X = np.array([[feats[k] for k in self.feature_names]], dtype=float)
        if self._is_booster:
            proba = float(np.asarray(self.model.predict(X)).ravel()[0])
        else:
            proba = float(np.asarray(self.model.predict_proba(X))[0, 1])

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
    s = get_settings()
    return s.lgbm_model_path.exists() or s.model_path.exists()
