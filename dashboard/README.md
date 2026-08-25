# Nepher Local Mining Dashboard

Read-only local dashboard for **Bittensor Subnet 49** mining: live tournaments, timelines, leaderboards, wallet registration status, scoring explainers, and structured mining guides.

## Prerequisites

- Python 3.10+
- Node.js 18+ and npm
- Optional: `config/miner_config.yaml` with `NEPHER_API_KEY` for live tournament data
- Optional: Bittensor wallet at `~/.bittensor/wallets/` for SN49 registration status

## Quick start

```bash
# From repo root
cp config/miner_config.example.yaml config/miner_config.yaml
# Edit config/miner_config.yaml — set tournament.api_key

pip install -e ".[dashboard]"
cd dashboard/frontend && npm install && cd ../../..

chmod +x scripts/start_dashboard.sh
./scripts/start_dashboard.sh
```

Open **http://localhost:5173**

## PM2 (recommended for your server)

```bash
chmod +x scripts/pm2-dashboard.sh
./scripts/pm2-dashboard.sh
```

Default URL: **http://localhost:8898** (set `NEPHER_DASHBOARD_PORT` to change).

Logs: `pm2 logs nepher-mining-dashboard`

**API key:** get from [account.nepher.ai](https://account.nepher.ai) → API Keys (not shown on tournament Settings page). Paste into `config/miner_config.yaml` under `tournament.api_key`, then `pm2 restart nepher-mining-dashboard`.

### Production build (single server)

```bash
cd dashboard/frontend && npm install && npm run build
cd ../../..
export PYTHONPATH=.
python3 -m uvicorn dashboard.backend.main:app --port 8787
# Open http://localhost:8787 (serves built UI + API)
```

### Dev mode (hot reload)

```bash
export PYTHONPATH=.
python3 -m uvicorn dashboard.backend.main:app --reload --port 8787
# separate terminal: cd dashboard/frontend && npm run dev
```

## Features

| Page | Content |
|------|---------|
| **Home** | Wallet SN49 status, urgent deadlines, emission snapshot, tournament summary |
| **Tournaments** | Filterable list with phase badges and top scores |
| **Tournament detail** | Timeline (quiet zone highlighted), leaderboards, eval config, task rules |
| **Learn** | Searchable mining guides (task/model/agent, lifecycle, quiet zone, scoring, emissions) |
| **Scoring** | Stake-weighted example + live top scores per tournament |

Data refreshes every **60 seconds**. Use **Refresh now** in the sidebar.

## API endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/health` | API key configured + tournament API reachability |
| `GET /api/overview` | Dashboard home aggregate |
| `GET /api/tournaments` | All active tournaments |
| `GET /api/tournaments/{id}` | Full tournament detail |
| `GET /api/tournaments/{id}/leaderboard?phase=public\|private` | Leaderboard |
| `GET /api/wallet` | Hotkey prefix + SN49 UID (read-only) |
| `GET /api/guides` | Static mining knowledge base |

## Manual QA checklist

- [ ] Health shows `ok` when API key is valid
- [ ] Home lists active tournaments and deadlines
- [ ] Tournament detail timeline shows quiet zone block
- [ ] Learn page search finds "quiet zone"
- [ ] Wallet shows registered or clear error without wallet files

## Security

- Read-only: no submit, no signing
- API key never sent to the browser
- CORS limited to localhost dev origins
