import { useEffect, useMemo, useRef, useState } from "react";
import BackgroundCycle from "./components/BackgroundCycle";
import MessageList, { type Message } from "./components/MessageList";
import PromptInput from "./components/PromptInput";
import StatusBar from "./components/StatusBar";
import SessionBar from "./components/SessionBar";
import { streamPrompt } from "./lib/stream";
import { useConnection } from "./lib/health";
import { useWorkingDirs } from "./lib/dirs";
import {
  load as loadPersisted,
  save as savePersisted,
  clear as clearPersisted,
} from "./lib/persistence";

const initial = loadPersisted();

// crypto.randomUUID() is unavailable on non-secure contexts (HTTP),
// which the tailnet uses. Fall back to a plenty-unique-enough id.
const nextId = (() => {
  let n = 0;
  return () => `${Date.now().toString(36)}-${(n++).toString(36)}`;
})();

const backgrounds = [
  "/backgrounds/bg-1.webp",
  "/backgrounds/bg-2.webp",
  "/backgrounds/bg-3.webp",
  "/backgrounds/bg-4.webp",
];

export default function App() {
  const [messages, setMessages] = useState<Message[]>(initial?.messages ?? []);
  const [streaming, setStreaming] = useState(false);
  const [sessionStartedAt, setSessionStartedAt] = useState<number | null>(
    initial?.sessionStartedAt ?? null,
  );
  const [model, setModel] = useState<string | null>(initial?.model ?? null);
  const [activeDirId, setActiveDirId] = useState<string | null>(
    initial?.activeDirId ?? null,
  );
  const sessionIdRef = useRef<string | null>(initial?.sessionId ?? null);
  const abortRef = useRef<AbortController | null>(null);
  const connection = useConnection();
  const { dirs } = useWorkingDirs();

  // Once the dir list loads, fall back to the first entry if we have no active
  // selection or the saved one is no longer available (env may have changed).
  useEffect(() => {
    if (dirs.length === 0) return;
    if (activeDirId !== null && dirs.some((d) => d.id === activeDirId)) return;
    setActiveDirId(dirs[0].id);
  }, [dirs, activeDirId]);

  // Persist whenever a turn settles (or other relevant state changes), but
  // skip during in-flight streaming to keep localStorage off the per-token
  // hot path.
  useEffect(() => {
    if (streaming) return;
    savePersisted({
      messages,
      sessionId: sessionIdRef.current,
      sessionStartedAt,
      model,
      activeDirId,
    });
  }, [messages, streaming, sessionStartedAt, model, activeDirId]);

  const activeDir = useMemo(
    () => dirs.find((d) => d.id === activeDirId) ?? null,
    [dirs, activeDirId],
  );

  // Derived session stats for the status bar.
  const turns = useMemo(
    () => messages.filter((m) => m.role === "user").length,
    [messages],
  );
  const activeTool = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.role === "assistant" && m.streaming) return m.tool;
    }
    return undefined;
  }, [messages]);

  const reset = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    sessionIdRef.current = null;
    setMessages([]);
    setStreaming(false);
    setSessionStartedAt(null);
    setModel(null);
    clearPersisted();
  };

  const selectDir = (id: string) => {
    if (id === activeDirId) return;
    reset();
    setActiveDirId(id);
  };

  const send = async (text: string) => {
    if (sessionStartedAt === null) setSessionStartedAt(Date.now());

    const userId = nextId();
    const assistantId = nextId();

    setMessages((prev) => [
      ...prev,
      { id: userId, role: "user", content: text },
      { id: assistantId, role: "assistant", content: "", streaming: true },
    ]);
    setStreaming(true);

    const abort = new AbortController();
    abortRef.current = abort;

    try {
      let buffer = "";
      for await (const chunk of streamPrompt(
        text,
        abort.signal,
        sessionIdRef.current ?? undefined,
        activeDirId ?? undefined,
      )) {
        if (chunk.kind === "text") {
          buffer += chunk.text;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, content: buffer, tool: undefined } : m,
            ),
          );
        } else if (chunk.kind === "tool") {
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, tool: chunk.name } : m)),
          );
        } else if (chunk.kind === "model") {
          setModel(chunk.name);
        } else if (chunk.kind === "session") {
          sessionIdRef.current = chunk.id;
        }
      }
    } catch (err) {
      if (abort.signal.aborted) {
        // user-initiated stop — leave whatever streamed so far standing
      } else {
        const message = err instanceof Error ? err.message : String(err);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: m.content + `\n\n[error: ${message}]` }
              : m,
          ),
        );
      }
    } finally {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId ? { ...m, streaming: false, tool: undefined } : m,
        ),
      );
      setStreaming(false);
      abortRef.current = null;
    }
  };

  return (
    <div
      className="relative flex h-dvh w-full max-w-full flex-col overflow-x-hidden overflow-y-hidden"
      style={{
        paddingLeft: "max(12px, env(safe-area-inset-left))",
        paddingRight: "max(12px, env(safe-area-inset-right))",
      }}
    >
      <BackgroundCycle images={backgrounds} />
      <StatusBar
        connection={connection.state}
        latencyMs={connection.latencyMs}
      />
      <div className="relative flex h-full flex-col" style={{ zIndex: 10 }}>
        <MessageList messages={messages} />
      </div>
      <PromptInput
        onSend={send}
        onStop={() => abortRef.current?.abort()}
        disabled={streaming}
        status={
          connection.state === "offline"
            ? "offline"
            : streaming
              ? "streaming"
              : "idle"
        }
        topSlot={
          <SessionBar
            turns={turns}
            streaming={streaming}
            tool={activeTool}
            sessionStartedAt={sessionStartedAt}
            model={model}
            onReset={reset}
            dirs={dirs}
            activeDir={activeDir}
            onSelectDir={selectDir}
          />
        }
      />
    </div>
  );
}
