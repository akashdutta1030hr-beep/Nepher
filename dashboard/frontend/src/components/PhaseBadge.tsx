import { Badge } from "./ui";
import type { TimelineBlock } from "../lib/types";

const PERIOD_VARIANT: Record<string, "default" | "accent" | "warn" | "muted"> = {
  contest: "accent",
  public_evaluation: "accent",
  submit_window: "warn",
  quiet_zone: "warn",
  evaluation: "accent",
  review: "muted",
  reward: "accent",
  completed: "muted",
};

export function PhaseBadge({ period }: { period: string }) {
  const variant = PERIOD_VARIANT[period] ?? "default";
  const label = period.replace(/_/g, " ");
  return <Badge variant={variant}>{label}</Badge>;
}
