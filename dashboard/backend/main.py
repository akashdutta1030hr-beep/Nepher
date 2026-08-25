"""Mining dashboard FastAPI application."""

import time
from contextlib import asynccontextmanager
from pathlib import Path
from typing import AsyncIterator

from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from nepher_core.api import TournamentAPI
from dashboard.backend.config import load_dashboard_config
from dashboard.backend.routes.guides import router as guides_router
from dashboard.backend.routes.security import router as security_router
from dashboard.backend.routes.tournaments import router as tournaments_router
from dashboard.backend.routes.wallet import router as wallet_router
from dashboard.backend.schemas.models import HealthResponse
from dashboard.backend.services.tournament_service import TournamentService
from dashboard.backend.services.wallet_service import get_wallet_status

FRONTEND_DIST = Path(__file__).resolve().parents[1] / "frontend" / "dist"


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    config = load_dashboard_config()
    api_key = config.api_key
    api = TournamentAPI(api_key=api_key, base_url=config.api_url)
    wallet_status = get_wallet_status(config)
    app.state.config = config
    app.state.api = api
    app.state.wallet_status = wallet_status
    app.state.tournament_service = TournamentService(api, wallet_status)
    yield
    await api.close()


app = FastAPI(
    title="Nepher Mining Dashboard",
    description="Read-only local dashboard for SN49 mining",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=True,
    allow_methods=["GET"],
    allow_headers=["*"],
)

api_router = APIRouter(prefix="/api")
api_router.include_router(tournaments_router)
api_router.include_router(wallet_router)
api_router.include_router(guides_router)
api_router.include_router(security_router)
app.include_router(api_router)


@app.get("/api/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    config = app.state.config
    reachable = False
    if config.api_key:
        reachable = await app.state.tournament_service.check_api_reachable()
    return HealthResponse(
        status="ok" if reachable else "degraded",
        api_key_configured=bool(config.api_key),
        tournament_api_reachable=reachable,
        fetched_at=int(time.time()),
    )


if FRONTEND_DIST.is_dir():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")

    @app.get("/")
    async def serve_index():
        return FileResponse(FRONTEND_DIST / "index.html")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        """SPA fallback — client routes like /miners, /tournaments."""
        if full_path.startswith("api/"):
            from fastapi import HTTPException

            raise HTTPException(status_code=404, detail="Not found")
        return FileResponse(FRONTEND_DIST / "index.html")
