import { useCallback, useEffect, useState } from "react";
import { POLL_INTERVAL_MS } from "../lib/constants";

export function usePoll<T>(
  fetcher: () => Promise<T>,
  intervalMs = POLL_INTERVAL_MS,
): {
  data: T | null;
  error: string | null;
  loading: boolean;
  refresh: () => void;
  fetchedAt: number | null;
} {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchedAt, setFetchedAt] = useState<number | null>(null);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    fetcher()
      .then((d) => {
        setData(d);
        setFetchedAt(Date.now());
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [fetcher]);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, intervalMs);
    return () => clearInterval(id);
  }, [refresh, intervalMs]);

  return { data, error, loading, refresh, fetchedAt };
}
