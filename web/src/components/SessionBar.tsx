import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBolt,
  faChevronDown,
  faFolderOpen,
  faPenToSquare,
} from "@fortawesome/free-solid-svg-icons";
import type { WorkingDir } from "../lib/dirs";

type Props = {
  turns: number;
  streaming: boolean;
  tool?: string;
  sessionStartedAt: number | null;
  model?: string | null;
  onReset: () => void;
  dirs: WorkingDir[];
  activeDir: WorkingDir | null;
  onSelectDir: (id: string) => void;
};

const CONFIRM_WINDOW_MS = 2500;

export default function SessionBar({
  turns,
  streaming,
  tool,
  sessionStartedAt,
  model,
  onReset,
  dirs,
  activeDir,
  onSelectDir,
}: Props) {
  const uptime = useUptime(sessionStartedAt);
  const [armed, setArmed] = useState(false);
  const [dirOpen, setDirOpen] = useState(false);
  const armTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirWrapRef = useRef<HTMLDivElement>(null);
  const showDirSelector = dirs.length > 1;
  const hasSession = sessionStartedAt !== null;
  const showStatusRow = Boolean(model) || hasSession;

  useEffect(() => {
    return () => {
      if (armTimerRef.current) clearTimeout(armTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!dirOpen) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (!dirWrapRef.current) return;
      if (!dirWrapRef.current.contains(e.target as Node)) setDirOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
    };
  }, [dirOpen]);

  const handleResetClick = () => {
    if (!armed) {
      setArmed(true);
      armTimerRef.current = setTimeout(() => setArmed(false), CONFIRM_WINDOW_MS);
      return;
    }
    if (armTimerRef.current) clearTimeout(armTimerRef.current);
    setArmed(false);
    onReset();
  };

  const handleDirPick = (id: string) => {
    setDirOpen(false);
    onSelectDir(id);
  };

  if (!hasSession && !model && !showDirSelector) return null;

  return (
    <div
      className="glass-panel relative flex flex-col gap-1.5 rounded-2xl px-3.5 py-2 text-[11px] uppercase"
      style={{
        letterSpacing: "0.18em",
        color: "var(--color-ink-muted)",
        fontFamily:
          '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      }}
    >
      {/* armed-confirm popover, anchored to bar's right edge */}
      {armed ? (
        <button
          type="button"
          onClick={handleResetClick}
          aria-label="tap to start new session"
          className="absolute right-0 bottom-full flex items-center gap-2 whitespace-nowrap rounded-full text-accent shadow-lg"
          style={{
            marginBottom: 12,
            padding: "5px 12px",
            background: "rgba(10, 14, 18, 0.92)",
            backdropFilter: "blur(18px) saturate(150%)",
            WebkitBackdropFilter: "blur(18px) saturate(150%)",
            border: "1px solid rgba(34, 255, 136, 0.55)",
            boxShadow:
              "0 0 14px rgba(34, 255, 136, 0.22), 0 8px 24px -8px rgba(0,0,0,0.6)",
            animation: "msg-rise 200ms cubic-bezier(0.2, 0.8, 0.2, 1) both",
          }}
        >
          <FontAwesomeIcon icon={faPenToSquare} style={{ fontSize: 10 }} />
          <span>start new session?</span>
        </button>
      ) : null}

      {/* Top row — chips: dir picker on the left, new-session on the right */}
      <div className="flex items-center gap-2">
        {showDirSelector && activeDir ? (
          <div ref={dirWrapRef} className="relative flex shrink-0 items-center">
            <button
              type="button"
              onClick={() => setDirOpen((v) => !v)}
              aria-label="select working directory"
              aria-expanded={dirOpen}
              className="flex items-center gap-1.5 rounded-full text-ink transition-colors duration-150"
              style={{
                padding: "3px 9px 3px 8px",
                background: dirOpen
                  ? "rgba(34, 255, 136, 0.10)"
                  : "rgba(255, 255, 255, 0.04)",
                border: dirOpen
                  ? "1px solid rgba(34, 255, 136, 0.45)"
                  : "1px solid rgba(255, 255, 255, 0.08)",
              }}
            >
              <FontAwesomeIcon
                icon={faFolderOpen}
                style={{ fontSize: 10, color: dirOpen ? "#22ff88" : undefined }}
              />
              <span
                className="max-w-[14ch] truncate normal-case"
                style={{ letterSpacing: "0.04em" }}
              >
                {activeDir.label}
              </span>
              <FontAwesomeIcon
                icon={faChevronDown}
                style={{
                  fontSize: 8,
                  color: "var(--color-ink-faint)",
                  transition: "transform 150ms",
                  transform: dirOpen ? "rotate(180deg)" : "none",
                }}
              />
            </button>

            {dirOpen ? (
              <div
                className="absolute left-0 bottom-full flex flex-col rounded-xl shadow-lg"
                style={{
                  marginBottom: 12,
                  minWidth: 200,
                  background: "rgba(10, 14, 18, 0.94)",
                  backdropFilter: "blur(18px) saturate(150%)",
                  WebkitBackdropFilter: "blur(18px) saturate(150%)",
                  border: "1px solid rgba(255, 255, 255, 0.12)",
                  boxShadow: "0 8px 24px -8px rgba(0,0,0,0.7)",
                  padding: 4,
                  animation: "msg-rise 180ms cubic-bezier(0.2, 0.8, 0.2, 1) both",
                }}
              >
                {dirs.map((d) => {
                  const active = d.id === activeDir.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => handleDirPick(d.id)}
                      className="flex flex-col items-start rounded-lg text-left transition-colors duration-100"
                      style={{
                        padding: "7px 10px",
                        background: active
                          ? "rgba(34, 255, 136, 0.10)"
                          : "transparent",
                        color: active ? "#22ff88" : "#f5f5f5",
                      }}
                    >
                      <span
                        className="normal-case text-[12px] font-medium"
                        style={{ letterSpacing: "0.02em" }}
                      >
                        {d.label}
                      </span>
                      <span
                        className="normal-case text-[10px] truncate max-w-[260px]"
                        style={{
                          color: "var(--color-ink-faint)",
                          letterSpacing: "0.02em",
                        }}
                      >
                        {d.path}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* New session chip — mirrors dir chip styling, anchored right */}
        <div className="ml-auto flex shrink-0 items-center">
          <button
            type="button"
            onClick={handleResetClick}
            aria-label="start new session"
            className="flex items-center gap-1.5 rounded-full transition-colors duration-150"
            style={
              armed
                ? {
                    padding: "3px 9px 3px 8px",
                    background: "rgba(34, 255, 136, 0.10)",
                    border: "1px solid rgba(34, 255, 136, 0.45)",
                    color: "#22ff88",
                  }
                : {
                    padding: "3px 9px 3px 8px",
                    background: "rgba(255, 255, 255, 0.04)",
                    border: "1px solid rgba(255, 255, 255, 0.08)",
                    color: "#f5f5f5",
                  }
            }
          >
            <FontAwesomeIcon
              icon={faPenToSquare}
              style={{ fontSize: 10, color: armed ? "#22ff88" : undefined }}
            />
            <span
              className="normal-case"
              style={{ letterSpacing: "0.04em" }}
            >
              new
            </span>
          </button>
        </div>
      </div>

      {/* Bottom row — model · activity · uptime */}
      {showStatusRow ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {model ? (
            <span className="shrink-0 text-ink">{formatModel(model)}</span>
          ) : null}

          {model ? <Divider /> : null}

          <div className="flex shrink-0 items-center gap-2">
            {streaming && tool ? (
              <>
                <FontAwesomeIcon
                  icon={faBolt}
                  style={{ fontSize: 10, color: "#22ff88" }}
                />
                <span className="max-w-[14ch] truncate text-accent">{tool}</span>
              </>
            ) : streaming ? (
              <span className="text-accent">streaming</span>
            ) : (
              <span>
                {turns} turn{turns === 1 ? "" : "s"}
              </span>
            )}
          </div>

          {hasSession ? (
            <>
              <Divider />
              <span
                className="shrink-0 normal-case text-ink-faint"
                style={{ letterSpacing: "0.04em" }}
              >
                {uptime}
              </span>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** `claude-sonnet-4-5-20250929` → `sonnet 4.5`. Unknown shapes pass through. */
function formatModel(raw: string): string {
  const m = raw.match(/^claude-(opus|sonnet|haiku)-(\d+)-(\d+)/i);
  return m ? `${m[1].toLowerCase()} ${m[2]}.${m[3]}` : raw;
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

function useUptime(startedAt: number | null): string {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (startedAt === null) return;
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, [startedAt]);

  if (startedAt === null) return "";
  const secs = Math.max(0, Math.floor((now - startedAt) / 1000));
  if (secs < 60) return `${secs}s`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins === 0 ? `${hrs}h` : `${hrs}h ${remMins}m`;
}
