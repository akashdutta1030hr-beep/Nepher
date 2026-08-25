"""Static mining knowledge base for the dashboard."""

from dashboard.backend.schemas.models import GuideSection, GuidesResponse

SECTIONS: list[GuideSection] = [
    GuideSection(
        id="miner-role",
        title="What miners do on SN49",
        summary="Train robot policies in Isaac Lab, submit agents to tournaments, compete for ~99% of subnet emissions.",
        content=(
            "Nepher SN49 is a robotics subnet on Bittensor. You are not mining hashes — you train "
            "navigation and locomotion policies in simulation, then upload them as signed ZIP agents.\n\n"
            "Validators download your agent, run it inside an isolated GPU sandbox (nepher-sandbox), "
            "and score performance with eval-nav + Isaac Lab. Scores are aggregated across validators "
            "by stake weight. The tournament winner (private eval #1, admin-approved) receives the "
            "large reward weight slice for about 24 hours.\n\n"
            "Multiple tournaments can run in parallel (e.g. Leatherback LiDAR Phase 2, Humanoid Run Jump). "
            "Each has its own task repo, eval config, timeline, and winner."
        ),
        bullets=[
            "Hardware: NVIDIA GPU with 24GB+ VRAM recommended for training",
            "Register hotkey on Finney netuid 49 before submitting",
            "API key from account.nepher.ai — required for npcli submit",
            "Only your latest submission per hotkey is scored in a tournament",
            "Public leaderboard ≠ final winner — private eval decides the main prize",
            "npcli tournament list — see active tournaments and deadlines",
        ],
    ),
    GuideSection(
        id="task-model-agent",
        title="Task vs model vs agent",
        summary="Three layers: problem definition (task), trained weights (model), upload package (agent).",
        content=(
            "TASK — Published by Nepher for each tournament. Includes the Isaac Lab environment "
            "(robot URDF, sensors, rewards, scene list), task module name, and GitHub repo. "
            "Example: task-leatherback-lidar with LiDAR maze navigation.\n\n"
            "MODEL — Your trained neural network checkpoint, typically best_policy/best_policy.pt "
            "(PyTorch). This is what actually controls the robot at inference time.\n\n"
            "AGENT — The complete ZIP you upload. Validators need everything to load and run your policy: "
            "the checkpoint, your source/<task_module> Python package (policy loader + env hooks), "
            "and metadata. npcli tournament check validates structure before upload.\n\n"
            "Validators never run your training code — only the packaged inference path inside the sandbox."
        ),
        bullets=[
            "my-agent/best_policy/best_policy.pt — policy weights",
            "my-agent/source/leatherback_lidar/ — task module mirroring tournament repo",
            "npcli tournament check --path ./my-agent — catch errors before submit",
            "Wrong task_module name → import_error → score 0",
            "Agent ZIP size limits apply — strip logs, checkpoints, and datasets",
        ],
    ),
    GuideSection(
        id="lifecycle",
        title="Tournament lifecycle (timeline)",
        summary="Contest → public eval → quiet zone → private eval → review → reward → completed.",
        content=(
            "Timestamps are block-based on-chain, shown as UTC in the dashboard timeline.\n\n"
            "CONTEST — Miners can submit agents. Public eval runs on visible EnvHub scenes; "
            "leaderboard updates live. Preliminary leader earns ~1% emission slice.\n\n"
            "QUIET ZONE — ~1 hour after public_eval_end. Public scoring stops; validators prep "
            "private eval. Submissions may be rejected (HTTP 409). Treat public_eval_end as your "
            "practical deadline.\n\n"
            "PRIVATE EVAL — Hidden scenes not shown during contest. Aggregated private scores "
            "determine final ranking.\n\n"
            "REVIEW — ~24h admin verification of #1 private leader (anti-cheat, sanity checks).\n\n"
            "REWARD — ~24h on-chain weights: approved winner gets ~99% remainder; others burn to UID 0."
        ),
        bullets=[
            "is_submittable = contest window open (dashboard badge)",
            "Tie-break: higher aggregated score wins; equal score → earlier upload wins",
            "Winner-takes-all per tournament (not proportional top-N)",
            "Phase 1 completed tournaments stay visible for historical scores",
        ],
    ),
    GuideSection(
        id="quiet-zone",
        title="Quiet zone (critical deadline)",
        summary="One-hour gap when public scoring pauses — submit before public_eval_end, not contest_end.",
        content=(
            "After public_eval_end_time, validators stop posting public-phase evaluations. "
            "The tournament API may return 409 Quiet Zone for new eval submissions.\n\n"
            "contest_end_time is often ~1 hour AFTER public_eval_end — do not wait for contest_end. "
            "If you submit during quiet zone, you risk missing the public eval window entirely.\n\n"
            "During quiet zone validators fetch private eval_config (hidden env scenes). Your agent "
            "is re-evaluated on scenes you never saw during training leaderboard updates."
        ),
        bullets=[
            "Dashboard 'Public eval ends' = urgent deadline on Home",
            "No new public leaderboard movement during quiet zone",
            "Private eval config loaded from tournament backend",
            "Validators reset Isaac/sandbox state when switching phases",
        ],
    ),
    GuideSection(
        id="scoring",
        title="How scoring works",
        summary="Sandbox eval-nav → per-validator score 0–1 → stake-weighted aggregate → private ranking.",
        content=(
            "PIPELINE: (1) Validator marks agent in-progress. (2) Sandbox container spawns with GPU. "
            "(3) Task module installed from your agent ZIP. (4) eval-nav runs num_envs parallel envs "
            "× num_episodes rollouts per scene. (5) Scorer plugin computes 0.0–1.0 per validator. "
            "(6) Backend stores per-validator scores. (7) Aggregated score = Σ(stake_i × score_i) / Σ stake_i.\n\n"
            "PUBLIC vs PRIVATE: Same pipeline, different scene sets. Public scenes are known from "
            "task repo / public_eval_config. Private scenes are hidden until private eval starts.\n\n"
            "FAILURES: timeout, import_error, gpu_unavailable, runtime crash → score 0 for that validator. "
            "Multiple validators must evaluate for a stable aggregate."
        ),
        bullets=[
            "Leatherback LiDAR: navigation.leatherback v2 — success rate, time, collision penalty",
            "Humanoid Run Jump: navigation.humanoid.runjump v1 — speed, jump count, stability",
            "Aggregated score shown on leaderboard = stake-weighted mean",
            "num_evaluations on submission = how many validators scored that agent",
            "See Scoring page for formula example and live tournament tops",
        ],
    ),
    GuideSection(
        id="scoring-formula",
        title="Stake-weighted aggregation (formula)",
        summary="Σ(stake × score) / Σ stake — ties broken by earlier uploaded_at.",
        content=(
            "Example: Validator A (40% stake) scores 0.88, B (35%) scores 0.87, C (25%) scores 0.89.\n"
            "Aggregate = (0.40×0.88 + 0.35×0.87 + 0.25×0.89) / 1.0 = 0.8745.\n\n"
            "If two miners share the same aggregated score, the one who uploaded earlier wins the rank. "
            "This incentivizes submitting early once you have a strong policy, not hoarding until the last minute.\n\n"
            "Only scores from validators who completed evaluation in the current phase count toward that phase's leaderboard."
        ),
        bullets=[
            "Higher-stake validators influence aggregate more",
            "Single-validator score is not your final rank until others evaluate",
            "Re-submitting replaces your previous agent for that hotkey",
            "Check Miners page for per-submission eval counts",
        ],
    ),
    GuideSection(
        id="scoring-failures",
        title="Failure modes (score = 0)",
        summary="Common reasons agents score zero — fix before resubmitting.",
        content=(
            "Validators report failures with summary text and optional log ZIP. Typical categories:\n\n"
            "import_error — task module not found, wrong package name, missing dependency in agent ZIP.\n"
            "timeout — episode or total eval exceeded max_episode_time_s / evaluation timeout.\n"
            "gpu_unavailable — sandbox could not allocate GPU (validator infra, not your bug).\n"
            "runtime_error — exception during rollout (shape mismatch, NaN actions, etc.).\n"
            "network_violation — agent attempted disallowed network access in sandbox.\n\n"
            "Always run npcli tournament check and local eval-nav self-test before upload."
        ),
        bullets=[
            "npcli tournament check — structure validation",
            "Self-eval with same eval-nav version validators use",
            "Match Isaac Sim 5.1 + Isaac Lab 2.3.x per tournament requirements",
            "Policy input dims must match task env observation space",
        ],
    ),
    GuideSection(
        id="emissions",
        title="Emissions & on-chain weights",
        summary="~99% burns during contest; ~1% per active leader; winner gets remainder in reward period.",
        content=(
            "Validators set weights on Bittensor netuid 49 roughly every 30 minutes.\n\n"
            "During CONTEST / EVAL (non-reward): each active tournament's preliminary public leader "
            "gets about 1% of the weight allocation. Remaining ~99% burns to UID 0 (no payout).\n\n"
            "During REWARD (~24h): the admin-approved private eval winner receives the remainder "
            "(~99% minus any other active leader slices). This is the main economic prize.\n\n"
            "Multiple simultaneous tournaments mean multiple 1% leader slices can coexist. "
            "Only one reward-period winner per tournament captures the large remainder when that "
            "tournament enters reward."
        ),
        bullets=[
            "Public #1 during contest ≈ small steady slice, not the jackpot",
            "Private #1 + admin approval ≈ ~99% reward slice for ~24h",
            "Unallocated weight burns on UID 0",
            "Dashboard Home shows active leader count and reward tournaments",
        ],
    ),
    GuideSection(
        id="checklist",
        title="Pre-submit checklist",
        summary="Step-by-step before every tournament deadline.",
        content=(
            "Use this before each public_eval_end deadline. Skipping steps is the most common cause of score 0."
        ),
        bullets=[
            "1. Register on Bittensor netuid 49 (Finney) with your miner hotkey",
            "2. Create API key at account.nepher.ai and set in miner_config.yaml",
            "3. Clone tournament task repo from tournament.nepher.ai",
            "4. Install Isaac Sim 5.1 + Isaac Lab 2.3.x (match tournament requirements)",
            "5. Train until self-eval score beats current public leaderboard top",
            "6. Package agent: best_policy.pt + source/<task_module>",
            "7. npcli tournament check --path ./my-agent",
            "8. Local eval-nav smoke test on public scenes",
            "9. npcli tournament submit --tournament-id <id> (if multiple active)",
            "10. Confirm submission appears on Miners page within a few minutes",
            "11. Monitor validator eval counts — need multiple validators for stable aggregate",
            "12. Resubmit if score improves; earlier upload wins ties",
        ],
    ),
    GuideSection(
        id="private-eval-detail",
        title="Private evaluation (deep dive)",
        summary="Hidden scenes, timing, leaderboard visibility, and how it differs from public eval.",
        content=(
            "Private evaluation is the decisive scoring phase. The tournament backend serves "
            "eval_config_yaml (private) with different EnvHub env_id values than public_eval_config_yaml.\n\n"
            "For Leatherback Phase 2 example: public uses leatherback-realmaze-v2 scenes while "
            "private uses leatherback-realmaze-v3 — miners cannot see v3 layouts during contest.\n\n"
            "TIMELINE: public_eval_end → quiet zone (~1h) → evaluation_start (private eval) → "
            "evaluation_end → review (~24h) → reward (~24h).\n\n"
            "During public eval the private leaderboard API often returns 0 entries — this is normal. "
            "Use the dashboard Private Eval page to compare configs and watch when private scores appear.\n\n"
            "The server's active_eval_config endpoint returns phase header X-Eval-Phase: public or private "
            "depending on tournament period."
        ),
        bullets=[
            "Dashboard → Private Eval: side-by-side public vs private config",
            "Private leaderboard tab on tournament detail after quiet zone",
            "Miners page → Private eval button for private-phase submissions",
            "private_leader on tournament = current #1 for emissions during review",
            "Final winner = private eval #1 after admin winner_approved",
        ],
    ),
    GuideSection(
        id="anti-cheat-security",
        title="Anti-cheat & sandbox security",
        summary="How SN49 isolates miner code and detects abuse — see Security page for live whitelist.",
        content=(
            "Nepher SN49 treats every agent as untrusted code. Validators never execute miner Python "
            "on the host beside the wallet.\n\n"
            "ISOLATION: ephemeral nepher-sandbox Docker container per agent, read-only mounts, "
            "writable output only, capabilities dropped before eval.\n\n"
            "NETWORK: SNI transparent proxy + iptables; only whitelist domains from tournament API. "
            "Blocked attempts → network_violation report.\n\n"
            "DETECTION: validators auto-report sandbox_escape, timeout, import_error, runtime_error. "
            "Admin review before reward approves or rejects #1 private leader.\n\n"
            "FAIRNESS: hidden private scenes, stake-weighted multi-validator aggregation, "
            "hotkey-signed uploads, latest-submission-only rule."
        ),
        bullets=[
            "Security page: live whitelist domains + full measure list",
            "No Docker socket or wallet inside sandbox",
            "NET_ADMIN dropped via capsh before miner code runs",
            "Reports API: POST /api/v1/reports (validator-only)",
            "Review period blocks reward until winner_approved",
        ],
    ),
]

SECTION_BY_ID = {s.id: s for s in SECTIONS}


def get_all_guides() -> GuidesResponse:
    return GuidesResponse(sections=SECTIONS)


def get_guide(section_id: str) -> GuideSection | None:
    return SECTION_BY_ID.get(section_id)
