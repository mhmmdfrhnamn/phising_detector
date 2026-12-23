"""Vercel Python Serverless entrypoint for PhishGuard FastAPI backend."""
import os
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
for p in (ROOT / "backend", ROOT / "ml" / "src"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))

_tmp_db = (Path(tempfile.gettempdir()) / "phishguard.db").as_posix()
os.environ.setdefault("DATABASE_URL", f"sqlite:///{_tmp_db}")

from app.core.database import init_db  # noqa: E402
from app.main import app  # noqa: E402

# Ensure SQLite tables exist in serverless environments where lifespan may be skipped.
init_db()
