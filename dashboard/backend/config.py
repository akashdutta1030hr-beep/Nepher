"""Dashboard configuration loader."""

from pathlib import Path
from typing import Optional

from nepher_core.config.loader import load_config
from nepher_core.config.models import MinerConfig

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_MINER_CONFIG = REPO_ROOT / "config" / "miner_config.yaml"
DEFAULT_COMMON_CONFIG = REPO_ROOT / "config" / "common_config.yaml"


def load_dashboard_config(config_path: Optional[Path] = None) -> MinerConfig:
    """Load miner config merged with common_config.yaml."""
    path = config_path or DEFAULT_MINER_CONFIG
    if not path.exists():
        example = REPO_ROOT / "config" / "miner_config.example.yaml"
        if example.exists():
            return load_config(example, MinerConfig)
        return MinerConfig()
    return load_config(path, MinerConfig)
