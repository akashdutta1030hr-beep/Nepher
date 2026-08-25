#!/usr/bin/env bash
# Start Nepher local mining dashboard (backend + frontend dev servers).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
export PYTHONPATH="$ROOT"

BACKEND_PORT="${DASHBOARD_BACKEND_PORT:-8787}"
FRONTEND_PORT="${DASHBOARD_FRONTEND_PORT:-5173}"

if ! python3 -c "import fastapi, nepher_core" 2>/dev/null; then
  echo "Installing dashboard Python dependencies..."
  if [[ -d .venv-dashboard ]]; then
    .venv-dashboard/bin/pip install -e ".[dashboard]" -q
    export PATH="$ROOT/.venv-dashboard/bin:$PATH"
  else
    pip install -e ".[dashboard]" -q || {
      echo "Failed to install. Try: python3 -m venv .venv-dashboard && .venv-dashboard/bin/pip install -e '.[dashboard]'"
      exit 1
    }
  fi
fi

if [[ ! -d dashboard/frontend/node_modules ]]; then
  echo "Installing frontend dependencies..."
  (cd dashboard/frontend && npm install)
fi

cleanup() {
  kill "$BACKEND_PID" "$FRONTEND_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo "Starting backend on http://127.0.0.1:${BACKEND_PORT}"
python3 -m uvicorn dashboard.backend.main:app --reload --port "$BACKEND_PORT" &
BACKEND_PID=$!

sleep 2

echo "Starting frontend on http://127.0.0.1:${FRONTEND_PORT}"
(cd dashboard/frontend && npm run dev -- --port "$FRONTEND_PORT") &
FRONTEND_PID=$!

echo ""
echo "Dashboard ready:"
echo "  UI:      http://localhost:${FRONTEND_PORT}"
echo "  API:     http://localhost:${BACKEND_PORT}/api/health"
echo ""
wait
