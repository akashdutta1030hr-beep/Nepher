"""Security and anti-cheat information routes."""

from fastapi import APIRouter, Request

from dashboard.backend.schemas.models import SecurityResponse
from dashboard.backend.services.security_service import get_security_info

router = APIRouter(prefix="/security", tags=["security"])


@router.get("", response_model=SecurityResponse)
async def security_overview(request: Request) -> SecurityResponse:
    api = request.app.state.api
    return await get_security_info(api)
