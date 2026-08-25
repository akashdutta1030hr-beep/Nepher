import { useCallback } from "react";
import { Link } from "react-router-dom";
import { Countdown } from "../components/Countdown";
import { PhaseBadge } from "../components/PhaseBadge";
import { Card, Badge } from "../components/ui";
import { POLL_INTERVAL_MS } from "../lib/constants";
import { usePoll } from "../hooks/usePoll";
import { api } from "../lib/api";
import { formatScore } from "../lib/utils";

export function HomePage() {
  const fetchOverview = useCallback(() => api.overview(), []);
  const { data, error, loading } = usePoll(fetchOverview, POLL_INTERVAL_MS);

  if (loading && !data) {
    return <p className="text-gray-400">Loading overview…</p>;
  }
  if (error) {
    return <p className="text-amber-400">Error: {error}</p>;
  }
  if (!data) return null;

  const contestCount = data.tournaments.filter(
    (t) => !["reward", "completed"].includes(t.period),
  ).length;

  return (
    <div className="space-y-8">
      <header>
        <h2 className="text-2xl font-semibold text-gray-100">
          SN49 Mining Command Center
        </h2>
        <p className="mt-1 text-gray-400">
          Live tournaments, deadlines, wallet status, and emissions snapshot.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs text-gray-500">Wallet SN49</p>
          <p className="mt-1 text-lg font-medium">
            {data.wallet.registered_on_sn49 ? (
              <span className="text-accent">Registered UID {data.wallet.uid}</span>
            ) : (
              <span className="text-amber-400">Not registered</span>
            )}
          </p>
          {data.wallet.hotkey_prefix && (
            <p className="mt-1 font-mono text-xs text-gray-500">
              {data.wallet.hotkey_prefix}
            </p>
          )}
        </Card>
        <Card>
          <p className="text-xs text-gray-500">Active contests</p>
          <p className="mt-1 text-2xl font-semibold">{contestCount}</p>
        </Card>
        <Card>
          <p className="text-xs text-gray-500">Reward period</p>
          <p className="mt-1 text-2xl font-semibold">
            {data.emission.reward_tournaments}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-gray-500">Leader slices (1%)</p>
          <p className="mt-1 text-2xl font-semibold">
            {data.emission.non_reward_leaders}
          </p>
        </Card>
      </div>

      <Card>
        <h3 className="font-medium text-gray-200">Emissions</h3>
        <p className="mt-2 text-sm text-gray-400">{data.emission.note}</p>
        <p className="mt-2 text-sm text-gray-500">
          ~99% burns during contest/eval unless a tournament is in reward. Winner
          gets remainder for ~24h after admin approval.
        </p>
      </Card>

      {data.urgent_deadlines.length > 0 && (
        <Card>
          <h3 className="font-medium text-gray-200">Urgent deadlines</h3>
          <ul className="mt-3 space-y-3">
            {data.urgent_deadlines.map((d) => (
              <li
                key={`${d.tournament_id}-${d.deadline_time}`}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-border/50 pb-2 last:border-0"
              >
                <Link
                  to={`/tournaments/${d.tournament_id}`}
                  className="text-accent hover:underline"
                >
                  {d.title ?? d.tournament_id.slice(0, 8)}
                </Link>
                <span className="text-sm text-gray-400">{d.deadline_label}</span>
                <Countdown seconds={d.seconds_remaining} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        <h3 className="font-medium text-gray-200">Tournaments snapshot</h3>
        <ul className="mt-3 divide-y divide-surface-border">
          {data.tournaments.map((t) => (
            <li
              key={t.id}
              className="flex flex-wrap items-center justify-between gap-2 py-3"
            >
              <div>
                <Link
                  to={`/tournaments/${t.id}`}
                  className="font-medium text-gray-100 hover:text-accent"
                >
                  {t.title ?? t.task_name}
                </Link>
                <div className="mt-1 flex flex-wrap gap-2">
                  <PhaseBadge period={t.period} />
                  {t.is_submittable && <Badge variant="accent">submittable</Badge>}
                </div>
              </div>
              <div className="text-right text-sm">
                <p className="font-mono text-accent">{formatScore(t.top_score)}</p>
                <p className="text-gray-500">{t.participants_count ?? "—"} miners</p>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
