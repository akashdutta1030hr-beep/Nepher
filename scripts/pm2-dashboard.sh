#!/usr/bin/env bash
# Build frontend (if needed) and start Nepher mining dashboard under PM2.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

PORT="${NEPHER_DASHBOARD_PORT:-8898}"

if [[ ! -f dashboard/frontend/dist/index.html ]]; then
  echo "Building frontend..."
  (cd dashboard/frontend && npm install && npm run build)
fi

# Minimal Python deps for dashboard (no full bittensor required to start)
python3 -c "import fastapi, tenacity" 2>/dev/null || {
  pip install --break-system-packages tenacity httpx pydantic pyyaml aiofiles structlog python-dotenv fastapi uvicorn 2>/dev/null || true
}

if ! python3 -c "import fastapi" 2>/dev/null; then
  echo "ERROR: fastapi not installed. Run: pip install --break-system-packages fastapi uvicorn tenacity ..."
  exit 1
fi

if [[ ! -f config/miner_config.yaml ]]; then
  cp config/miner_config.example.yaml config/miner_config.yaml
  echo "Created config/miner_config.yaml — set your API key from https://account.nepher.ai"
fi

export PYTHONPATH="$ROOT"
export NEPHER_DASHBOARD_PORT="$PORT"

pm2 delete nepher-mining-dashboard 2>/dev/null || true
pm2 start ecosystem.config.cjs
pm2 save

echo ""
echo "Nepher mining dashboard running:"
echo "  URL:  http://localhost:${PORT}"
echo "  API:  http://localhost:${PORT}/api/health"
echo ""
pm2 list | grep -E "nepher|────"
