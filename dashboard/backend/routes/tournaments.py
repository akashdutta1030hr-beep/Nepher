"""Tournament and overview routes."""

from fastapi import APIRouter, HTTPException, Request

from dashboard.backend.schemas.models import (
    EvalPhasesResponse,
    LeaderboardResponse,
    MinersResponse,
    OverviewResponse,
    SubmissionsResponse,
    TournamentDetail,
    TournamentSummary,
)

router = APIRouter(tags=["tournaments"])


def _service(request: Request):
    return request.app.state.tournament_service


@router.get("/overview", response_model=OverviewResponse)
async def overview(request: Request) -> OverviewResponse:
    return await _service(request).get_overview()


@router.get("/tournaments", response_model=list[TournamentSummary])
async def list_tournaments(request: Request) -> list[TournamentSummary]:
    return await _service(request).list_summaries()


@router.get("/tournaments/{tournament_id}", response_model=TournamentDetail)
async def tournament_detail(tournament_id: str, request: Request) -> TournamentDetail:
    try:
        return await _service(request).get_detail(tournament_id)
    except Exception as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.get(
    "/tournaments/{tournament_id}/eval-phases",
    response_model=EvalPhasesResponse,
)
async def tournament_eval_phases(
    tournament_id: str, request: Request
) -> EvalPhasesResponse:
    try:
        return await _service(request).get_eval_phases(tournament_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.get(
    "/tournaments/{tournament_id}/leaderboard",
    response_model=LeaderboardResponse,
)
async def tournament_leaderboard(
    tournament_id: str,
    request: Request,
    phase: str = "public",
    limit: int = 20,
    offset: int = 0,
) -> LeaderboardResponse:
    if phase not in ("public", "private"):
        raise HTTPException(status_code=400, detail="phase must be public or private")
    try:
        return await _service(request).get_leaderboard(
            tournament_id,
            phase=phase,
            limit=min(limit, 100),
            offset=max(offset, 0),
        )
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.get(
    "/tournaments/{tournament_id}/submissions",
    response_model=SubmissionsResponse,
)
async def tournament_submissions(
    tournament_id: str,
    request: Request,
    phase: str = "public",
    limit: int = 50,
    offset: int = 0,
    include_chain: bool = True,
) -> SubmissionsResponse:
    if phase not in ("public", "private"):
        raise HTTPException(status_code=400, detail="phase must be public or private")
    try:
        return await _service(request).get_submissions(
            tournament_id,
            phase=phase,
            limit=min(limit, 200),
            offset=max(offset, 0),
            include_chain=include_chain,
        )
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.get(
    "/tournaments/{tournament_id}/miners",
    response_model=MinersResponse,
)
async def tournament_miners(
    tournament_id: str,
    request: Request,
    phase: str = "public",
    include_chain: bool = True,
) -> MinersResponse:
    if phase not in ("public", "private"):
        raise HTTPException(status_code=400, detail="phase must be public or private")
    try:
        return await _service(request).get_miners(
            tournament_id,
            phase=phase,
            include_chain=include_chain,
        )
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
