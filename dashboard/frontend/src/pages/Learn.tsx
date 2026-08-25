import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshBar } from "../components/RefreshBar";
import { Badge, Callout, Card, PageHeader } from "../components/ui";
import { EXTERNAL_LINKS } from "../content/guides";
import { usePoll } from "../hooks/usePoll";
import { api } from "../lib/api";
import { POLL_INTERVAL_MS } from "../lib/constants";
import type { GuideSection } from "../lib/types";

const TOPIC_ICONS: Record<string, string> = {
  "miner-role": "◉",
  "task-model-agent": "▣",
  lifecycle: "↻",
  "quiet-zone": "⏸",
  scoring: "◆",
  "scoring-formula": "∑",
  "scoring-failures": "⚠",
  emissions: "◎",
  "anti-cheat-security": "⛊",
  "private-eval-detail": "◐",
};

export function LearnPage() {
  const fetchGuides = useCallback(() => api.guides(), []);
  const { data, error, loading, refresh, fetchedAt } = usePoll(
    fetchGuides,
    POLL_INTERVAL_MS,
  );
  const [search, setSearch] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);

  const sections = data?.sections ?? [];
  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return sections;
    return sections.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.content.toLowerCase().includes(q) ||
        s.bullets.some((b) => b.toLowerCase().includes(q)),
    );
  }, [sections, search]);

  const active =
    sections.find((s) => s.id === activeId) ?? filtered[0] ?? null;

  if (loading && !data) {
    return <p className="text-gray-400">Loading guides…</p>;
  }
  if (error) {
    return <p className="text-amber-400">Error: {error}</p>;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Learn to mine on SN49"
        subtitle="Deep guides on tasks, submissions, tournament phases, scoring, emissions, and the pre-submit checklist. Content syncs from the dashboard knowledge base."
      >
        <RefreshBar fetchedAt={fetchedAt} loading={loading} onRefresh={refresh} />
      </PageHeader>

      <div className="flex flex-wrap gap-3">
        <a
          href={EXTERNAL_LINKS.tournament}
          target="_blank"
          rel="noreferrer"
          className="rounded-lg border border-surface-border px-3 py-2 text-sm text-accent hover:border-accent/40"
        >
          Tournament portal →
        </a>
        <a
          href={EXTERNAL_LINKS.account}
          target="_blank"
          rel="noreferrer"
          className="rounded-lg border border-surface-border px-3 py-2 text-sm text-gray-300 hover:border-accent/40"
        >
          API keys →
        </a>
        <a
          href={EXTERNAL_LINKS.docs}
          target="_blank"
          rel="noreferrer"
          className="rounded-lg border border-surface-border px-3 py-2 text-sm text-gray-300 hover:border-accent/40"
        >
          Nepher docs →
        </a>
        <Link
          to="/scoring"
          className="rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-sm text-accent"
        >
          Scoring deep dive →
        </Link>
        <Link
          to="/security"
          className="rounded-lg border border-surface-border px-3 py-2 text-sm text-gray-300 hover:border-accent/40"
        >
          Anti-cheat & security →
        </Link>
        <Link
          to="/private-eval"
          className="rounded-lg border border-surface-border px-3 py-2 text-sm text-gray-300 hover:border-accent/40"
        >
          Private eval →
        </Link>
      </div>

      <input
        type="search"
        placeholder="Search lifecycle, quiet zone, agent structure…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full max-w-lg rounded-lg border border-surface-border bg-black/30 px-4 py-2.5 text-sm text-gray-100 placeholder:text-gray-600 focus:border-accent/50 focus:outline-none focus:ring-1 focus:ring-accent/30"
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <nav className="space-y-1 lg:col-span-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-gray-500">
            {filtered.length} topics
          </p>
          {filtered.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveId(s.id)}
              className={`w-full rounded-lg px-3 py-3 text-left transition-all ${
                active?.id === s.id
                  ? "border border-accent/30 bg-accent/10 shadow-inner"
                  : "border border-transparent hover:bg-white/5"
              }`}
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 text-accent opacity-80">
                  {TOPIC_ICONS[s.id] ?? "·"}
                </span>
                <div>
                  <p
                    className={`text-sm font-medium ${
                      active?.id === s.id ? "text-accent" : "text-gray-200"
                    }`}
                  >
                    {s.title}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-gray-500">
                    {s.summary}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </nav>

        {active && (
          <Card className="lg:col-span-8">
            <GuideContent section={active} index={sections.indexOf(active) + 1} />
          </Card>
        )}
      </div>
    </div>
  );
}

function GuideContent({
  section,
  index,
}: {
  section: GuideSection;
  index: number;
}) {
  const paragraphs = section.content.split("\n\n").filter(Boolean);

  return (
    <article className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="muted">Topic {index}</Badge>
          <Badge variant="accent">{section.id}</Badge>
        </div>
        <h2 className="mt-3 text-2xl font-semibold text-gray-50">
          {section.title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-gray-400">
          {section.summary}
        </p>
      </div>

      <div className="space-y-4 text-sm leading-relaxed text-gray-300">
        {paragraphs.map((p) => (
          <p key={p.slice(0, 40)}>{p}</p>
        ))}
      </div>

      {section.id === "quiet-zone" && (
        <Callout variant="warn" title="Deadline tip">
          Watch the Home page &quot;Public eval ends&quot; countdown — not contest end.
        </Callout>
      )}

      {section.bullets.length > 0 && (
        <div>
          <h3 className="text-sm font-medium uppercase tracking-wider text-gray-500">
            Key points
          </h3>
          <ul className="mt-3 space-y-2">
            {section.bullets.map((b) => (
              <li
                key={b}
                className="flex gap-3 rounded-lg bg-black/25 px-3 py-2 text-sm text-gray-300"
              >
                <span className="text-accent">▸</span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
