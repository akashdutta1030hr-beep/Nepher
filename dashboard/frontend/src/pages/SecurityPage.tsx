import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshBar } from "../components/RefreshBar";
import { ThreatMatrixSection } from "../components/ThreatMatrix";
import { Badge, Button, Callout, Card, PageHeader } from "../components/ui";
import { usePoll } from "../hooks/usePoll";
import { api } from "../lib/api";
import { POLL_INTERVAL_MS } from "../lib/constants";
import type { SecurityMeasure } from "../lib/types";

const DEFENSE_CATEGORIES = [
  "All",
  "Isolation",
  "Network",
  "Identity",
  "Fairness",
  "Detection",
  "Governance",
];

export function SecurityPage() {
  const fetchSecurity = useCallback(() => api.security(), []);
  const { data, error, loading, refresh, fetchedAt } = usePoll(
    fetchSecurity,
    POLL_INTERVAL_MS,
  );
  const [view, setView] = useState<"matrix" | "threats" | "defenses">("matrix");
  const [category, setCategory] = useState("All");

  const measures = useMemo(() => {
    const list = data?.measures ?? [];
    if (category === "All") return list;
    return list.filter((m) => m.category === category);
  }, [data, category]);

  if (loading && !data) {
    return <p className="text-gray-400">Loading security info…</p>;
  }
  if (error) return <p className="text-amber-400">{error}</p>;
  if (!data) return null;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Security: exploits vs anti-cheat"
        subtitle="Your exploit.md research compared side-by-side with SN49 sandbox defenses, detection signals, and residual risk — refreshed every 10s."
      >
        <RefreshBar fetchedAt={fetchedAt} loading={loading} onRefresh={refresh} />
      </PageHeader>

      <div className="flex flex-wrap gap-2">
        <Button
          variant={view === "matrix" ? "accent" : "outline"}
          size="sm"
          onClick={() => setView("matrix")}
        >
          Threat matrix
        </Button>
        <Button
          variant={view === "threats" ? "accent" : "outline"}
          size="sm"
          onClick={() => setView("threats")}
        >
          Exploit details ({data.threats.length})
        </Button>
        <Button
          variant={view === "defenses" ? "accent" : "outline"}
          size="sm"
          onClick={() => setView("defenses")}
        >
          Anti-cheat measures ({data.measures.length})
        </Button>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/private-eval"
          className="rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-sm text-accent"
        >
          Private eval →
        </Link>
        <span className="text-xs text-gray-500 self-center">
          Research doc: {data.exploit_doc_path}
        </span>
      </div>

      {view === "matrix" && (
        <>
          <Callout title="Reward gate">{data.review_process}</Callout>
          <ThreatMatrixSection
            threats={data.threats}
            matrix={data.threat_matrix}
            measures={data.measures}
          />
        </>
      )}

      {view === "threats" && (
        <ThreatMatrixSection
          threats={data.threats}
          matrix={data.threat_matrix}
          measures={data.measures}
        />
      )}

      {view === "defenses" && (
        <>
          <Callout title="Reward gate">{data.review_process}</Callout>

          <Card>
            <h3 className="font-medium text-gray-100">Report error types</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {data.report_error_types.map((t) => (
                <Badge key={t} variant="warn">{t}</Badge>
              ))}
            </div>
          </Card>

          <Card>
            <h3 className="font-medium text-gray-100">
              Live network whitelist ({data.whitelist_domains.length})
            </h3>
            {data.whitelist_domains.length === 0 ? (
              <p className="mt-3 text-sm text-amber-400">
                Whitelist empty or API unreachable — entrypoint defaults apply.
              </p>
            ) : (
              <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {data.whitelist_domains.map((d) => (
                  <li
                    key={d}
                    className="rounded-lg bg-black/30 px-3 py-2 font-mono text-xs text-gray-300"
                  >
                    {d}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <div className="flex flex-wrap gap-2">
            {DEFENSE_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
                  category === c
                    ? "bg-accent/15 text-accent border border-accent/30"
                    : "text-gray-400 hover:bg-white/5 border border-transparent"
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {measures.map((m) => (
              <MeasureCard key={m.id} measure={m} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function MeasureCard({ measure }: { measure: SecurityMeasure }) {
  return (
    <Card className="hover:border-accent/20 transition-colors">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="muted">{measure.category}</Badge>
        <Badge variant="default">{measure.id}</Badge>
      </div>
      <h3 className="mt-3 text-lg font-medium text-gray-100">{measure.title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-gray-400">
        {measure.description}
      </p>
      {measure.details.length > 0 && (
        <ul className="mt-4 space-y-1.5">
          {measure.details.map((d) => (
            <li key={d} className="flex gap-2 text-xs text-gray-500">
              <span className="text-accent">▸</span>
              {d}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
