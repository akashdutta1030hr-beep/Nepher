"""Anti-cheat and sandbox security knowledge for the dashboard."""

import time

from nepher_core.api import TournamentAPI

from dashboard.backend.schemas.models import SecurityMeasure, SecurityResponse
from dashboard.backend.services.exploit_service import (
    EXPLOIT_THREATS,
    build_threat_matrix,
    get_exploit_doc_path,
)

SECURITY_MEASURES: list[SecurityMeasure] = [
    SecurityMeasure(
        id="ephemeral-sandbox",
        title="Ephemeral GPU sandbox per agent",
        category="Isolation",
        description=(
            "Each agent runs in a fresh nepher-sandbox Docker container (~20 GB Isaac Sim image). "
            "The container is removed after evaluation. Miner code never runs on the validator host "
            "or beside the validator wallet."
        ),
        details=[
            "Validator orchestrates only — never runs Isaac Sim directly on host",
            "One container per agent evaluation, auto-removed on exit",
            "32 GB memory limit, 8 GB shm, 4096 PID limit",
            "GPU via --gpus all (NVIDIA Container Toolkit)",
        ],
    ),
    SecurityMeasure(
        id="readonly-mounts",
        title="Read-only agent and environment mounts",
        category="Isolation",
        description=(
            "Agent ZIP and eval config are mounted read-only. EnvHub scene cache is read-only. "
            "The only writable path is /sandbox/output for evaluation results and logs."
        ),
        details=[
            "Agent: /sandbox/agent:ro",
            "Config: /sandbox/config:ro",
            "Env cache: /sandbox/envs:ro",
            "Writable: /sandbox/output only",
            "tmpfs /tmp and /var/tmp: noexec, nosuid",
        ],
    ),
    SecurityMeasure(
        id="capabilities",
        title="Linux capabilities dropped before miner code",
        category="Isolation",
        description=(
            "Containers start with --cap-drop ALL, then capsh drops NET_ADMIN and other caps "
            "before miner Python code executes. Miner code cannot modify iptables or escalate."
        ),
        details=[
            "Initial: DAC_READ_SEARCH, NET_ADMIN, SETUID, SETGID, SETPCAP (setup only)",
            "NET_ADMIN used only to configure firewall, then dropped via capsh",
            "No Docker socket, no wallet keys inside sandbox",
        ],
    ),
    SecurityMeasure(
        id="network-whitelist",
        title="SNI proxy network whitelist",
        category="Network",
        description=(
            "Outbound traffic is forced through a transparent SNI proxy (iptables + sni-proxy.py). "
            "Only API-configured domains are allowed; other connections are blocked and classified "
            "as network_violation reports."
        ),
        details=[
            "Domains fetched from GET /api/v1/admin/whitelist/domains",
            "HTTPS port 3129, HTTP port 3128 proxy",
            "Non-whitelisted hostnames rejected at TLS handshake",
            "Prevents exfiltration and remote code download during eval",
        ],
    ),
    SecurityMeasure(
        id="signed-submissions",
        title="Hotkey-signed submissions",
        category="Identity",
        description=(
            "Upload requires Bittensor hotkey signature over hotkey:content_hash:timestamp. "
            "Submissions are tied to on-chain hotkeys registered on netuid 49."
        ),
        details=[
            "POST /api/v1/agents/upload/verify with signature",
            "Only latest submission per hotkey is scored",
            "Coldkey linkage visible on Miners page via chain lookup",
        ],
    ),
    SecurityMeasure(
        id="private-eval-scenes",
        title="Hidden private evaluation scenes",
        category="Fairness",
        description=(
            "Public eval uses known scenes (e.g. leatherback-realmaze-v2). Private eval uses "
            "different hidden EnvHub scenes (e.g. v3) not exposed during contest. "
            "Memorizing public leaderboard scenes cannot guarantee private rank."
        ),
        details=[
            "public_eval_config_yaml vs eval_config_yaml (private)",
            "Quiet zone between phases — no public scoring",
            "Validators reset setup when entering private eval",
        ],
    ),
    SecurityMeasure(
        id="validator-reports",
        title="Automated agent reports",
        category="Detection",
        description=(
            "Validators POST suspicious behavior to /api/v1/reports with log excerpts, "
            "error_type, and summary. Failed evals are classified automatically."
        ),
        details=[
            "network_violation — blocked or unexpected outbound connections",
            "sandbox_escape — permission/capability/iptables violations",
            "timeout — evaluation exceeded time limits",
            "import_error — malicious or broken agent packages",
            "runtime_error — crashes during rollout",
        ],
    ),
    SecurityMeasure(
        id="admin-review",
        title="Admin review before reward",
        category="Governance",
        description=(
            "~24h review period after private eval ends. Tournament admins verify #1 private "
            "leader before winner_approved and reward weights. Rejections prevent emission to cheater."
        ),
        details=[
            "winner_approved flag on tournament",
            "Review between evaluation_end and reward_start",
            "Reward period ~24h for approved winner only",
        ],
    ),
    SecurityMeasure(
        id="stake-weighted",
        title="Multi-validator stake-weighted scores",
        category="Fairness",
        description=(
            "Aggregated scores require multiple validators. High-stake validators weight more. "
            "Single-validator outliers cannot unilaterally crown a miner."
        ),
        details=[
            "Σ(stake × score) / Σ stake aggregation",
            "Per-validator evaluations stored on tournament backend",
            "num_evaluations visible per submission on Miners page",
        ],
    ),
]

REPORT_ERROR_TYPES = [
    "network_violation",
    "sandbox_escape",
    "timeout",
    "import_error",
    "runtime_error",
]

REVIEW_PROCESS = (
    "After private evaluation ends, the top private leaderboard miner enters a ~24 hour "
    "admin review window. Operators verify logs, scores, and reports. Only after "
    "winner_approved=true does the ~99% reward weight flow to the winner UID for ~24h."
)


async def get_security_info(api: TournamentAPI) -> SecurityResponse:
    domains = await api.get_whitelist_domains()
    measures_by_id = {m.id: m.title for m in SECURITY_MEASURES}
    return SecurityResponse(
        fetched_at=int(time.time()),
        whitelist_domains=domains,
        measures=SECURITY_MEASURES,
        report_error_types=REPORT_ERROR_TYPES,
        review_process=REVIEW_PROCESS,
        threats=EXPLOIT_THREATS,
        threat_matrix=build_threat_matrix(measures_by_id),
        exploit_doc_path=get_exploit_doc_path(),
    )
