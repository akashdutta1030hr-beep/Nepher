import type { ExploitThreat, SecurityMeasure, ThreatMatrixEntry } from "../lib/types";
import { Badge, Card } from "./ui";

const STATUS_VARIANT: Record<string, "accent" | "warn" | "muted"> = {
  blocked: "accent",
  partial: "warn",
  theoretical: "muted",
};

const SEVERITY_VARIANT: Record<string, "accent" | "warn" | "muted" | "default"> = {
  critical: "warn",
  high: "warn",
  medium: "default",
  low: "muted",
};

export function ThreatMatrixSection({
  threats,
  matrix,
  measures,
}: {
  threats: ExploitThreat[];
  matrix: ThreatMatrixEntry[];
  measures: SecurityMeasure[];
}) {
  const measureMap = Object.fromEntries(measures.map((m) => [m.id, m]));

  return (
    <div className="space-y-6">
      <Card className="border-amber-500/20 bg-amber-500/5">
        <h3 className="text-lg font-medium text-gray-100">
          Threat vs anti-cheat matrix
        </h3>
        <p className="mt-2 text-sm text-gray-400">
          Research from <code className="text-accent">exploit.md</code> and conceptual
          scripts in <code className="text-accent">exploits/</code>, compared to live SN49
          defenses. For security analysis — not instructions to bypass the tournament.
        </p>
      </Card>

      <div className="overflow-x-auto rounded-xl border border-surface-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-black/30 text-xs uppercase tracking-wider text-gray-500">
            <tr>
              <th className="px-4 py-3">Threat</th>
              <th className="px-4 py-3">Severity</th>
              <th className="px-4 py-3">Defense status</th>
              <th className="px-4 py-3">Anti-cheat counters</th>
              <th className="px-4 py-3">Detection</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border/60">
            {matrix.map((row) => (
              <tr key={row.threat_id} className="hover:bg-white/[0.02]">
                <td className="px-4 py-3 font-medium text-gray-200">
                  {row.threat_title}
                </td>
                <td className="px-4 py-3">
                  <Badge variant={SEVERITY_VARIANT[row.severity] ?? "default"}>
                    {row.severity}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge variant={STATUS_VARIANT[row.mitigation_status] ?? "muted"}>
                    {row.mitigation_status}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-xs text-gray-400">
                  {row.countermeasure_titles.join(" · ") || "—"}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-gray-500">
                  {row.detection_signals.join(", ") || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {threats.map((t) => (
          <ThreatDetailCard key={t.id} threat={t} measureMap={measureMap} />
        ))}
      </div>
    </div>
  );
}

function ThreatDetailCard({
  threat,
  measureMap,
}: {
  threat: ExploitThreat;
  measureMap: Record<string, SecurityMeasure>;
}) {
  return (
    <Card className="border-surface-border/80">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={SEVERITY_VARIANT[threat.severity] ?? "default"}>
          {threat.severity}
        </Badge>
        <Badge variant={STATUS_VARIANT[threat.mitigation_status] ?? "muted"}>
          {threat.mitigation_status}
        </Badge>
        <Badge variant="muted">{threat.category}</Badge>
      </div>
      <h4 className="mt-3 text-base font-medium text-gray-100">{threat.title}</h4>
      {threat.source_doc && (
        <p className="mt-1 text-xs text-gray-500">
          Source: {threat.source_doc}
          {threat.source_file && ` · ${threat.source_file}`}
        </p>
      )}
      <p className="mt-3 text-sm text-gray-400">{threat.summary}</p>
      <dl className="mt-4 space-y-2 text-xs">
        <div>
          <dt className="text-gray-500">Attack vector</dt>
          <dd className="text-gray-300">{threat.attack_vector}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Adversary goal</dt>
          <dd className="text-gray-300">{threat.miner_goal}</dd>
        </div>
      </dl>
      <div className="mt-4">
        <p className="text-xs font-medium uppercase tracking-wider text-gray-500">
          SN49 countermeasures
        </p>
        <ul className="mt-2 space-y-2">
          {threat.mitigation_measure_ids.map((id) => {
            const m = measureMap[id];
            return (
              <li
                key={id}
                className="rounded-lg bg-black/25 px-3 py-2 text-xs text-gray-300"
              >
                <span className="text-accent">{m?.title ?? id}</span>
                {m && <span className="text-gray-500"> — {m.description.slice(0, 120)}…</span>}
              </li>
            );
          })}
        </ul>
      </div>
      {threat.residual_risk && (
        <p className="mt-3 text-xs text-amber-400/90">
          Residual risk: {threat.residual_risk}
        </p>
      )}
    </Card>
  );
}
