import { useCallback, useEffect, useState } from "react";
import { MinersExplorer } from "../components/MinersExplorer";
import { Card } from "../components/ui";
import { api } from "../lib/api";
import type { TournamentSummary } from "../lib/types";

export function MinersPage() {
  const [tournaments, setTournaments] = useState<TournamentSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api
      .tournaments()
      .then((list) => {
        setTournaments(list);
        if (!selectedId && list.length > 0) {
          const featured = list.find((t) => t.is_featured) ?? list[0];
          setSelectedId(featured.id);
        }
      })
      .catch((e: Error) => setError(e.message));
  }, [selectedId]);

  useEffect(() => {
    load();
  }, [load]);

  const selected = tournaments.find((t) => t.id === selectedId);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-gray-100">Miners</h1>
        <p className="mt-1 text-sm text-gray-400">
          Every submission with hotkeys and coldkeys from Finney (SN49).
        </p>
      </header>

      <Card>
        <label className="text-xs uppercase tracking-wide text-gray-500">
          Tournament
        </label>
        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="mt-2 w-full rounded-md border border-surface-border bg-black/30 px-3 py-2 text-sm text-gray-200 focus:border-accent/50 focus:outline-none"
        >
          {tournaments.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title ?? t.task_name} — {t.period}
            </option>
          ))}
        </select>
      </Card>

      {error && <p className="text-amber-400">{error}</p>}

      {selectedId && selected ? (
        <MinersExplorer
          tournamentId={selectedId}
          tournamentTitle={selected.title ?? selected.task_name}
        />
      ) : (
        <Card className="text-gray-500">Select a tournament to explore miners.</Card>
      )}
    </div>
  );
}
