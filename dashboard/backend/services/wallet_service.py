"""Read-only wallet and SN49 registration status."""

from typing import Optional

from nepher_core.config.models import MinerConfig

from dashboard.backend.schemas.models import WalletStatus


def _prefix(hotkey: Optional[str], length: int = 16) -> Optional[str]:
    if not hotkey:
        return None
    return hotkey[:length] + "…"


def get_wallet_status(config: MinerConfig) -> WalletStatus:
    """Load wallet and check metagraph registration without exposing secrets."""
    network = "finney"
    subnet_uid = 49
    try:
        from nepher_core.wallet.utils import (
            find_uid_for_hotkey,
            get_hotkey,
            get_metagraph,
            get_subtensor,
            load_wallet,
        )
    except ImportError as e:
        return WalletStatus(
            configured=False,
            registered_on_sn49=False,
            network=network,
            subnet_uid=subnet_uid,
            error=f"Wallet deps missing: {e}",
        )

    try:
        wallet = load_wallet(
            name=config.wallet.name,
            hotkey=config.wallet.hotkey,
            path=config.wallet.path,
        )
        hotkey = get_hotkey(wallet)
        subtensor = get_subtensor(network)
        metagraph = get_metagraph(subtensor, subnet_uid)
        uid = find_uid_for_hotkey(metagraph, hotkey)
        return WalletStatus(
            configured=True,
            hotkey_prefix=_prefix(hotkey),
            uid=uid,
            registered_on_sn49=uid is not None,
            network=network,
            subnet_uid=subnet_uid,
        )
    except Exception as e:
        return WalletStatus(
            configured=False,
            registered_on_sn49=False,
            network=network,
            subnet_uid=subnet_uid,
            error=str(e),
        )
