from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

Label = Literal["safe", "suspicious", "phishing"]


class ScanRequest(BaseModel):
    url: str = Field(..., min_length=1, max_length=4096, examples=["https://paypa1-secure-login.xyz/verify"])
    deep_scan: bool = Field(True, description="Run network checks (WHOIS, DNS, SSL, Safe Browsing)")
    source: str = Field("web", max_length=20)


class Reason(BaseModel):
    source: Literal["ml", "rule", "intel"]
    code: str
    description: str
    impact: float  # positive = more risky, negative = safer
    severity: Literal["info", "low", "medium", "high", "critical"] = "info"


class ScanResult(BaseModel):
    id: int | None = None
    url: str
    normalized_url: str
    domain: str
    label: Label
    risk_score: int
    ml_probability: float
    reasons: list[Reason]
    details: dict[str, Any]
    scanned_at: datetime
    elapsed_ms: int


class BatchResult(BaseModel):
    total: int
    summary: dict[str, int]
    results: list[ScanResult]


class HistoryItem(BaseModel):
    id: int
    url: str
    domain: str
    label: Label
    risk_score: int
    ml_probability: float
    source: str
    created_at: datetime


class HistoryPage(BaseModel):
    total: int
    page: int
    page_size: int
    items: list[HistoryItem]
