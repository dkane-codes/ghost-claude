import { useEffect, useState } from "react";

export type ConnectionState = "checking" | "online" | "offline";

type Health = {
  state: ConnectionState;
  latencyMs: number | null;
  lastOkAt: number | null;
};

/**
 * Polls the unauthenticated `/api/health` endpoint to reflect whether the
 * server is reachable over the tailnet. Returns a coarse state + last
 * round-trip latency for a lightweight signal in the top status bar.
 */
export function useConnection(pollMs = 10_000): Health {
  const [state, setState] = useState<ConnectionState>("checking");
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [lastOkAt, setLastOkAt] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const ping = async () => {
      const start = performance.now();
      try {
        const ctrl = new AbortController();
        const to = setTimeout(() => ctrl.abort(), 5_000);
        const res = await fetch("/api/health", {
          signal: ctrl.signal,
          cache: "no-store",
        });
        clearTimeout(to);
        if (!alive) return;
        if (res.ok) {
          setState("online");
          setLatencyMs(Math.round(performance.now() - start));
          setLastOkAt(Date.now());
        } else {
          setState("offline");
          setLatencyMs(null);
        }
      } catch {
        if (!alive) return;
        setState("offline");
        setLatencyMs(null);
      } finally {
        if (alive) timer = setTimeout(ping, pollMs);
      }
    };

    ping();
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
  }, [pollMs]);

  return { state, latencyMs, lastOkAt };
}
