import os
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

from app import ROOT_DIR


def _default_db_url() -> str:
    if os.environ.get("VERCEL"):
        return "sqlite:////tmp/phishguard.db"
    return f"sqlite:///{(ROOT_DIR / 'backend' / 'phishguard.db').as_posix()}"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=str(ROOT_DIR / ".env"), env_file_encoding="utf-8", extra="ignore")

    app_name: str = "PhishGuard"
    database_url: str = _default_db_url()
    lite_model_path: Path = ROOT_DIR / "ml" / "models" / "model_lite.json.gz"
    lgbm_model_path: Path = ROOT_DIR / "ml" / "models" / "model.txt"
    model_path: Path = ROOT_DIR / "ml" / "models" / "model.joblib"
    metrics_path: Path = ROOT_DIR / "ml" / "models" / "metrics.json"
    figures_dir: Path = ROOT_DIR / "ml" / "reports" / "figures"
    frontend_dist: Path = ROOT_DIR / "frontend" / "dist"
    data_dir: Path = ROOT_DIR / "backend" / "app" / "data"

    # Network-based checks (WHOIS, DNS, SSL). Disable for fully offline use.
    enable_network_checks: bool = True
    network_timeout: float = 5.0
    # Optional Google Safe Browsing v4 API key (free). Leave empty to skip.
    safe_browsing_api_key: str = ""

    cors_origins: list[str] = ["*"]
    max_batch_size: int = 500

    # Risk score thresholds
    suspicious_threshold: int = 40
    phishing_threshold: int = 70


@lru_cache
def get_settings() -> Settings:
    return Settings()
