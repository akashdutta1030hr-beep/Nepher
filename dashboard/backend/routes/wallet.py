"""Wallet status route."""

from fastapi import APIRouter, Request

from dashboard.backend.schemas.models import WalletStatus

router = APIRouter(tags=["wallet"])


@router.get("/wallet", response_model=WalletStatus)
async def wallet_status(request: Request) -> WalletStatus:
    return request.app.state.wallet_status
