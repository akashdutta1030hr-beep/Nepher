"""Pydantic response models for the mining dashboard API."""

from typing import Any, Literal, Optional

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str
    api_key_configured: bool
    tournament_api_reachable: bool
    fetched_at: int


class TimelineBlock(BaseModel):
    id: str
    label: str
    start_time: Optional[int] = None
    end_time: Optional[int] = None
    status: Literal["past", "active", "upcoming", "skipped"] = "upcoming"
    description: Optional[str] = None
    highlight: bool = False


class LeaderSummary(BaseModel):
    hotkey_prefix: Optional[str] = None
    score: Optional[float] = None
    phase: str = "public"


class TournamentSummary(BaseModel):
    id: str
    title: Optional[str] = None
    task_name: Optional[str] = None
    tournament_version: Optional[int] = None
    stage: Optional[str] = None
    period: str
    describe_stage: str
    is_submittable: bool
    has_public_eval: bool = False
    difficulty: Optional[str] = None
    is_featured: bool = False
    task_gh: Optional[str] = None
    next_deadline_time: Optional[int] = None
    next_deadline_label: Optional[str] = None
    top_score: Optional[float] = None
    score_phase: Optional[str] = None
    participants_count: Optional[int] = None
    agents_count: Optional[int] = None
    public_leader: Optional[LeaderSummary] = None
    timeline: list[TimelineBlock] = Field(default_factory=list)


class WalletStatus(BaseModel):
    configured: bool
    hotkey_prefix: Optional[str] = None
    uid: Optional[int] = None
    registered_on_sn49: bool = False
    network: str = "finney"
    subnet_uid: int = 49
    error: Optional[str] = None


class EmissionSnapshot(BaseModel):
    non_reward_leaders: int = 0
    reward_tournaments: int = 0
    note: str


class OverviewResponse(BaseModel):
    fetched_at: int
    wallet: WalletStatus
    emission: EmissionSnapshot
    tournaments: list[TournamentSummary]
    urgent_deadlines: list[dict[str, Any]] = Field(default_factory=list)


class EvalConfigSummary(BaseModel):
    task_name: Optional[str] = None
    task_module: Optional[str] = None
    task_type: Optional[str] = None
    scoring_version: Optional[str] = None
    env_scenes: list[dict[str, Any]] = Field(default_factory=list)
    num_envs: Optional[int] = None
    num_episodes: Optional[int] = None
    max_episode_steps: Optional[int] = None
    max_episode_time_s: Optional[float] = None


class TournamentDetail(TournamentSummary):
    subtitle: Optional[str] = None
    overview: Optional[str] = None
    description: Optional[str] = None
    evaluation_description: Optional[str] = None
    rules: Optional[str] = None
    eval_gh: Optional[str] = None
    statistics: dict[str, Any] = Field(default_factory=dict)
    winner_approved: bool = False
    winner_hotkey_prefix: Optional[str] = None
    winner_score: Optional[float] = None
    private_leader: Optional[LeaderSummary] = None
    public_eval_config: Optional[EvalConfigSummary] = None
    private_eval_config: Optional[EvalConfigSummary] = None
    timestamps: dict[str, Optional[int]] = Field(default_factory=dict)


class LeaderboardEntry(BaseModel):
    rank: Optional[int] = None
    miner_hotkey_prefix: Optional[str] = None
    aggregated_score: Optional[float] = None
    evaluation_count: Optional[int] = None


class SubmissionEntry(BaseModel):
    rank: Optional[int] = None
    agent_id: Optional[str] = None
    miner_hotkey: Optional[str] = None
    miner_coldkey: Optional[str] = None
    uid: Optional[int] = None
    aggregated_score: Optional[float] = None
    num_evaluations: Optional[int] = None
    completed_evaluations: Optional[int] = None
    failed_evaluations: Optional[int] = None
    file_size: Optional[int] = None
    uploaded_at: Optional[str] = None
    created_at: Optional[str] = None
    updated_at: Optional[str] = None


class SubmissionsResponse(BaseModel):
    tournament_id: str
    phase: str
    total: int = 0
    limit: int = 0
    offset: int = 0
    entries: list[SubmissionEntry] = Field(default_factory=list)
    chain_enriched: bool = False
    fetched_at: int


class MinerSubmissionBrief(BaseModel):
    agent_id: Optional[str] = None
    rank: Optional[int] = None
    aggregated_score: Optional[float] = None
    uploaded_at: Optional[str] = None
    file_size: Optional[int] = None


class MinerProfile(BaseModel):
    miner_hotkey: str
    miner_coldkey: Optional[str] = None
    uid: Optional[int] = None
    submission_count: int = 0
    best_score: Optional[float] = None
    best_rank: Optional[int] = None
    total_evaluations: int = 0
    submissions: list[MinerSubmissionBrief] = Field(default_factory=list)


class MinersResponse(BaseModel):
    tournament_id: str
    phase: str
    total_miners: int = 0
    total_submissions: int = 0
    miners: list[MinerProfile] = Field(default_factory=list)
    chain_enriched: bool = False
    fetched_at: int


class LeaderboardResponse(BaseModel):
    tournament_id: str
    phase: str
    total: int = 0
    entries: list[LeaderboardEntry] = Field(default_factory=list)
    fetched_at: int


class GuideSection(BaseModel):
    id: str
    title: str
    summary: str
    content: str
    bullets: list[str] = Field(default_factory=list)


class GuidesResponse(BaseModel):
    sections: list[GuideSection]


class SecurityMeasure(BaseModel):
    id: str
    title: str
    category: str
    description: str
    details: list[str] = Field(default_factory=list)


class ExploitThreat(BaseModel):
    id: str
    title: str
    category: str
    severity: Literal["low", "medium", "high", "critical"] = "medium"
    source_doc: Optional[str] = None
    source_file: Optional[str] = None
    summary: str
    attack_vector: str
    miner_goal: str
    mitigation_measure_ids: list[str] = Field(default_factory=list)
    mitigation_status: Literal["blocked", "partial", "theoretical"] = "partial"
    detection_signals: list[str] = Field(default_factory=list)
    residual_risk: str = ""


class ThreatMatrixEntry(BaseModel):
    threat_id: str
    threat_title: str
    severity: str
    mitigation_status: str
    countermeasure_titles: list[str] = Field(default_factory=list)
    detection_signals: list[str] = Field(default_factory=list)


class SecurityResponse(BaseModel):
    fetched_at: int
    whitelist_domains: list[str] = Field(default_factory=list)
    measures: list[SecurityMeasure] = Field(default_factory=list)
    report_error_types: list[str] = Field(default_factory=list)
    review_process: str = ""
    threats: list[ExploitThreat] = Field(default_factory=list)
    threat_matrix: list[ThreatMatrixEntry] = Field(default_factory=list)
    exploit_doc_path: str = ""


class EvalPhasesResponse(BaseModel):
    tournament_id: str
    title: Optional[str] = None
    period: str
    current_eval_phase: Optional[str] = None
    server_active_phase: Optional[str] = None
    has_public_eval: bool = False
    visibility_note: str = ""
    timestamps: dict[str, Optional[int]] = Field(default_factory=dict)
    public_config: Optional[EvalConfigSummary] = None
    private_config: Optional[EvalConfigSummary] = None
    public_leader: Optional[LeaderSummary] = None
    private_leader: Optional[LeaderSummary] = None
    public_leaderboard_total: int = 0
    private_leaderboard_total: int = 0
    private_leaderboard_available: bool = False
    public_leaderboard: list[LeaderboardEntry] = Field(default_factory=list)
    private_leaderboard: list[LeaderboardEntry] = Field(default_factory=list)
    fetched_at: int
