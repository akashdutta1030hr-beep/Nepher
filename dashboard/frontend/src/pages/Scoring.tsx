import { useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { PhaseBadge } from "../components/PhaseBadge";
import { RefreshBar } from "../components/RefreshBar";
import {
  Badge,
  Callout,
  Card,
  PageHeader,
  StatCard,
} from "../components/ui";
import { usePoll } from "../hooks/usePoll";
import { api } from "../lib/api";
import { POLL_INTERVAL_MS } from "../lib/constants";
import type { GuideSection, TournamentSummary } from "../lib/types";
import { formatScore } from "../lib/utils";

const SCORING_GUIDE_IDS = [
  "scoring",
  "scoring-formula",
  "scoring-failures",
  "quiet-zone",
  "emissions",
];

export function ScoringPage() {
  const fetchTournaments = useCallback(() => api.tournaments(), []);
  const fetchGuides = useCallback(() => api.guides(), []);
  const fetchOverview = useCallback(() => api.overview(), []);

  const tournamentsPoll = usePoll(fetchTournaments, POLL_INTERVAL_MS);
  const guidesPoll = usePoll(fetchGuides, POLL_INTERVAL_MS);
  const overviewPoll = usePoll(fetchOverview, POLL_INTERVAL_MS);

  const loading =
    tournamentsPoll.loading && !tournamentsPoll.data;
  const error =
    tournamentsPoll.error ?? guidesPoll.error ?? overviewPoll.error;

  const guides = useMemo(() => {
    const sections = guidesPoll.data?.sections ?? [];
    return sections.filter((s) => SCORING_GUIDE_IDS.includes(s.id));
  }, [guidesPoll.data]);

  const tournaments = tournamentsPoll.data ?? [];
  const emission = overviewPoll.data?.emission;

  const avgTop =
    tournaments.length > 0
      ? tournaments.reduce((a, t) => a + (t.top_score ?? 0), 0) / tournaments.length
      : 0;

  if (loading) return <p className="text-gray-400">Loading scoring data…</p>;
  if (error) return <p className="text-amber-400">Error: {error}</p>;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Scoring & rewards"
        subtitle="How validator scores become rankings, how stake-weighted aggregation works, failure modes, and live tournament tops — refreshed every 10 seconds."
      >
        <RefreshBar
          fetchedAt={tournamentsPoll.fetchedAt}
          loading={tournamentsPoll.loading}
          onRefresh={() => {
            tournamentsPoll.refresh();
            guidesPoll.refresh();
            overviewPoll.refresh();
          }}
        />
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active tournaments"
          value={tournaments.filter((t) => t.period !== "completed").length}
          accent
        />
        <StatCard
          label="Leader slices (1%)"
          value={emission?.non_reward_leaders ?? "—"}
          hint="Preliminary leaders during contest"
        />
        <StatCard
          label="In reward period"
          value={emission?.reward_tournaments ?? 0}
          hint="~24h winner weight window"
        />
        <StatCard
          label="Mean top score"
          value={formatScore(avgTop)}
          hint="Across all listed tournaments"
        />
      </div>

      <Card className="border-accent/20">
        <h3 className="text-lg font-medium text-gray-100">Evaluation pipeline</h3>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            "Agent ZIP uploaded",
            "Sandbox + GPU spawn",
            "eval-nav rollouts",
            "Per-validator score",
            "Stake-weighted aggregate",
          ].map((step, i) => (
            <div
              key={step}
              className="relative rounded-lg border border-surface-border bg-black/30 p-4 text-center"
            >
              <span className="text-xs font-bold text-accent">{i + 1}</span>
              <p className="mt-2 text-xs text-gray-300">{step}</p>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <StakeExampleCard />
        <PhaseCompareCard />
      </div>

      {guides.map((g) => (
        <GuideCard key={g.id} section={g} />
      ))}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-medium text-gray-100">
            Live tournament scores
          </h3>
          <Link to="/miners" className="text-sm text-accent hover:underline">
            View all miners →
          </Link>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-border text-left text-xs uppercase tracking-wider text-gray-500">
                <th className="pb-3 pr-4">Tournament</th>
                <th className="pb-3 pr-4">Phase</th>
                <th className="pb-3 pr-4">Stage</th>
                <th className="pb-3 pr-4">Top score</th>
                <th className="pb-3 pr-4">Miners</th>
                <th className="pb-3">Agents</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border/50">
              {tournaments.map((t) => (
                <TournamentScoreRow key={t.id} t={t} />
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Callout title="Economic summary">
        Public leaderboard #1 during contest earns a small ~1% weight slice. The
        ~99% remainder goes to the private-eval winner after admin approval during
        the reward period, or burns on UID 0 if no winner is active.
      </Callout>
    </div>
  );
}

function StakeExampleCard() {
  const rows = [
    { v: "V1", stake: 40, score: 0.88, contrib: 0.352 },
    { v: "V2", stake: 35, score: 0.87, contrib: 0.3045 },
    { v: "V3", stake: 25, score: 0.89, contrib: 0.2225 },
  ];
  return (
    <Card>
      <h3 className="font-medium text-gray-100">Stake-weighted example</h3>
      <p className="mt-2 text-sm text-gray-400">
        Aggregate = Σ(stake% × score) / 100
      </p>
      <table className="mt-4 w-full text-sm">
        <thead>
          <tr className="text-xs text-gray-500">
            <th className="pb-2">Validator</th>
            <th className="pb-2">Stake</th>
            <th className="pb-2">Score</th>
            <th className="pb-2">Contribution</th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {rows.map((r) => (
            <tr key={r.v} className="border-b border-surface-border/40">
              <td className="py-2 text-gray-300">{r.v}</td>
              <td className="py-2">{r.stake}%</td>
              <td className="py-2">{r.score.toFixed(3)}</td>
              <td className="py-2 text-accent">{r.contrib.toFixed(4)}</td>
            </tr>
          ))}
          <tr className="font-semibold">
            <td className="py-2" colSpan={3}>Aggregated</td>
            <td className="py-2 text-accent">0.8745</td>
          </tr>
        </tbody>
      </table>
      <div className="mt-4 space-y-2">
        {rows.map((r) => (
          <div key={r.v} className="flex items-center gap-2 text-xs">
            <span className="w-8 text-gray-500">{r.v}</span>
            <div className="h-2 flex-1 rounded-full bg-black/40">
              <div
                className="h-full rounded-full bg-accent/70"
                style={{ width: `${r.stake}%` }}
              />
            </div>
            <span className="font-mono text-gray-400">{r.stake}%</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

function PhaseCompareCard() {
  return (
    <Card>
      <h3 className="font-medium text-gray-100">Public vs private eval</h3>
      <table className="mt-4 w-full text-sm">
        <thead>
          <tr className="text-xs text-gray-500">
            <th className="pb-2 pr-4">Aspect</th>
            <th className="pb-2 pr-4">Public</th>
            <th className="pb-2">Private</th>
          </tr>
        </thead>
        <tbody className="text-gray-300">
          <tr className="border-b border-surface-border/40">
            <td className="py-2 text-gray-400">Scenes</td>
            <td className="py-2">Known / in task repo</td>
            <td className="py-2">Hidden EnvHub scenes</td>
          </tr>
          <tr className="border-b border-surface-border/40">
            <td className="py-2 text-gray-400">When</td>
            <td className="py-2">During contest</td>
            <td className="py-2">After quiet zone</td>
          </tr>
          <tr className="border-b border-surface-border/40">
            <td className="py-2 text-gray-400">Leaderboard</td>
            <td className="py-2">Live public board</td>
            <td className="py-2">Final ranking</td>
          </tr>
          <tr>
            <td className="py-2 text-gray-400">Emissions</td>
            <td className="py-2">~1% to public leader</td>
            <td className="py-2">~99% to approved winner</td>
          </tr>
        </tbody>
      </table>
    </Card>
  );
}

function GuideCard({ section }: { section: GuideSection }) {
  const paragraphs = section.content.split("\n\n").filter(Boolean);
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="accent">{section.id}</Badge>
      </div>
      <h3 className="mt-2 text-lg font-medium text-gray-100">{section.title}</h3>
      <p className="mt-1 text-sm text-gray-400">{section.summary}</p>
      <div className="mt-4 space-y-3 text-sm leading-relaxed text-gray-300">
        {paragraphs.map((p) => (
          <p key={p.slice(0, 48)}>{p}</p>
        ))}
      </div>
      {section.bullets.length > 0 && (
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {section.bullets.map((b) => (
            <li
              key={b}
              className="rounded-lg bg-black/25 px-3 py-2 text-xs text-gray-400"
            >
              {b}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function TournamentScoreRow({ t }: { t: TournamentSummary }) {
  return (
    <tr className="hover:bg-white/[0.02]">
      <td className="py-3 pr-4">
        <Link
          to={`/tournaments/${t.id}`}
          className="font-medium text-gray-100 hover:text-accent"
        >
          {t.title ?? t.task_name}
        </Link>
        {t.is_submittable && (
          <Badge variant="accent" className="ml-2">open</Badge>
        )}
      </td>
      <td className="py-3 pr-4">
        <PhaseBadge period={t.period} />
      </td>
      <td className="py-3 pr-4 text-gray-500">{t.score_phase ?? "—"}</td>
      <td className="py-3 pr-4 font-mono text-accent">
        {formatScore(t.top_score)}
      </td>
      <td className="py-3 pr-4">{t.participants_count ?? "—"}</td>
      <td className="py-3">{t.agents_count ?? "—"}</td>
    </tr>
  );
}
