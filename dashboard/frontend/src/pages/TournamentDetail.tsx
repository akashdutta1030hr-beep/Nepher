import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { EvalPhasesPanel } from "../components/EvalPhasesPanel";
import { LeaderboardTable } from "../components/LeaderboardTable";
import { MinersExplorer } from "../components/MinersExplorer";
import { PhaseBadge } from "../components/PhaseBadge";
import { Timeline } from "../components/Timeline";
import { Card, Badge } from "../components/ui";
import { POLL_INTERVAL_MS } from "../lib/constants";
import { api } from "../lib/api";
import type { EvalPhasesResponse, LeaderboardResponse, TournamentDetail } from "../lib/types";
import { formatScore, formatTs } from "../lib/utils";

export function TournamentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [detail, setDetail] = useState<TournamentDetail | null>(null);
  const [lbPublic, setLbPublic] = useState<LeaderboardResponse | null>(null);
  const [lbPrivate, setLbPrivate] = useState<LeaderboardResponse | null>(null);
  const [tab, setTab] = useState<
    "overview" | "leaderboard" | "submissions" | "miners" | "eval" | "task"
  >("overview");
  const [evalPhases, setEvalPhases] = useState<EvalPhasesResponse | null>(null);

  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!id) return;
    setError(null);
    api
      .tournament(id)
      .then(setDetail)
      .catch((e: Error) => setError(e.message));
    api.leaderboard(id, "public").then(setLbPublic).catch(() => setLbPublic(null));
    api.leaderboard(id, "private").then(setLbPrivate).catch(() => setLbPrivate(null));
    api.evalPhases(id).then(setEvalPhases).catch(() => setEvalPhases(null));
  }, [id]);

  useEffect(() => {
    load();
    const interval = setInterval(load, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [load]);

  if (!id) return <p>Missing tournament id</p>;
  if (error) return <p className="text-amber-400">Error: {error}</p>;
  if (!detail) return <p className="text-gray-400">Loading…</p>;

  const tabs = [
    { id: "overview" as const, label: "Overview" },
    { id: "leaderboard" as const, label: "Leaderboard" },
    { id: "submissions" as const, label: "Submissions" },
    { id: "miners" as const, label: "Miners" },
    { id: "eval" as const, label: "Private eval" },
    { id: "task" as const, label: "Task info" },
  ];

  return (
    <div className="space-y-6">
      <Link to="/tournaments" className="text-sm text-accent hover:underline">
        ← Tournaments
      </Link>
      <header>
        <h2 className="text-2xl font-semibold">{detail.title ?? detail.task_name}</h2>
        {detail.subtitle && (
          <p className="mt-1 text-gray-400">{detail.subtitle}</p>
        )}
        <div className="mt-2 flex flex-wrap gap-2">
          <PhaseBadge period={detail.period} />
          {detail.is_submittable && <Badge variant="accent">submittable</Badge>}
          {detail.is_featured && <Badge variant="muted">featured</Badge>}
        </div>
      </header>

      <Card>
        <h3 className="font-medium text-gray-200">Timeline</h3>
        <div className="mt-4">
          <Timeline blocks={detail.timeline} />
        </div>
      </Card>

      <div className="flex gap-2 border-b border-surface-border">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm ${
              tab === t.id
                ? "border-b-2 border-accent text-accent"
                : "text-gray-400 hover:text-gray-200"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <h3 className="font-medium">Statistics</h3>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-gray-500">Top score</dt>
                <dd className="font-mono text-accent">
                  {formatScore(detail.top_score)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">Participants</dt>
                <dd>{detail.participants_count ?? "—"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">Agents</dt>
                <dd>{detail.agents_count ?? "—"}</dd>
              </div>
            </dl>
            {detail.winner_approved && (
              <p className="mt-4 text-sm text-accent">
                Winner {detail.winner_hotkey_prefix} score{" "}
                {formatScore(detail.winner_score)}
              </p>
            )}
          </Card>
          <Card>
            <h3 className="font-medium">Deadlines</h3>
            <ul className="mt-3 space-y-1 font-mono text-xs text-gray-400">
              {Object.entries(detail.timestamps).map(([k, v]) => (
                <li key={k}>
                  {k}: {formatTs(v)}
                </li>
              ))}
            </ul>
          </Card>
          {detail.task_gh && (
            <Card className="lg:col-span-2">
              <a
                href={detail.task_gh}
                target="_blank"
                rel="noreferrer"
                className="text-accent hover:underline"
              >
                Task repository →
              </a>
            </Card>
          )}
        </div>
      )}

      {tab === "leaderboard" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <h3 className="font-medium">Public</h3>
            <div className="mt-3">
              <LeaderboardTable entries={lbPublic?.entries ?? []} />
            </div>
          </Card>
          <Card>
            <h3 className="font-medium">Private</h3>
            <div className="mt-3">
              <LeaderboardTable entries={lbPrivate?.entries ?? []} />
            </div>
          </Card>
        </div>
      )}

      {tab === "submissions" && (
        <MinersExplorer
          tournamentId={id}
          tournamentTitle={detail.title ?? detail.task_name}
          defaultView="submissions"
        />
      )}

      {tab === "miners" && (
        <MinersExplorer
          tournamentId={id}
          tournamentTitle={detail.title ?? detail.task_name}
          defaultView="miners"
        />
      )}

      {tab === "eval" && (
        evalPhases ? (
          <EvalPhasesPanel data={evalPhases} />
        ) : (
          <Card><p className="text-gray-500">Loading eval phase data…</p></Card>
        )
      )}

      {tab === "task" && (
        <div className="space-y-4">
          {detail.overview && (
            <Card>
              <h3 className="font-medium">Overview</h3>
              <p className="mt-2 text-sm text-gray-400">{detail.overview}</p>
            </Card>
          )}
          {detail.evaluation_description && (
            <Card>
              <h3 className="font-medium">Evaluation</h3>
              <p className="mt-2 text-sm text-gray-400 whitespace-pre-wrap">
                {detail.evaluation_description}
              </p>
            </Card>
          )}
          {detail.rules && (
            <Card>
              <h3 className="font-medium">Rules</h3>
              <p className="mt-2 text-sm text-gray-400 whitespace-pre-wrap">
                {detail.rules}
              </p>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
