"""FastAPI route handlers."""

from fastapi import APIRouter, HTTPException, Request

from dashboard.backend.schemas.models import GuidesResponse, GuideSection
from dashboard.backend.services.guides import get_all_guides, get_guide

router = APIRouter(prefix="/guides", tags=["guides"])


@router.get("", response_model=GuidesResponse)
async def list_guides() -> GuidesResponse:
    return get_all_guides()


@router.get("/{section_id}", response_model=GuideSection)
async def get_guide_section(section_id: str) -> GuideSection:
    section = get_guide(section_id)
    if section is None:
        raise HTTPException(status_code=404, detail="Guide section not found")
    return section
