import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { EvalPhasesPanel } from "../components/EvalPhasesPanel";
import { RefreshBar } from "../components/RefreshBar";
import { Card, PageHeader } from "../components/ui";
import { usePoll } from "../hooks/usePoll";
import { api } from "../lib/api";
import { POLL_INTERVAL_MS } from "../lib/constants";
import type { TournamentSummary } from "../lib/types";

export function PrivateEvalPage() {
  const fetchTournaments = useCallback(() => api.tournaments(), []);
  const { data: tournaments, loading: tLoading } = usePoll(
    fetchTournaments,
    POLL_INTERVAL_MS,
  );
  const [selectedId, setSelectedId] = useState("");

  useEffect(() => {
    if (!selectedId && tournaments?.length) {
      const featured = tournaments.find((t) => t.is_featured) ?? tournaments[0];
      setSelectedId(featured.id);
    }
  }, [tournaments, selectedId]);

  const fetchEval = useCallback(() => {
    if (!selectedId) {
      return Promise.reject(new Error("Select a tournament"));
    }
    return api.evalPhases(selectedId);
  }, [selectedId]);

  const {
    data: evalData,
    error,
    loading,
    refresh,
    fetchedAt,
  } = usePoll(fetchEval, POLL_INTERVAL_MS);

  const selected = tournaments?.find((t) => t.id === selectedId);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Private evaluation"
        subtitle="Compare public vs private eval configs, hidden scene IDs, schedule timestamps, and private leaderboard status. Private scores are decisive for the tournament winner."
      >
        <RefreshBar fetchedAt={fetchedAt} loading={loading} onRefresh={refresh} />
      </PageHeader>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/security"
          className="rounded-lg border border-surface-border px-3 py-2 text-sm text-accent hover:border-accent/40"
        >
          Anti-cheat & sandbox →
        </Link>
        <Link
          to="/learn"
          className="rounded-lg border border-surface-border px-3 py-2 text-sm text-gray-300 hover:border-accent/40"
        >
          Learn guides →
        </Link>
      </div>

      <Card>
        <label className="text-xs uppercase tracking-wider text-gray-500">
          Tournament
        </label>
        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="mt-2 w-full rounded-lg border border-surface-border bg-black/30 px-3 py-2.5 text-sm text-gray-200 focus:border-accent/50 focus:outline-none"
        >
          {(tournaments ?? []).map((t: TournamentSummary) => (
            <option key={t.id} value={t.id}>
              {t.title ?? t.task_name} — {t.period}
            </option>
          ))}
        </select>
        {selected && (
          <p className="mt-2 text-xs text-gray-500">
            {selected.describe_stage} ·{" "}
            <Link to={`/tournaments/${selected.id}`} className="text-accent hover:underline">
              Tournament detail
            </Link>
          </p>
        )}
      </Card>

      {tLoading && !tournaments && (
        <p className="text-gray-400">Loading tournaments…</p>
      )}
      {error && <p className="text-amber-400">{error}</p>}
      {evalData && <EvalPhasesPanel data={evalData} />}
    </div>
  );
}
