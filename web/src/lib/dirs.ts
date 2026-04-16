import { useEffect, useState } from "react";

export type WorkingDir = {
  id: string;
  label: string;
  path: string;
};

const API_KEY = import.meta.env.VITE_API_KEY ?? "";

/**
 * Fetches the server's allow-list of working directories once on mount.
 * The first entry is treated as the default selection by the caller.
 */
export function useWorkingDirs(): {
  dirs: WorkingDir[];
  loading: boolean;
} {
  const [dirs, setDirs] = useState<WorkingDir[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/dirs", {
          headers: { "x-api-key": API_KEY },
        });
        if (!res.ok) throw new Error(`status ${res.status}`);
        const data = (await res.json()) as WorkingDir[];
        if (alive) setDirs(data);
      } catch {
        if (alive) setDirs([]);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return { dirs, loading };
}
