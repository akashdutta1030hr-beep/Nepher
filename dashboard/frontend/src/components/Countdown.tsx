import { formatCountdown } from "../lib/utils";

export function Countdown({ seconds }: { seconds: number }) {
  return (
    <span className="font-mono text-sm text-accent">
      {formatCountdown(seconds)}
    </span>
  );
}
