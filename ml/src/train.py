"""
Train, compare and evaluate phishing URL classifiers.

Steps
  1. Extract URL features (parallel) and cache them.
  2. Stratified split 70 / 15 / 15 (train / validation / test).
  3. Train 4 algorithms: Logistic Regression, Random Forest, XGBoost, LightGBM.
  4. Pick the best model on the validation set (F1), run 5-fold CV on it,
     tune the decision threshold, and evaluate ONCE on the untouched test set.
  5. Save model bundle, metrics.json and figures for the report / web UI.

Run:  python ml/src/train.py
"""
from __future__ import annotations

import json
import time
from datetime import datetime, timezone
from multiprocessing import Pool
from pathlib import Path

import joblib
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402
import seaborn as sns  # noqa: E402
from lightgbm import LGBMClassifier  # noqa: E402
from sklearn.ensemble import RandomForestClassifier  # noqa: E402
from sklearn.linear_model import LogisticRegression  # noqa: E402
from sklearn.metrics import (  # noqa: E402
    accuracy_score, average_precision_score, confusion_matrix, f1_score,
    precision_recall_curve, precision_score, recall_score, roc_auc_score, roc_curve,
)
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split  # noqa: E402
from sklearn.pipeline import make_pipeline  # noqa: E402
from sklearn.preprocessing import StandardScaler  # noqa: E402
from xgboost import XGBClassifier  # noqa: E402

from features import FEATURE_NAMES, extract_many  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "processed" / "dataset.csv"
FEAT_CACHE = ROOT / "data" / "processed" / "features.pkl"
MODELS = ROOT / "models"
FIG = ROOT / "reports" / "figures"
SEED = 42

# 'is_https' is excluded from the ML model: in the source datasets the URL
# scheme is a collection artefact (all PhiUSIIL legit URLs are https, most
# Kaggle benign URLs have no scheme). It is still used by the rule engine.
MODEL_FEATURES = [f for f in FEATURE_NAMES if f != "is_https"]

sns.set_theme(style="whitegrid")


def _chunk_features(urls):
    return extract_many(urls)


def build_features(df: pd.DataFrame) -> pd.DataFrame:
    if FEAT_CACHE.exists():
        cached = pd.read_pickle(FEAT_CACHE)
        if len(cached) == len(df) and list(cached.columns[: len(FEATURE_NAMES)]) == FEATURE_NAMES:
            print("[features] using cache")
            return cached
    t = time.time()
    urls = df["url"].tolist()
    chunks = [urls[i: i + 5000] for i in range(0, len(urls), 5000)]
    with Pool() as pool:
        rows = [r for part in pool.map(_chunk_features, chunks) for r in part]
    X = pd.DataFrame(rows, columns=FEATURE_NAMES)
    X["label"] = df["label"].values
    X["source"] = df["source"].values
    X.to_pickle(FEAT_CACHE)
    print(f"[features] extracted {len(X):,} rows in {time.time() - t:.0f}s")
    return X


def get_models(pos_weight: float) -> dict:
    return {
        "Logistic Regression": make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000, class_weight="balanced")),
        "Random Forest": RandomForestClassifier(n_estimators=200, max_depth=None, min_samples_leaf=2,
                                                n_jobs=-1, class_weight="balanced", random_state=SEED),
        "XGBoost": XGBClassifier(n_estimators=600, max_depth=8, learning_rate=0.08, subsample=0.9,
                                 colsample_bytree=0.8, min_child_weight=2, scale_pos_weight=pos_weight,
                                 tree_method="hist", eval_metric="logloss", n_jobs=-1, random_state=SEED),
        "LightGBM": LGBMClassifier(n_estimators=700, num_leaves=127, learning_rate=0.06, subsample=0.9,
                                   subsample_freq=1, colsample_bytree=0.8, scale_pos_weight=pos_weight,
                                   n_jobs=-1, random_state=SEED, verbose=-1),
    }


def metrics_at(y, proba, thr=0.5) -> dict:
    pred = (proba >= thr).astype(int)
    return {
        "accuracy": accuracy_score(y, pred),
        "precision": precision_score(y, pred),
        "recall": recall_score(y, pred),
        "f1": f1_score(y, pred),
        "roc_auc": roc_auc_score(y, proba),
        "pr_auc": average_precision_score(y, proba),
        "fpr": float(((pred == 1) & (y == 0)).sum() / max((y == 0).sum(), 1)),
    }


def r4(d: dict) -> dict:
    return {k: round(float(v), 4) for k, v in d.items()}


def main() -> None:
    MODELS.mkdir(exist_ok=True)
    FIG.mkdir(parents=True, exist_ok=True)
    df = pd.read_csv(DATA)
    data = build_features(df)
    X = data[MODEL_FEATURES].to_numpy(dtype=np.float32)
    y = data["label"].to_numpy()
    src = data["source"].to_numpy()

    idx = np.arange(len(y))
    strat = np.char.add(y.astype(str), src.astype(str))  # stratify by label AND source
    i_train, i_tmp = train_test_split(idx, test_size=0.30, stratify=strat, random_state=SEED)
    i_val, i_test = train_test_split(i_tmp, test_size=0.50, stratify=strat[i_tmp], random_state=SEED)
    Xtr, ytr, Xva, yva, Xte, yte = X[i_train], y[i_train], X[i_val], y[i_val], X[i_test], y[i_test]
    pos_weight = float((ytr == 0).sum() / (ytr == 1).sum())
    print(f"[split] train={len(ytr):,} val={len(yva):,} test={len(yte):,}  pos_weight={pos_weight:.2f}")

    # ---------------------------------------------------- train & compare
    results, fitted, val_probas = [], {}, {}
    for name, model in get_models(pos_weight).items():
        t = time.time()
        model.fit(Xtr, ytr)
        train_time = time.time() - t
        t = time.time()
        p = model.predict_proba(Xva)[:, 1]
        infer_ms = (time.time() - t) / len(yva) * 1000
        m = metrics_at(yva, p)
        results.append({"model": name, **r4(m), "train_time_s": round(train_time, 1), "inference_ms_per_url": round(infer_ms, 4)})
        fitted[name], val_probas[name] = model, p
        print(f"[val] {name:20s} acc={m['accuracy']:.4f} prec={m['precision']:.4f} rec={m['recall']:.4f} "
              f"f1={m['f1']:.4f} auc={m['roc_auc']:.4f} ({train_time:.0f}s)")

    best_name = max(results, key=lambda r: r["f1"])["model"]
    best = fitted[best_name]
    print(f"[select] best model on validation: {best_name}")

    # ---------------------------------------------------- threshold tuning (on validation)
    prec, rec, thr = precision_recall_curve(yva, val_probas[best_name])
    f1s = 2 * prec * rec / np.clip(prec + rec, 1e-9, None)
    best_thr = float(thr[np.argmax(f1s[:-1])])
    print(f"[threshold] F1-optimal threshold on validation = {best_thr:.3f}")

    # ---------------------------------------------------- 5-fold CV of the best algorithm
    sub = np.random.default_rng(SEED).choice(i_train, size=min(150_000, len(i_train)), replace=False)
    cv = cross_validate(get_models(pos_weight)[best_name], X[sub], y[sub],
                        cv=StratifiedKFold(5, shuffle=True, random_state=SEED),
                        scoring=["accuracy", "precision", "recall", "f1", "roc_auc"], n_jobs=1)
    cv_summary = {k.replace("test_", ""): {"mean": round(float(v.mean()), 4), "std": round(float(v.std()), 4)}
                  for k, v in cv.items() if k.startswith("test_")}
    print("[cv] " + ", ".join(f"{k}={v['mean']:.4f}±{v['std']:.4f}" for k, v in cv_summary.items()))

    # ---------------------------------------------------- final evaluation on test
    p_test = best.predict_proba(Xte)[:, 1]
    test_default = r4(metrics_at(yte, p_test, 0.5))
    test_tuned = r4(metrics_at(yte, p_test, best_thr))
    cm = confusion_matrix(yte, (p_test >= 0.5).astype(int)).tolist()
    per_source = {}
    for s in np.unique(src):
        mask = src[i_test] == s
        per_source[s] = {"n": int(mask.sum()), **r4(metrics_at(yte[mask], p_test[mask]))}
    print(f"[test] {best_name}: {test_default}")

    all_test = {}
    for name, model in fitted.items():
        all_test[name] = r4(metrics_at(yte, model.predict_proba(Xte)[:, 1]))

    # ---------------------------------------------------- feature importance (SHAP)
    shap_sample = Xte[np.random.default_rng(SEED).choice(len(Xte), size=min(5000, len(Xte)), replace=False)]
    importance = None
    try:
        if hasattr(best, "get_booster"):
            import xgboost as xgb
            contrib = best.get_booster().predict(xgb.DMatrix(shap_sample, feature_names=MODEL_FEATURES), pred_contribs=True)[:, :-1]
        elif best_name == "LightGBM":
            contrib = best.predict(shap_sample, pred_contrib=True)[:, :-1]
        else:
            import shap
            contrib = np.asarray(shap.TreeExplainer(best).shap_values(shap_sample))
            contrib = contrib[..., 1] if contrib.ndim == 3 else contrib
        importance = np.abs(contrib).mean(axis=0)
    except Exception as e:  # noqa: BLE001
        print("[shap] failed:", e)
        if hasattr(best, "feature_importances_"):
            importance = best.feature_importances_
    imp = sorted(zip(MODEL_FEATURES, importance), key=lambda t: -t[1]) if importance is not None else []

    # ---------------------------------------------------- figures
    plt.figure(figsize=(5, 4))
    sns.heatmap(np.array(cm), annot=True, fmt=",", cmap="Blues", cbar=False,
                xticklabels=["Legitimate", "Phishing"], yticklabels=["Legitimate", "Phishing"])
    plt.xlabel("Prediksi"); plt.ylabel("Aktual"); plt.title(f"Confusion Matrix – {best_name} (test set)")
    plt.tight_layout(); plt.savefig(FIG / "confusion_matrix.png", dpi=150); plt.close()

    plt.figure(figsize=(6, 5))
    roc_points = {}
    for name, model in fitted.items():
        pt = model.predict_proba(Xte)[:, 1]
        fpr, tpr, _ = roc_curve(yte, pt)
        plt.plot(fpr, tpr, label=f"{name} (AUC={roc_auc_score(yte, pt):.4f})")
        sel = np.linspace(0, len(fpr) - 1, 60).astype(int)
        roc_points[name] = [{"fpr": round(float(fpr[i]), 4), "tpr": round(float(tpr[i]), 4)} for i in sel]
    plt.plot([0, 1], [0, 1], "k--", lw=0.8)
    plt.xlabel("False Positive Rate"); plt.ylabel("True Positive Rate"); plt.title("ROC Curve (test set)")
    plt.legend(loc="lower right"); plt.tight_layout(); plt.savefig(FIG / "roc_curve.png", dpi=150); plt.close()

    comp = pd.DataFrame(results).set_index("model")[["accuracy", "precision", "recall", "f1", "roc_auc"]]
    ax = comp.plot(kind="bar", figsize=(9, 4.5), ylim=(max(0.0, comp.values.min() - 0.05), 1.0), rot=0)
    ax.set_title("Perbandingan Algoritma (validation set)"); ax.legend(loc="lower right", ncol=5, fontsize=8)
    plt.tight_layout(); plt.savefig(FIG / "model_comparison.png", dpi=150); plt.close()

    if imp:
        top = imp[:20][::-1]
        plt.figure(figsize=(7, 6))
        plt.barh([t[0] for t in top], [t[1] for t in top], color="#4f46e5")
        plt.title(f"Top 20 Feature Importance (mean |SHAP|) – {best_name}")
        plt.tight_layout(); plt.savefig(FIG / "feature_importance.png", dpi=150); plt.close()

    # ---------------------------------------------------- save
    trained_at = datetime.now(timezone.utc).isoformat()
    joblib.dump({"model": best, "model_name": best_name, "feature_names": MODEL_FEATURES,
                 "threshold": best_thr, "trained_at": trained_at}, MODELS / "model.joblib")

    metrics = {
        "best_model": best_name,
        "trained_at": trained_at,
        "dataset": {
            "total": int(len(y)), "phishing": int(y.sum()), "legitimate": int((y == 0).sum()),
            "train": int(len(ytr)), "validation": int(len(yva)), "test": int(len(yte)),
            "sources": {s: int((src == s).sum()) for s in np.unique(src)},
        },
        "features": MODEL_FEATURES,
        "comparison_validation": results,
        "comparison_test": all_test,
        "test_metrics": test_default,
        "test_metrics_tuned_threshold": {"threshold": round(best_thr, 4), **test_tuned},
        "per_source_test": per_source,
        "cross_validation": cv_summary,
        "confusion_matrix": {"labels": ["legitimate", "phishing"], "matrix": cm},
        "roc_curve": roc_points,
        "feature_importance": [{"feature": f, "importance": round(float(v), 5)} for f, v in imp[:25]],
        "figures": ["confusion_matrix.png", "roc_curve.png", "model_comparison.png", "feature_importance.png"],
    }
    (MODELS / "metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print("[done] saved model.joblib + metrics.json")


if __name__ == "__main__":
    main()
