"""Resolve SN49 hotkeys to coldkeys and UIDs via Finney subtensor."""

import asyncio
import time
from typing import Optional

from nepher_core.utils.logging import get_logger

logger = get_logger(__name__)

_SUBSTRATE_URL = "wss://entrypoint-finney.opentensor.ai:443"
_CACHE_TTL_S = 3600
_subnet_uid = 49

_substrate = None
_lock = asyncio.Lock()
_cache: dict[str, tuple[Optional[str], Optional[int], float]] = {}


def _get_substrate():
    global _substrate
    if _substrate is None:
        from substrateinterface import SubstrateInterface

        _substrate = SubstrateInterface(url=_SUBSTRATE_URL)
    return _substrate


def _lookup_hotkey_sync(hotkey: str, netuid: int = _subnet_uid) -> tuple[Optional[str], Optional[int]]:
    try:
        sub = _get_substrate()
        coldkey = sub.query("SubtensorModule", "Owner", [hotkey]).value
        uid_val = sub.query("SubtensorModule", "Uids", [netuid, hotkey]).value
        uid = int(uid_val) if uid_val is not None else None
        return coldkey, uid
    except Exception as e:
        logger.warning(f"Chain lookup failed for {hotkey[:16]}…: {e}")
        return None, None


async def resolve_hotkey(
    hotkey: str,
    netuid: int = _subnet_uid,
    *,
    force: bool = False,
) -> tuple[Optional[str], Optional[int]]:
    """Return (coldkey, uid) for a hotkey, with in-memory cache."""
    now = time.time()
    if not force and hotkey in _cache:
        coldkey, uid, ts = _cache[hotkey]
        if now - ts < _CACHE_TTL_S:
            return coldkey, uid

    async with _lock:
        if not force and hotkey in _cache:
            coldkey, uid, ts = _cache[hotkey]
            if now - ts < _CACHE_TTL_S:
                return coldkey, uid
        coldkey, uid = await asyncio.to_thread(_lookup_hotkey_sync, hotkey, netuid)
        _cache[hotkey] = (coldkey, uid, time.time())
        return coldkey, uid


async def resolve_hotkeys(
    hotkeys: list[str],
    netuid: int = _subnet_uid,
) -> dict[str, tuple[Optional[str], Optional[int]]]:
    """Resolve many hotkeys sequentially (substrate client is not thread-safe)."""
    out: dict[str, tuple[Optional[str], Optional[int]]] = {}
    for hk in hotkeys:
        if not hk:
            continue
        out[hk] = await resolve_hotkey(hk, netuid)
    return out
