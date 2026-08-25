export interface TimelineBlock {
  id: string;
  label: string;
  start_time: number | null;
  end_time: number | null;
  status: "past" | "active" | "upcoming" | "skipped";
  description?: string;
  highlight?: boolean;
}

export interface LeaderSummary {
  hotkey_prefix?: string;
  score?: number;
  phase: string;
}

export interface TournamentSummary {
  id: string;
  title?: string;
  task_name?: string;
  tournament_version?: number;
  stage?: string;
  period: string;
  describe_stage: string;
  is_submittable: boolean;
  has_public_eval: boolean;
  difficulty?: string;
  is_featured: boolean;
  task_gh?: string;
  next_deadline_time?: number;
  next_deadline_label?: string;
  top_score?: number;
  score_phase?: string;
  participants_count?: number;
  agents_count?: number;
  public_leader?: LeaderSummary;
  timeline: TimelineBlock[];
}

export interface WalletStatus {
  configured: boolean;
  hotkey_prefix?: string;
  uid?: number;
  registered_on_sn49: boolean;
  network: string;
  subnet_uid: number;
  error?: string;
}

export interface OverviewResponse {
  fetched_at: number;
  wallet: WalletStatus;
  emission: {
    non_reward_leaders: number;
    reward_tournaments: number;
    note: string;
  };
  tournaments: TournamentSummary[];
  urgent_deadlines: Array<{
    tournament_id: string;
    title?: string;
    deadline_time: number;
    deadline_label?: string;
    seconds_remaining: number;
  }>;
}

export interface EvalConfigSummary {
  task_name?: string;
  task_module?: string;
  task_type?: string;
  scoring_version?: string;
  env_scenes: Array<{ env_id?: string; scene?: number }>;
  num_envs?: number;
  num_episodes?: number;
  max_episode_steps?: number;
  max_episode_time_s?: number;
}

export interface TournamentDetail extends TournamentSummary {
  subtitle?: string;
  overview?: string;
  description?: string;
  evaluation_description?: string;
  rules?: string;
  eval_gh?: string;
  statistics: Record<string, unknown>;
  winner_approved: boolean;
  winner_hotkey_prefix?: string;
  winner_score?: number;
  private_leader?: LeaderSummary;
  public_eval_config?: EvalConfigSummary;
  private_eval_config?: EvalConfigSummary;
  timestamps: Record<string, number | null>;
}

export interface LeaderboardEntry {
  rank?: number;
  miner_hotkey_prefix?: string;
  aggregated_score?: number;
  evaluation_count?: number;
}

export interface LeaderboardResponse {
  tournament_id: string;
  phase: string;
  total?: number;
  entries: LeaderboardEntry[];
  fetched_at: number;
}

export interface SubmissionEntry {
  rank?: number;
  agent_id?: string;
  miner_hotkey?: string;
  miner_coldkey?: string;
  uid?: number;
  aggregated_score?: number;
  num_evaluations?: number;
  completed_evaluations?: number;
  failed_evaluations?: number;
  file_size?: number;
  uploaded_at?: string;
  created_at?: string;
  updated_at?: string;
}

export interface SubmissionsResponse {
  tournament_id: string;
  phase: string;
  total: number;
  limit: number;
  offset: number;
  entries: SubmissionEntry[];
  chain_enriched: boolean;
  fetched_at: number;
}

export interface MinerSubmissionBrief {
  agent_id?: string;
  rank?: number;
  aggregated_score?: number;
  uploaded_at?: string;
  file_size?: number;
}

export interface MinerProfile {
  miner_hotkey: string;
  miner_coldkey?: string;
  uid?: number;
  submission_count: number;
  best_score?: number;
  best_rank?: number;
  total_evaluations: number;
  submissions: MinerSubmissionBrief[];
}

export interface MinersResponse {
  tournament_id: string;
  phase: string;
  total_miners: number;
  total_submissions: number;
  miners: MinerProfile[];
  chain_enriched: boolean;
  fetched_at: number;
}

export interface GuideSection {
  id: string;
  title: string;
  summary: string;
  content: string;
  bullets: string[];
}

export interface HealthResponse {
  status: string;
  api_key_configured: boolean;
  tournament_api_reachable: boolean;
  fetched_at: number;
}

export interface SecurityMeasure {
  id: string;
  title: string;
  category: string;
  description: string;
  details: string[];
}

export interface ExploitThreat {
  id: string;
  title: string;
  category: string;
  severity: "low" | "medium" | "high" | "critical";
  source_doc?: string;
  source_file?: string;
  summary: string;
  attack_vector: string;
  miner_goal: string;
  mitigation_measure_ids: string[];
  mitigation_status: "blocked" | "partial" | "theoretical";
  detection_signals: string[];
  residual_risk: string;
}

export interface ThreatMatrixEntry {
  threat_id: string;
  threat_title: string;
  severity: string;
  mitigation_status: string;
  countermeasure_titles: string[];
  detection_signals: string[];
}

export interface SecurityResponse {
  fetched_at: number;
  whitelist_domains: string[];
  measures: SecurityMeasure[];
  report_error_types: string[];
  review_process: string;
  threats: ExploitThreat[];
  threat_matrix: ThreatMatrixEntry[];
  exploit_doc_path: string;
}

export interface EvalPhasesResponse {
  tournament_id: string;
  title?: string;
  period: string;
  current_eval_phase?: string;
  server_active_phase?: string;
  has_public_eval: boolean;
  visibility_note: string;
  timestamps: Record<string, number | null>;
  public_config?: EvalConfigSummary;
  private_config?: EvalConfigSummary;
  public_leader?: LeaderSummary;
  private_leader?: LeaderSummary;
  public_leaderboard_total: number;
  private_leaderboard_total: number;
  private_leaderboard_available: boolean;
  public_leaderboard: LeaderboardEntry[];
  private_leaderboard: LeaderboardEntry[];
  fetched_at: number;
}
