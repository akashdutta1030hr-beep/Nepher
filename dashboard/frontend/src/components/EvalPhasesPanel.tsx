import { LeaderboardTable } from "./LeaderboardTable";
import { PhaseBadge } from "./PhaseBadge";
import { Badge, Callout, Card, StatCard } from "./ui";
import type { EvalPhasesResponse } from "../lib/types";
import { formatScore, formatTs } from "../lib/utils";

export function EvalPhasesPanel({ data }: { data: EvalPhasesResponse }) {
  return (
    <div className="space-y-6">
      <Callout title="Visibility">{data.visibility_note}</Callout>

      <div className="flex flex-wrap gap-2">
        <PhaseBadge period={data.period} />
        {data.server_active_phase && (
          <Badge variant="accent">Server phase: {data.server_active_phase}</Badge>
        )}
        {data.current_eval_phase && (
          <Badge variant="muted">API phase: {data.current_eval_phase}</Badge>
        )}
        {data.private_leaderboard_available ? (
          <Badge variant="accent">Private LB active</Badge>
        ) : (
          <Badge variant="warn">Private LB pending</Badge>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Public submissions"
          value={data.public_leaderboard_total}
          accent
        />
        <StatCard
          label="Private submissions"
          value={data.private_leaderboard_total}
          hint={
            data.private_leaderboard_total === 0
              ? "Populates after private eval starts"
              : undefined
          }
        />
        <StatCard
          label="Public leader"
          value={formatScore(data.public_leader?.score)}
        />
        <StatCard
          label="Private leader"
          value={formatScore(data.private_leader?.score)}
        />
      </div>

      <Card>
        <h3 className="font-medium text-gray-100">Eval schedule</h3>
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          {Object.entries(data.timestamps).map(([k, v]) => (
            <div key={k} className="rounded-lg bg-black/25 px-3 py-2">
              <dt className="text-xs text-gray-500">{k.replace(/_/g, " ")}</dt>
              <dd className="font-mono text-gray-300">{formatTs(v)}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <ConfigCompare
          title="Public eval config"
          variant="public"
          config={data.public_config}
        />
        <ConfigCompare
          title="Private eval config"
          variant="private"
          config={data.private_config}
          highlight
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="font-medium">Public leaderboard</h3>
          <p className="mt-1 text-xs text-gray-500">
            {data.public_leaderboard_total} entries
          </p>
          <div className="mt-3">
            <LeaderboardTable entries={data.public_leaderboard} />
          </div>
        </Card>
        <Card className="border-accent/20">
          <h3 className="font-medium text-accent">Private leaderboard</h3>
          <p className="mt-1 text-xs text-gray-500">
            {data.private_leaderboard_total} entries
            {data.private_leaderboard_total === 0 && (
              <span> — scores appear when validators run private eval</span>
            )}
          </p>
          <div className="mt-3">
            <LeaderboardTable entries={data.private_leaderboard} />
          </div>
        </Card>
      </div>
    </div>
  );
}

function ConfigCompare({
  title,
  config,
  variant,
  highlight,
}: {
  title: string;
  config?: EvalPhasesResponse["public_config"];
  variant: "public" | "private";
  highlight?: boolean;
}) {
  if (!config) {
    return (
      <Card>
        <h3 className="font-medium">{title}</h3>
        <p className="mt-2 text-sm text-gray-500">No config available</p>
      </Card>
    );
  }
  return (
    <Card
      className={
        highlight ? "border-accent/30 bg-gradient-to-br from-accent/5 to-transparent" : ""
      }
    >
      <div className="flex items-center justify-between">
        <h3 className="font-medium text-gray-100">{title}</h3>
        <Badge variant={variant === "private" ? "accent" : "muted"}>
          {variant}
        </Badge>
      </div>
      <dl className="mt-4 space-y-3 text-sm">
        <div>
          <dt className="text-gray-500">Scorer</dt>
          <dd className="font-mono text-accent">
            {config.task_type} {config.scoring_version}
          </dd>
        </div>
        <div>
          <dt className="text-gray-500">Task module</dt>
          <dd className="font-mono">{config.task_module ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Rollouts</dt>
          <dd>
            {config.num_envs ?? "—"} parallel envs × {config.num_episodes ?? "—"} episodes
          </dd>
        </div>
        <div>
          <dt className="text-gray-500">Episode limits</dt>
          <dd>
            {config.max_episode_steps ?? "—"} steps /{" "}
            {config.max_episode_time_s ?? "—"}s max
          </dd>
        </div>
        <div>
          <dt className="text-gray-500">Env scenes (env_id)</dt>
          <dd className="mt-1 space-y-1">
            {config.env_scenes.length === 0
              ? "—"
              : config.env_scenes.map((s, i) => (
                  <div
                    key={i}
                    className="rounded bg-black/30 px-2 py-1 font-mono text-xs text-gray-300"
                  >
                    {s.env_id ?? "?"} scene={s.scene ?? 0}
                  </div>
                ))}
          </dd>
        </div>
      </dl>
      {variant === "private" && (
        <p className="mt-4 text-xs text-gray-500">
          Scene IDs differ from public — hidden until private eval phase.
        </p>
      )}
    </Card>
  );
}
