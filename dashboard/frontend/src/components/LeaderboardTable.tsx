import type { LeaderboardEntry } from "../lib/types";
import { formatScore } from "../lib/utils";

export function LeaderboardTable({ entries }: { entries: LeaderboardEntry[] }) {
  if (!entries.length) {
    return (
      <p className="text-sm text-gray-500">No leaderboard entries available.</p>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-surface-border text-gray-400">
            <th className="pb-2 pr-4">Rank</th>
            <th className="pb-2 pr-4">Hotkey</th>
            <th className="pb-2 pr-4">Score</th>
            <th className="pb-2">Evals</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((e, i) => (
            <tr key={i} className="border-b border-surface-border/50">
              <td className="py-2 pr-4 font-mono">{e.rank ?? i + 1}</td>
              <td className="py-2 pr-4 font-mono text-gray-300">
                {e.miner_hotkey_prefix ?? "—"}
              </td>
              <td className="py-2 pr-4 font-mono text-accent">
                {formatScore(e.aggregated_score)}
              </td>
              <td className="py-2 text-gray-400">{e.evaluation_count ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
