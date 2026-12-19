from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.api.routes import router
from app.core.config import get_settings
from app.core.database import init_db
from app.services.predictor import get_predictor

settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    get_predictor()  # load model once at startup
    yield


app = FastAPI(
    title="PhishGuard API",
    description="Sistem deteksi URL phishing berbasis Machine Learning + Rule-based + Threat Intelligence",
    version="1.0.0",
    lifespan=lifespan,
)
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_methods=["*"], allow_headers=["*"])
app.include_router(router)

if settings.figures_dir.exists():
    app.mount("/figures", StaticFiles(directory=settings.figures_dir), name="figures")

# Serve the built React app (frontend/dist) so the whole system runs from one port.
if settings.frontend_dist.exists():
    app.mount("/assets", StaticFiles(directory=settings.frontend_dist / "assets"), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def spa(full_path: str):
        candidate = settings.frontend_dist / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(settings.frontend_dist / "index.html")
