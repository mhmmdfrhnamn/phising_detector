from __future__ import annotations

import csv
import io
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from fastapi.responses import StreamingResponse
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.models.db import Scan
from app.models.schemas import BatchResult, HistoryPage, ScanRequest, ScanResult
from app.services.predictor import get_predictor
from app.services.scorer import analyze_url

router = APIRouter(prefix="/api")
_BATCH_POOL = ThreadPoolExecutor(max_workers=8)


def _save(db: Session, result: dict, source: str) -> dict:
    stored_details = {k: v for k, v in result["details"].items() if k != "features"}
    row = Scan(
        url=result["url"], domain=result["domain"], label=result["label"], risk_score=result["risk_score"],
        ml_probability=result["ml_probability"], reasons=result["reasons"], details=stored_details, source=source,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    result["id"] = row.id
    return result


@router.get("/health")
def health():
    p = get_predictor()
    return {"status": "ok", "model": p.model_name, "network_checks": get_settings().enable_network_checks}


@router.post("/scan", response_model=ScanResult)
def scan(req: ScanRequest, db: Session = Depends(get_db)):
    try:
        result = analyze_url(req.url, deep_scan=req.deep_scan)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e)) from e
    return _save(db, result, req.source)


def _read_urls(raw: bytes, filename: str) -> list[str]:
    text = raw.decode("utf-8-sig", errors="ignore")
    urls: list[str] = []
    if filename.lower().endswith(".csv"):
        rows = list(csv.reader(io.StringIO(text)))
        if not rows:
            return []
        header = [h.strip().lower() for h in rows[0]]
        col = header.index("url") if "url" in header else 0
        start = 1 if "url" in header else 0
        urls = [r[col].strip() for r in rows[start:] if len(r) > col and r[col].strip()]
    else:
        urls = [line.strip() for line in text.splitlines() if line.strip()]
    return urls


@router.post("/scan/batch", response_model=BatchResult)
def scan_batch(
    file: UploadFile = File(..., description="CSV (kolom 'url') atau TXT (1 URL per baris)"),
    deep_scan: bool = Query(False),
    db: Session = Depends(get_db),
):
    s = get_settings()
    urls = _read_urls(file.file.read(), file.filename or "")
    if not urls:
        raise HTTPException(422, "File tidak berisi URL")
    if len(urls) > s.max_batch_size:
        raise HTTPException(422, f"Maksimal {s.max_batch_size} URL per batch")

    def work(u):
        try:
            return analyze_url(u, deep_scan=deep_scan)
        except ValueError:
            return None

    results = [r for r in _BATCH_POOL.map(work, urls) if r]
    for r in results:
        _save(db, r, "batch")
    summary = Counter(r["label"] for r in results)
    return {"total": len(results), "summary": {k: summary.get(k, 0) for k in ("safe", "suspicious", "phishing")}, "results": results}


@router.get("/history", response_model=HistoryPage)
def history(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=200),
    label: str | None = Query(None, pattern="^(safe|suspicious|phishing)$"),
    q: str | None = None,
    db: Session = Depends(get_db),
):
    stmt = select(Scan)
    if label:
        stmt = stmt.where(Scan.label == label)
    if q:
        stmt = stmt.where(or_(Scan.url.contains(q), Scan.domain.contains(q)))
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    rows = db.scalars(stmt.order_by(Scan.id.desc()).offset((page - 1) * page_size).limit(page_size)).all()
    return {"total": total, "page": page, "page_size": page_size, "items": rows}


@router.get("/history/export")
def history_export(db: Session = Depends(get_db)):
    rows = db.scalars(select(Scan).order_by(Scan.id.desc())).all()
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["id", "url", "domain", "label", "risk_score", "ml_probability", "source", "created_at"])
    for r in rows:
        w.writerow([r.id, r.url, r.domain, r.label, r.risk_score, r.ml_probability, r.source, r.created_at.isoformat()])
    buf.seek(0)
    return StreamingResponse(iter([buf.getvalue()]), media_type="text/csv",
                             headers={"Content-Disposition": "attachment; filename=phishguard_history.csv"})


@router.get("/history/{scan_id}")
def history_detail(scan_id: int, db: Session = Depends(get_db)):
    row = db.get(Scan, scan_id)
    if not row:
        raise HTTPException(404, "Scan tidak ditemukan")
    return {
        "id": row.id, "url": row.url, "normalized_url": row.url, "domain": row.domain, "label": row.label,
        "risk_score": row.risk_score, "ml_probability": row.ml_probability, "reasons": row.reasons,
        "details": row.details, "scanned_at": row.created_at, "elapsed_ms": 0, "source": row.source,
    }


@router.delete("/history")
def history_clear(db: Session = Depends(get_db)):
    n = db.query(Scan).delete()
    db.commit()
    return {"deleted": n}


@router.get("/stats")
def stats(db: Session = Depends(get_db)):
    total = db.scalar(select(func.count(Scan.id))) or 0
    by_label = dict(db.execute(select(Scan.label, func.count()).group_by(Scan.label)).all())
    avg_risk = db.scalar(select(func.avg(Scan.risk_score))) or 0

    since = datetime.now(timezone.utc) - timedelta(days=13)
    recent = db.execute(select(Scan.created_at, Scan.label).where(Scan.created_at >= since)).all()
    days = {(since + timedelta(days=i)).date().isoformat(): {"safe": 0, "suspicious": 0, "phishing": 0} for i in range(14)}
    for created, lbl in recent:
        d = (created if created.tzinfo else created.replace(tzinfo=timezone.utc)).date().isoformat()
        if d in days:
            days[d][lbl] += 1

    rows = db.execute(select(Scan.details, Scan.label, Scan.reasons).order_by(Scan.id.desc()).limit(2000)).all()
    tlds, reasons = Counter(), Counter()
    for det, lbl, rs in rows:
        if lbl != "safe":
            tlds[(det or {}).get("tld") or "-"] += 1
            for r in rs or []:
                if r.get("source") != "ml" and r.get("impact", 0) > 0:
                    reasons[r.get("code")] += 1

    latest = db.scalars(select(Scan).where(Scan.label != "safe").order_by(Scan.id.desc()).limit(5)).all()
    return {
        "total_scans": total,
        "by_label": {k: by_label.get(k, 0) for k in ("safe", "suspicious", "phishing")},
        "average_risk": round(float(avg_risk), 1),
        "timeline": [{"date": d, **v} for d, v in days.items()],
        "top_tlds": [{"tld": k, "count": v} for k, v in tlds.most_common(8)],
        "top_reasons": [{"code": k, "count": v} for k, v in reasons.most_common(8)],
        "latest_threats": [{"id": r.id, "url": r.url, "label": r.label, "risk_score": r.risk_score,
                            "created_at": r.created_at} for r in latest],
    }


@router.get("/model/info")
def model_info():
    p = get_predictor()
    return {"model_name": p.model_name, "feature_count": len(p.feature_names), **p.metrics}
