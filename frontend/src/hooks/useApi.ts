import { useEffect, useState } from 'react';
import { api, errorMessage } from '../api/client';

type Result<T> = { key: string; data: T | null; error: string | null };

// Loads `path` and tells you whether it is still loading, failed, or has data.
// Pass null to skip loading. Call reload() to fetch again.
export function useApi<T>(path: string | null) {
  const [result, setResult] = useState<Result<T> | null>(null);
  const [version, setVersion] = useState(0);

  const key = path === null ? null : `${path}#${version}`;

  useEffect(() => {
    if (path === null || key === null) return;
    let cancelled = false;   // ignore answers that arrive after the screen moved on

    api<T>(path)
      .then((data) => {
        if (!cancelled) setResult({ key, data, error: null });
      })
      .catch((e: unknown) => {
        if (!cancelled) setResult({ key, data: null, error: errorMessage(e) });
      });

    return () => {
      cancelled = true;
    };
  }, [path, key]);

  // a result only counts if it belongs to the current request
  const current = result !== null && result.key === key ? result : null;

  return {
    data: current?.data ?? null,
    error: current?.error ?? null,
    loading: key !== null && current === null,
    reload: () => setVersion((v) => v + 1),
  };
}