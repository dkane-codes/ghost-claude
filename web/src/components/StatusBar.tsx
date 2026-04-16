import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGhost } from "@fortawesome/free-solid-svg-icons";
import type { ConnectionState } from "../lib/health";

type Props = {
  connection: ConnectionState;
  latencyMs: number | null;
};

export default function StatusBar({ connection, latencyMs }: Props) {
  const connLabel =
    connection === "online"
      ? "connected"
      : connection === "offline"
        ? "offline"
        : "checking";

  return (
    <div
      className="fixed inset-x-0 top-0 overflow-hidden"
      style={{
        zIndex: 40,
        paddingLeft: "max(12px, env(safe-area-inset-left))",
        paddingRight: "max(12px, env(safe-area-inset-right))",
        paddingTop: "max(10px, env(safe-area-inset-top))",
      }}
    >
      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        <div
          className="glass-panel flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 rounded-2xl px-3.5 py-2 text-[11px] uppercase"
          style={{
            letterSpacing: "0.18em",
            color: "var(--color-ink-muted)",
            fontFamily:
              '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
          }}
        >
          {/* identity */}
          <div className="flex shrink-0 items-center gap-2 text-ink">
            <FontAwesomeIcon
              icon={faGhost}
              style={{ fontSize: 12, color: "#f5f5f5" }}
            />
            <span className="font-medium tracking-[0.22em]">
              ghost<span className="mx-[2px] text-accent">·</span>claude
            </span>
          </div>

          <Divider />

          {/* connection */}
          <div className="flex shrink-0 items-center gap-2">
            <ConnDot state={connection} />
            <span>{connLabel}</span>
            {connection === "online" && latencyMs != null ? (
              <span
                className="text-ink-faint normal-case"
                style={{ letterSpacing: "0.04em" }}
              >
                {latencyMs}ms
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function Divider() {
  return (
    <span
      aria-hidden
      className="inline-block h-3 w-px shrink-0"
      style={{ background: "rgba(255,255,255,0.14)" }}
    />
  );
}

function ConnDot({ state }: { state: ConnectionState }) {
  if (state === "online") {
    return (
      <span
        aria-label="connected"
        className="block h-2 w-2 rounded-full"
        style={{
          background: "#22ff88",
          boxShadow: "0 0 8px rgba(34, 255, 136, 0.55)",
        }}
      />
    );
  }
  return (
    <span
      aria-label={state}
      className={`block h-2 w-2 rounded-full ${
        state === "checking" ? "animate-pulse-dot" : ""
      }`}
      style={{
        background: state === "offline" ? "#404040" : "#737373",
      }}
    />
  );
}
