import { useCallback, useEffect, useMemo, useState } from "react";
import { CopyButton } from "./CopyButton";
import { Badge, Button, Card } from "./ui";
import { POLL_INTERVAL_MS } from "../lib/constants";
import { api } from "../lib/api";
import type {
  MinerProfile,
  MinersResponse,
  SubmissionEntry,
  SubmissionsResponse,
} from "../lib/types";
import {
  formatBytes,
  formatScore,
  shortenId,
} from "../lib/utils";

type Phase = "public" | "private";
type View = "submissions" | "miners";

function exportCsv(filename: string, rows: string[][]) {
  const csv = rows
    .map((row) =>
      row
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(","),
    )
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function KeyCell({ label, value }: { label: string; value?: string }) {
  if (!value) return <span className="text-gray-500">—</span>;
  return (
    <div className="group flex items-start gap-1">
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-wide text-gray-500">{label}</p>
        <p className="font-mono text-xs text-gray-200 break-all">{value}</p>
      </div>
      <CopyButton value={value} label="⧉" className="shrink-0 opacity-60 group-hover:opacity-100" />
    </div>
  );
}

export function MinersExplorer({
  tournamentId,
  tournamentTitle,
  defaultView = "submissions",
}: {
  tournamentId: string;
  tournamentTitle?: string;
  defaultView?: View;
}) {
  const [phase, setPhase] = useState<Phase>("public");
  const [view, setView] = useState<View>(defaultView);
  const [includeChain, setIncludeChain] = useState(true);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionsResponse | null>(null);
  const [miners, setMiners] = useState<MinersResponse | null>(null);
  const [page, setPage] = useState(0);
  const pageSize = 50;

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    const offset = page * pageSize;
    const tasks: Promise<void>[] = [];

    if (view === "submissions") {
      tasks.push(
        api
          .submissions(tournamentId, phase, pageSize, offset, includeChain)
          .then(setSubmissions)
          .catch((e: Error) => setError(e.message)),
      );
    } else {
      tasks.push(
        api
          .miners(tournamentId, phase, includeChain)
          .then(setMiners)
          .catch((e: Error) => setError(e.message)),
      );
    }

    Promise.all(tasks).finally(() => setLoading(false));
  }, [tournamentId, phase, view, includeChain, page]);

  useEffect(() => {
    load();
    const interval = setInterval(load, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [load]);

  useEffect(() => {
    setPage(0);
  }, [phase, view, tournamentId, includeChain]);

  const filteredSubmissions = useMemo(() => {
    const entries = submissions?.entries ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((e) =>
      [e.miner_hotkey, e.miner_coldkey, e.agent_id, String(e.uid ?? "")]
        .filter(Boolean)
        .some((s) => s!.toLowerCase().includes(q)),
    );
  }, [submissions, search]);

  const filteredMiners = useMemo(() => {
    const list = miners?.miners ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter((m) =>
      [m.miner_hotkey, m.miner_coldkey, String(m.uid ?? "")]
        .filter(Boolean)
        .some((s) => s!.toLowerCase().includes(q)),
    );
  }, [miners, search]);

  const stats = view === "submissions"
    ? {
        primary: submissions?.total ?? 0,
        primaryLabel: "Submissions",
        secondary: submissions?.entries.filter((e) => e.miner_coldkey).length ?? 0,
        secondaryLabel: "With coldkey",
        chain: submissions?.chain_enriched,
      }
    : {
        primary: miners?.total_miners ?? 0,
        primaryLabel: "Miners",
        secondary: miners?.total_submissions ?? 0,
        secondaryLabel: "Submissions",
        chain: miners?.chain_enriched,
      };

  const handleExport = () => {
    if (view === "submissions") {
      const rows: string[][] = [
        [
          "rank",
          "agent_id",
          "miner_hotkey",
          "miner_coldkey",
          "uid",
          "score",
          "evaluations",
          "file_size",
          "uploaded_at",
        ],
      ];
      for (const e of filteredSubmissions) {
        rows.push([
          String(e.rank ?? ""),
          e.agent_id ?? "",
          e.miner_hotkey ?? "",
          e.miner_coldkey ?? "",
          String(e.uid ?? ""),
          String(e.aggregated_score ?? ""),
          String(e.num_evaluations ?? ""),
          String(e.file_size ?? ""),
          e.uploaded_at ?? "",
        ]);
      }
      exportCsv(`submissions-${tournamentId}-${phase}.csv`, rows);
    } else {
      const rows: string[][] = [
        [
          "miner_hotkey",
          "miner_coldkey",
          "uid",
          "submissions",
          "best_score",
          "best_rank",
          "total_evaluations",
        ],
      ];
      for (const m of filteredMiners) {
        rows.push([
          m.miner_hotkey,
          m.miner_coldkey ?? "",
          String(m.uid ?? ""),
          String(m.submission_count),
          String(m.best_score ?? ""),
          String(m.best_rank ?? ""),
          String(m.total_evaluations),
        ]);
      }
      exportCsv(`miners-${tournamentId}-${phase}.csv`, rows);
    }
  };

  const totalPages =
    view === "submissions" && submissions
      ? Math.max(1, Math.ceil(submissions.total / pageSize))
      : 1;

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-100">
            Miners & submissions
          </h2>
          {tournamentTitle && (
            <p className="mt-1 text-sm text-gray-400">{tournamentTitle}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant={phase === "public" ? "accent" : "outline"} size="sm" onClick={() => setPhase("public")}>
            Public eval
          </Button>
          <Button variant={phase === "private" ? "accent" : "outline"} size="sm" onClick={() => setPhase("private")}>
            Private eval
          </Button>
          <span className="mx-1 hidden h-6 w-px bg-surface-border sm:block" />
          <Button variant={view === "submissions" ? "accent" : "outline"} size="sm" onClick={() => setView("submissions")}>
            All submissions
          </Button>
          <Button variant={view === "miners" ? "accent" : "outline"} size="sm" onClick={() => setView("miners")}>
            By miner
          </Button>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="border-accent/20 bg-accent/5">
          <p className="text-xs text-gray-500">{stats.primaryLabel}</p>
          <p className="text-2xl font-semibold text-accent">{stats.primary}</p>
        </Card>
        <Card>
          <p className="text-xs text-gray-500">{stats.secondaryLabel}</p>
          <p className="text-2xl font-semibold text-gray-100">{stats.secondary}</p>
        </Card>
        <Card>
          <p className="text-xs text-gray-500">Chain data</p>
          <p className="mt-1 flex items-center gap-2">
            {stats.chain ? (
              <Badge variant="accent">Coldkeys linked</Badge>
            ) : includeChain ? (
              <Badge variant="warn">Resolving…</Badge>
            ) : (
              <Badge variant="muted">Skipped</Badge>
            )}
          </p>
        </Card>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <input
          type="search"
          placeholder="Search hotkey, coldkey, agent id, uid…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-md border border-surface-border bg-surface-card px-3 py-2 text-sm text-gray-200 placeholder:text-gray-500 focus:border-accent/50 focus:outline-none lg:max-w-md"
        />
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            {loading ? "Loading…" : "Refresh"}
          </Button>
          <Button
            variant={includeChain ? "accent" : "outline"}
            size="sm"
            onClick={() => setIncludeChain((v) => !v)}
          >
            {includeChain ? "Chain: on" : "Chain: off"}
          </Button>
          <Button variant="outline" size="sm" onClick={handleExport}>
            Export CSV
          </Button>
        </div>
      </div>

      {error && <p className="text-sm text-amber-400">{error}</p>}

      {view === "submissions" ? (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-surface-border bg-black/20 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Hotkey</th>
                  <th className="px-4 py-3">Coldkey</th>
                  <th className="px-4 py-3">UID</th>
                  <th className="px-4 py-3">Agent</th>
                  <th className="px-4 py-3">Evals</th>
                  <th className="px-4 py-3">Size</th>
                  <th className="px-4 py-3">Uploaded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {filteredSubmissions.map((e) => (
                  <SubmissionRow key={e.agent_id ?? `${e.rank}-${e.miner_hotkey}`} entry={e} />
                ))}
                {!loading && filteredSubmissions.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-gray-500">
                      No submissions match your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {submissions && submissions.total > pageSize && (
            <div className="flex items-center justify-between border-t border-surface-border px-4 py-3 text-sm">
              <span className="text-gray-500">
                Page {page + 1} of {totalPages} ({submissions.total} total)
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === 0 || loading}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page + 1 >= totalPages || loading}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filteredMiners.map((m) => (
            <MinerCard key={m.miner_hotkey} miner={m} />
          ))}
          {!loading && filteredMiners.length === 0 && (
            <Card className="text-center text-gray-500">No miners match your search.</Card>
          )}
        </div>
      )}
    </div>
  );
}

function SubmissionRow({ entry }: { entry: SubmissionEntry }) {
  return (
    <tr className="hover:bg-white/[0.02]">
      <td className="px-4 py-3 font-mono text-gray-400">{entry.rank ?? "—"}</td>
      <td className="px-4 py-3 font-mono text-accent">{formatScore(entry.aggregated_score)}</td>
      <td className="px-4 py-3 max-w-[200px]">
        <KeyCell label="hotkey" value={entry.miner_hotkey} />
      </td>
      <td className="px-4 py-3 max-w-[200px]">
        <KeyCell label="coldkey" value={entry.miner_coldkey} />
      </td>
      <td className="px-4 py-3 font-mono text-gray-300">{entry.uid ?? "—"}</td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-1">
          <span className="font-mono text-xs text-gray-400">{shortenId(entry.agent_id)}</span>
          {entry.agent_id && <CopyButton value={entry.agent_id} label="⧉" />}
        </div>
      </td>
      <td className="px-4 py-3 text-gray-400">
        {entry.num_evaluations ?? "—"}
        {entry.failed_evaluations ? (
          <span className="text-amber-400"> ({entry.failed_evaluations} fail)</span>
        ) : null}
      </td>
      <td className="px-4 py-3 text-gray-400">{formatBytes(entry.file_size)}</td>
      <td className="px-4 py-3 text-xs text-gray-500">
        {entry.uploaded_at?.replace("T", " ").slice(0, 16) ?? "—"}
      </td>
    </tr>
  );
}

function MinerCard({ miner }: { miner: MinerProfile }) {
  const [open, setOpen] = useState(false);
  return (
    <Card className="transition-colors hover:border-accent/30">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {miner.best_rank != null && (
              <Badge variant="accent">#{miner.best_rank}</Badge>
            )}
            {miner.uid != null && <Badge variant="muted">UID {miner.uid}</Badge>}
            <Badge variant="default">{miner.submission_count} submission(s)</Badge>
          </div>
          <KeyCell label="hotkey" value={miner.miner_hotkey} />
          <KeyCell label="coldkey" value={miner.miner_coldkey} />
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-500">Best score</p>
          <p className="font-mono text-lg text-accent">{formatScore(miner.best_score)}</p>
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <Button variant="ghost" size="sm" onClick={() => setOpen((v) => !v)}>
          {open ? "Hide submissions" : `View ${miner.submissions.length} submission(s)`}
        </Button>
      </div>
      {open && (
        <ul className="mt-3 space-y-2 border-t border-surface-border pt-3 text-xs">
          {miner.submissions.map((s) => (
            <li
              key={s.agent_id ?? String(s.rank)}
              className="flex flex-wrap items-center justify-between gap-2 rounded bg-black/20 px-3 py-2"
            >
              <span className="font-mono text-gray-400">{shortenId(s.agent_id, 10, 6)}</span>
              <span className="font-mono text-accent">{formatScore(s.aggregated_score)}</span>
              <span className="text-gray-500">{formatBytes(s.file_size)}</span>
              <span className="text-gray-500">
                {s.uploaded_at?.replace("T", " ").slice(0, 16) ?? "—"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
