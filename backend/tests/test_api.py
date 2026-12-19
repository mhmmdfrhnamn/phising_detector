import io
import sys
from pathlib import Path

from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from app.main import app  # noqa: E402


def test_health():
    with TestClient(app) as client:
        r = client.get("/api/health")
        assert r.status_code == 200
        body = r.json()
        assert body["status"] == "ok"
        assert "model" in body


def test_scan_safe_and_phishing():
    with TestClient(app) as client:
        safe = client.post("/api/scan", json={"url": "https://www.google.com", "deep_scan": False})
        assert safe.status_code == 200
        assert safe.json()["label"] == "safe"
        assert safe.json()["risk_score"] <= 39

        phish = client.post(
            "/api/scan",
            json={"url": "http://paypa1-secure-login.xyz/account/verify?session=9981", "deep_scan": False},
        )
        assert phish.status_code == 200
        body = phish.json()
        assert body["label"] == "phishing"
        assert body["risk_score"] >= 70
        assert len(body["reasons"]) >= 2


def test_scan_invalid_url():
    with TestClient(app) as client:
        r = client.post("/api/scan", json={"url": "not-a-valid-host", "deep_scan": False})
        assert r.status_code == 422


def test_batch_history_stats_and_model_info():
    with TestClient(app) as client:
        csv_data = "url\nhttps://www.github.com\nhttp://192.168.1.50/paypal/login.php\n"
        r = client.post(
            "/api/scan/batch",
            files={"file": ("urls.csv", io.BytesIO(csv_data.encode()), "text/csv")},
        )
        assert r.status_code == 200
        assert r.json()["total"] == 2

        h = client.get("/api/history?page=1&page_size=5")
        assert h.status_code == 200
        assert h.json()["total"] >= 2

        st = client.get("/api/stats")
        assert st.status_code == 200
        assert st.json()["total_scans"] >= 2

        mi = client.get("/api/model/info")
        assert mi.status_code == 200
        assert mi.json()["feature_count"] >= 35
