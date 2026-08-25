import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { PhaseBadge } from "../components/PhaseBadge";
import { Card } from "../components/ui";
import { POLL_INTERVAL_MS } from "../lib/constants";
import { usePoll } from "../hooks/usePoll";
import { api } from "../lib/api";
import { formatCountdown, formatScore } from "../lib/utils";

export function TournamentsPage() {
  const fetchTournaments = useCallback(() => api.tournaments(), []);
  const { data, error, loading } = usePoll(fetchTournaments, POLL_INTERVAL_MS);
  const [filter, setFilter] = useState<string>("all");

  const filtered = useMemo(() => {
    if (!data) return [];
    if (filter === "all") return data;
    if (filter === "submittable") return data.filter((t) => t.is_submittable);
    return data.filter((t) => t.period === filter);
  }, [data, filter]);

  if (loading && !data) {
    return <p className="text-gray-400">Loading tournaments…</p>;
  }
  if (error) return <p className="text-amber-400">Error: {error}</p>;

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-2xl font-semibold">Tournaments</h2>
        <p className="text-gray-400">All active SN49 tournaments with live phase data.</p>
      </header>

      <div className="flex flex-wrap gap-2">
        {["all", "submittable", "contest", "reward", "evaluation"].map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-md px-3 py-1 text-sm ${
              filter === f
                ? "bg-accent/20 text-accent"
                : "bg-surface-card text-gray-400 hover:text-gray-200"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {filtered.map((t) => (
          <Card key={t.id} className="hover:border-accent/30 transition-colors">
            <Link to={`/tournaments/${t.id}`}>
              <div className="flex justify-between gap-4">
                <div>
                  <h3 className="font-medium text-gray-100">
                    {t.title ?? t.task_name}
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <PhaseBadge period={t.period} />
                    {t.difficulty && (
                      <span className="text-xs text-gray-500">{t.difficulty}</span>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-mono text-lg text-accent">
                    {formatScore(t.top_score)}
                  </p>
                  <p className="text-xs text-gray-500">{t.score_phase ?? "—"}</p>
                </div>
              </div>
              {t.next_deadline_time && (
                <p className="mt-3 text-sm text-gray-400">
                  {t.next_deadline_label}:{" "}
                  {formatCountdown(t.next_deadline_time - Math.floor(Date.now() / 1000))}
                </p>
              )}
            </Link>
          </Card>
        ))}
      </div>
    </div>
  );
}
