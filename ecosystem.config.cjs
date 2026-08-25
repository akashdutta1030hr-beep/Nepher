/**
 * PM2 ecosystem — Nepher SN49 local mining dashboard.
 *
 * Serves built React UI + FastAPI on one port (production mode).
 *
 *   pm2 start ecosystem.config.cjs
 *   pm2 logs nepher-mining-dashboard
 *   pm2 save
 */

const REPO = __dirname;
const PORT = process.env.NEPHER_DASHBOARD_PORT || 8898;

module.exports = {
  apps: [
    {
      name: "nepher-mining-dashboard",
      cwd: REPO,
      script: "/usr/bin/python3",
      args: `-m uvicorn dashboard.backend.main:app --host 0.0.0.0 --port ${PORT}`,
      env: {
        PYTHONPATH: REPO,
        NEPHER_DASHBOARD_PORT: String(PORT),
      },
      autorestart: true,
      max_restarts: 15,
      min_uptime: "10s",
      restart_delay: 3000,
      time: true,
      merge_logs: true,
    },
  ],
};
