"""Aggregate tournament API data for the dashboard."""

import time
from typing import Any, Optional

from nepher_core.api import TournamentAPI
from nepher_core.api.models import Tournament
from miner.window import describe_stage, is_submittable
from validator.state import get_current_period, TournamentPeriod

from dashboard.backend.schemas.models import (
    EmissionSnapshot,
    EvalConfigSummary,
    EvalPhasesResponse,
    LeaderboardEntry,
    LeaderboardResponse,
    LeaderSummary,
    MinerProfile,
    MinerSubmissionBrief,
    MinersResponse,
    OverviewResponse,
    SubmissionEntry,
    SubmissionsResponse,
    TournamentDetail,
    TournamentSummary,
    WalletStatus,
)
from dashboard.backend.services.chain_service import resolve_hotkeys
from dashboard.backend.services.timeline import build_timeline, next_deadline
from dashboard.backend.services.wallet_service import get_wallet_status


PERIOD_LABELS = {
    TournamentPeriod.NO_TOURNAMENT: "no_tournament",
    TournamentPeriod.CONTEST: "contest",
    TournamentPeriod.PUBLIC_EVALUATION: "public_evaluation",
    TournamentPeriod.QUIET_ZONE: "quiet_zone",
    TournamentPeriod.SUBMIT_WINDOW: "submit_window",
    TournamentPeriod.EVALUATION: "evaluation",
    TournamentPeriod.REVIEW: "review",
    TournamentPeriod.REWARD: "reward",
    TournamentPeriod.COMPLETED: "completed",
}


def _prefix(hotkey: Optional[str], length: int = 16) -> Optional[str]:
    if not hotkey:
        return None
    return hotkey[:length] + "…"


def _eval_summary(cfg: Optional[dict[str, Any]]) -> Optional[EvalConfigSummary]:
    if not cfg:
        return None
    return EvalConfigSummary(
        task_name=cfg.get("task_name"),
        task_module=cfg.get("task_module"),
        task_type=cfg.get("task_type"),
        scoring_version=cfg.get("scoring_version"),
        env_scenes=cfg.get("env_scenes") or [],
        num_envs=cfg.get("num_envs"),
        num_episodes=cfg.get("num_episodes"),
        max_episode_steps=cfg.get("max_episode_steps"),
        max_episode_time_s=cfg.get("max_episode_time_s"),
    )


def _parse_public_eval_yaml(yaml_text: Optional[str]) -> Optional[dict[str, Any]]:
    if not yaml_text:
        return None
    import yaml

    return yaml.safe_load(yaml_text)


def _parse_submission_entry(e: dict[str, Any], index: int) -> SubmissionEntry:
    hk = e.get("miner_hotkey") or e.get("hotkey")
    completed = e.get("completed_evaluations")
    failed = e.get("failed_evaluations")
    if isinstance(completed, list):
        completed = len(completed)
    if isinstance(failed, list):
        failed = len(failed)
    return SubmissionEntry(
        rank=e.get("rank") or index + 1,
        agent_id=e.get("agent_id"),
        miner_hotkey=hk,
        aggregated_score=e.get("aggregated_score") or e.get("score"),
        num_evaluations=e.get("num_evaluations") or e.get("evaluation_count"),
        completed_evaluations=completed,
        failed_evaluations=failed,
        file_size=e.get("file_size"),
        uploaded_at=e.get("uploaded_at"),
        created_at=e.get("created_at"),
        updated_at=e.get("updated_at"),
    )


async def _enrich_submissions(
    entries: list[SubmissionEntry],
) -> tuple[list[SubmissionEntry], bool]:
    hotkeys = [e.miner_hotkey for e in entries if e.miner_hotkey]
    if not hotkeys:
        return entries, False
    try:
        chain_map = await resolve_hotkeys(hotkeys)
        enriched = []
        for e in entries:
            if e.miner_hotkey and e.miner_hotkey in chain_map:
                coldkey, uid = chain_map[e.miner_hotkey]
                enriched.append(
                    e.model_copy(update={"miner_coldkey": coldkey, "uid": uid})
                )
            else:
                enriched.append(e)
        return enriched, True
    except Exception:
        return entries, False


class TournamentService:
    def __init__(self, api: TournamentAPI, wallet_status: Optional[WalletStatus] = None):
        self.api = api
        self._wallet_status = wallet_status

    async def check_api_reachable(self) -> bool:
        try:
            await self.api.get_active_tournaments(subnet=True)
            return True
        except Exception:
            return False

    async def list_summaries(self) -> list[TournamentSummary]:
        tournaments = await self.api.get_active_tournaments(subnet=True)
        summaries = []
        for t in tournaments:
            raw = await self.api.get_tournament_raw(str(t.id))
            summaries.append(await self._to_summary(t, raw))
        return summaries

    async def get_detail(self, tournament_id: str) -> TournamentDetail:
        raw = await self.api.get_tournament_raw(tournament_id)
        t = Tournament(**raw)
        summary = await self._to_summary(t, raw)
        public_yaml = raw.get("public_eval_config_yaml")
        public_cfg = _parse_public_eval_yaml(public_yaml) or raw.get("eval_config")
        private_cfg = raw.get("eval_config")

        private_leader = None
        try:
            pl = await self.api.get_preliminary_leader(tournament_id, phase="private")
            if pl.leader_hotkey:
                private_leader = LeaderSummary(
                    hotkey_prefix=_prefix(pl.leader_hotkey),
                    score=pl.leader_score,
                    phase="private",
                )
        except Exception:
            pass

        return TournamentDetail(
            **summary.model_dump(),
            subtitle=raw.get("subtitle"),
            overview=raw.get("overview"),
            description=raw.get("description"),
            evaluation_description=raw.get("evaluation_description"),
            rules=raw.get("rules"),
            eval_gh=raw.get("eval_gh"),
            statistics=raw.get("statistics") or {},
            winner_approved=raw.get("winner_approved", False),
            winner_hotkey_prefix=_prefix(raw.get("winner_hotkey")),
            winner_score=raw.get("winner_score"),
            private_leader=private_leader,
            public_eval_config=_eval_summary(public_cfg),
            private_eval_config=_eval_summary(private_cfg),
            timestamps={
                "contest_start_time": raw.get("contest_start_time"),
                "submit_window_start_time": raw.get("submit_window_start_time"),
                "public_eval_end_time": raw.get("public_eval_end_time"),
                "contest_end_time": raw.get("contest_end_time"),
                "evaluation_start_time": raw.get("evaluation_start_time"),
                "evaluation_end_time": raw.get("evaluation_end_time"),
                "reward_start_time": raw.get("reward_start_time"),
                "reward_end_time": raw.get("reward_end_time"),
            },
        )

    async def get_leaderboard(
        self,
        tournament_id: str,
        phase: str = "public",
        limit: int = 20,
        offset: int = 0,
    ) -> LeaderboardResponse:
        data = await self.api.get_leaderboard(
            tournament_id, phase=phase, limit=limit, offset=offset
        )
        entries_raw = data.get("entries", data.get("leaderboard", []))
        if not isinstance(entries_raw, list):
            entries_raw = []
        entries = []
        for i, e in enumerate(entries_raw):
            if not isinstance(e, dict):
                continue
            hk = e.get("miner_hotkey") or e.get("hotkey")
            entries.append(
                LeaderboardEntry(
                    rank=e.get("rank") or i + 1,
                    miner_hotkey_prefix=_prefix(hk),
                    aggregated_score=e.get("aggregated_score") or e.get("score"),
                    evaluation_count=(
                        e.get("num_evaluations")
                        or e.get("evaluation_count")
                        or e.get("n_evals")
                    ),
                )
            )
        return LeaderboardResponse(
            tournament_id=tournament_id,
            phase=phase,
            total=int(data.get("total", len(entries))),
            entries=entries,
            fetched_at=int(time.time()),
        )

    async def get_submissions(
        self,
        tournament_id: str,
        phase: str = "public",
        limit: int = 50,
        offset: int = 0,
        include_chain: bool = True,
    ) -> SubmissionsResponse:
        data = await self.api.get_leaderboard(
            tournament_id, phase=phase, limit=limit, offset=offset
        )
        entries_raw = data.get("entries", data.get("leaderboard", []))
        if not isinstance(entries_raw, list):
            entries_raw = []
        entries = [
            _parse_submission_entry(e, i)
            for i, e in enumerate(entries_raw)
            if isinstance(e, dict)
        ]
        chain_enriched = False
        if include_chain and entries:
            entries, chain_enriched = await _enrich_submissions(entries)
        return SubmissionsResponse(
            tournament_id=tournament_id,
            phase=phase,
            total=int(data.get("total", len(entries))),
            limit=limit,
            offset=offset,
            entries=entries,
            chain_enriched=chain_enriched,
            fetched_at=int(time.time()),
        )

    async def get_miners(
        self,
        tournament_id: str,
        phase: str = "public",
        include_chain: bool = True,
    ) -> MinersResponse:
        data = await self.api.get_leaderboard(
            tournament_id, phase=phase, limit=500, offset=0
        )
        entries_raw = data.get("entries", data.get("leaderboard", []))
        if not isinstance(entries_raw, list):
            entries_raw = []
        submissions = [
            _parse_submission_entry(e, i)
            for i, e in enumerate(entries_raw)
            if isinstance(e, dict)
        ]
        chain_enriched = False
        if include_chain and submissions:
            submissions, chain_enriched = await _enrich_submissions(submissions)

        by_hotkey: dict[str, MinerProfile] = {}
        for s in submissions:
            if not s.miner_hotkey:
                continue
            brief = MinerSubmissionBrief(
                agent_id=s.agent_id,
                rank=s.rank,
                aggregated_score=s.aggregated_score,
                uploaded_at=s.uploaded_at,
                file_size=s.file_size,
            )
            if s.miner_hotkey not in by_hotkey:
                by_hotkey[s.miner_hotkey] = MinerProfile(
                    miner_hotkey=s.miner_hotkey,
                    miner_coldkey=s.miner_coldkey,
                    uid=s.uid,
                    submission_count=0,
                    best_score=s.aggregated_score,
                    best_rank=s.rank,
                    total_evaluations=0,
                    submissions=[],
                )
            profile = by_hotkey[s.miner_hotkey]
            profile.submission_count += 1
            profile.submissions.append(brief)
            evals = s.num_evaluations or 0
            profile.total_evaluations += evals
            if s.miner_coldkey and not profile.miner_coldkey:
                profile.miner_coldkey = s.miner_coldkey
            if s.uid is not None and profile.uid is None:
                profile.uid = s.uid
            if s.aggregated_score is not None:
                if profile.best_score is None or s.aggregated_score > profile.best_score:
                    profile.best_score = s.aggregated_score
                    profile.best_rank = s.rank

        miners = sorted(
            by_hotkey.values(),
            key=lambda m: (m.best_score is None, -(m.best_score or 0)),
        )
        return MinersResponse(
            tournament_id=tournament_id,
            phase=phase,
            total_miners=len(miners),
            total_submissions=len(submissions),
            miners=miners,
            chain_enriched=chain_enriched,
            fetched_at=int(time.time()),
        )

    async def get_overview(self) -> OverviewResponse:
        now = int(time.time())
        wallet = self._wallet_status or WalletStatus(configured=False)
        summaries = await self.list_summaries()

        reward_count = sum(1 for s in summaries if s.period == "reward")
        leader_count = sum(
            1
            for s in summaries
            if s.period not in ("reward", "completed", "no_tournament")
            and s.public_leader is not None
        )

        urgent = []
        for s in summaries:
            if s.next_deadline_time and s.next_deadline_time > now:
                urgent.append(
                    {
                        "tournament_id": s.id,
                        "title": s.title or s.task_name,
                        "deadline_time": s.next_deadline_time,
                        "deadline_label": s.next_deadline_label,
                        "seconds_remaining": s.next_deadline_time - now,
                    }
                )
        urgent.sort(key=lambda x: x["seconds_remaining"])

        return OverviewResponse(
            fetched_at=now,
            wallet=wallet,
            emission=EmissionSnapshot(
                non_reward_leaders=leader_count,
                reward_tournaments=reward_count,
                note=(
                    "~1% per non-reward leader; remainder to reward winner or burn on UID 0"
                ),
            ),
            tournaments=summaries,
            urgent_deadlines=urgent[:10],
        )

    async def get_eval_phases(self, tournament_id: str) -> EvalPhasesResponse:
        raw = await self.api.get_tournament_raw(tournament_id)
        t = Tournament(**raw)
        summary = await self._to_summary(t, raw)
        public_yaml = raw.get("public_eval_config_yaml")
        public_cfg = _parse_public_eval_yaml(public_yaml) or raw.get("eval_config")
        private_cfg = raw.get("eval_config")

        public_leader = None
        private_leader = None
        try:
            pl = await self.api.get_preliminary_leader(tournament_id, phase="public")
            if pl.leader_hotkey:
                public_leader = LeaderSummary(
                    hotkey_prefix=_prefix(pl.leader_hotkey),
                    score=pl.leader_score,
                    phase="public",
                )
        except Exception:
            pass
        try:
            pl = await self.api.get_preliminary_leader(tournament_id, phase="private")
            if pl.leader_hotkey:
                private_leader = LeaderSummary(
                    hotkey_prefix=_prefix(pl.leader_hotkey),
                    score=pl.leader_score,
                    phase="private",
                )
        except Exception:
            pass

        pub_lb = await self.get_leaderboard(tournament_id, phase="public", limit=20)
        priv_lb_data = await self.api.get_leaderboard(
            tournament_id, phase="private", limit=20
        )
        priv_entries_raw = priv_lb_data.get("entries", [])
        priv_entries = []
        for i, e in enumerate(priv_entries_raw if isinstance(priv_entries_raw, list) else []):
            if not isinstance(e, dict):
                continue
            hk = e.get("miner_hotkey") or e.get("hotkey")
            priv_entries.append(
                LeaderboardEntry(
                    rank=e.get("rank") or i + 1,
                    miner_hotkey_prefix=_prefix(hk),
                    aggregated_score=e.get("aggregated_score") or e.get("score"),
                    evaluation_count=e.get("num_evaluations"),
                )
            )
        priv_total = int(priv_lb_data.get("total", len(priv_entries)))
        available_phases = priv_lb_data.get("available_phases") or []
        priv_available = "private" in available_phases or priv_total > 0

        server_phase = None
        try:
            server_phase, _ = await self.api.get_active_eval_config(tournament_id)
        except Exception:
            pass

        period = summary.period
        if period in ("quiet_zone", "evaluation", "review", "reward", "completed"):
            visibility = (
                "Private eval scenes are hidden EnvHub environments — different env_id "
                "from public eval. Leaderboard below reflects private-phase scores when available."
            )
        elif period == "public_evaluation":
            visibility = (
                "Tournament is in public evaluation. Private leaderboard is empty until "
                "quiet zone ends and private eval starts (~1h after public_eval_end). "
                "Private config shows hidden scene IDs validators will use."
            )
        else:
            visibility = "Eval phase information for this tournament period."

        return EvalPhasesResponse(
            tournament_id=tournament_id,
            title=summary.title or summary.task_name,
            period=period,
            current_eval_phase=raw.get("current_eval_phase") or t.current_eval_phase,
            server_active_phase=server_phase,
            has_public_eval=t.has_public_eval,
            visibility_note=visibility,
            timestamps={
                "public_eval_end_time": raw.get("public_eval_end_time"),
                "contest_end_time": raw.get("contest_end_time"),
                "evaluation_start_time": raw.get("evaluation_start_time"),
                "evaluation_end_time": raw.get("evaluation_end_time"),
            },
            public_config=_eval_summary(public_cfg),
            private_config=_eval_summary(private_cfg),
            public_leader=public_leader,
            private_leader=private_leader,
            public_leaderboard_total=pub_lb.total,
            private_leaderboard_total=priv_total,
            private_leaderboard_available=priv_available,
            public_leaderboard=pub_lb.entries,
            private_leaderboard=priv_entries,
            fetched_at=int(time.time()),
        )

    async def _to_summary(self, t: Tournament, raw: dict[str, Any]) -> TournamentSummary:
        period = get_current_period(t)
        period_str = PERIOD_LABELS.get(period, period.value)
        stats = raw.get("statistics") or {}
        nd_time, nd_label = next_deadline(raw)

        public_leader = None
        try:
            pl = await self.api.get_preliminary_leader(str(t.id), phase="public")
            if pl.leader_hotkey:
                public_leader = LeaderSummary(
                    hotkey_prefix=_prefix(pl.leader_hotkey),
                    score=pl.leader_score,
                    phase="public",
                )
        except Exception:
            pass

        return TournamentSummary(
            id=str(t.id),
            title=raw.get("title"),
            task_name=raw.get("task_name") or t.task_name,
            tournament_version=raw.get("tournament_version"),
            stage=raw.get("stage"),
            period=period_str,
            describe_stage=describe_stage(t),
            is_submittable=is_submittable(t),
            has_public_eval=t.has_public_eval,
            difficulty=raw.get("difficulty"),
            is_featured=raw.get("is_featured", False),
            task_gh=raw.get("task_gh"),
            next_deadline_time=nd_time,
            next_deadline_label=nd_label,
            top_score=stats.get("top_score"),
            score_phase=stats.get("score_phase"),
            participants_count=stats.get("participants_count"),
            agents_count=stats.get("agents_count"),
            public_leader=public_leader,
            timeline=build_timeline(raw),
        )
