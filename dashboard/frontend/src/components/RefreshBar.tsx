import { useEffect, useState } from "react";
import { POLL_INTERVAL_MS } from "../lib/constants";
import { formatTs } from "../lib/utils";
import { Badge } from "./ui";

export function RefreshBar({
  fetchedAt,
  loading,
  onRefresh,
}: {
  fetchedAt?: number | null;
  loading?: boolean;
  onRefresh?: () => void;
}) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const secondsUntil =
    fetchedAt
      ? Math.max(
          0,
          POLL_INTERVAL_MS / 1000 -
            Math.floor((Date.now() - fetchedAt) / 1000),
        )
      : null;

  return (
    <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
      <span className="flex items-center gap-2">
        <span
          className={`h-2 w-2 rounded-full ${loading ? "animate-pulse bg-amber-400" : "bg-accent shadow-[0_0_8px_rgba(45,212,191,0.6)]"}`}
        />
        <Badge variant="accent">Live · 10s</Badge>
      </span>
      {fetchedAt && (
        <span>Updated {formatTs(Math.floor(fetchedAt / 1000))}</span>
      )}
      {secondsUntil != null && !loading && (
        <span className="text-gray-600">Next refresh in {secondsUntil}s</span>
      )}
      {onRefresh && (
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="text-accent hover:underline disabled:opacity-50"
        >
          Refresh now
        </button>
      )}
    </div>
  );
}
