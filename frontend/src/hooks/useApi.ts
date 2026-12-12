import { useEffect, useState } from 'react';
import { api, errorMessage } from '../api/client';

type Result<T> = { key: string; path: string; data: T | null; error: string | null };

// Loads `path` and tells you whether it is still loading, failed, or has data.
// Pass null to skip loading. Call reload() to fetch again (the old data stays visible meanwhile).
export function useApi<T>(path: string | null) {
    const [result, setResult] = useState<Result<T> | null>(null);
    const [version, setVersion] = useState(0);

    const key = path === null ? null : `${path}#${version}`;

    useEffect(() => {
        if (path === null || key === null) return;
        let cancelled = false;   // ignore answers that arrive after the screen moved on

        api<T>(path)
            .then((data) => {
                if (!cancelled) setResult({ key, path, data, error: null });
            })
            .catch((e: unknown) => {
                if (!cancelled) setResult({ key, path, data: null, error: errorMessage(e) });
            });

        return () => {
            cancelled = true;
        };
    }, [path, key]);

    const sameAddress = result !== null && result.path === path;   // an old answer for the same URL may be shown

    return {
        data: sameAddress ? result.data : null,
        error: sameAddress ? result.error : null,
        loading: key !== null && result?.key !== key,
        reload: () => setVersion((v) => v + 1),
    };
}