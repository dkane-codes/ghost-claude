type Frame =
  | { type: "token"; content: string }
  | { type: "tool"; name: string }
  | { type: "model"; name: string }
  | { type: "session"; id: string }
  | { type: "done" }
  | { type: "error"; message: string };

export type StreamChunk =
  | { kind: "text"; text: string }
  | { kind: "tool"; name: string }
  | { kind: "model"; name: string }
  | { kind: "session"; id: string };

const API_KEY = import.meta.env.VITE_API_KEY ?? "";

export async function* streamPrompt(
  prompt: string,
  signal?: AbortSignal,
  sessionId?: string,
  dirId?: string,
): AsyncGenerator<StreamChunk> {
  const body: Record<string, string> = { prompt };
  if (sessionId) body.sessionId = sessionId;
  if (dirId) body.dirId = dirId;
  const res = await fetch("/api/prompt", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": API_KEY,
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok || !res.body) {
    throw new Error(`request failed: ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) return;
    buffer += decoder.decode(value, { stream: true });

    const frames = buffer.split("\n\n");
    buffer = frames.pop() ?? "";

    for (const frame of frames) {
      const line = frame.startsWith("data: ") ? frame.slice(6) : frame;
      if (!line.trim()) continue;
      let parsed: Frame;
      try {
        parsed = JSON.parse(line);
      } catch {
        continue;
      }
      if (parsed.type === "token") yield { kind: "text", text: parsed.content };
      else if (parsed.type === "tool") yield { kind: "tool", name: parsed.name };
      else if (parsed.type === "model") yield { kind: "model", name: parsed.name };
      else if (parsed.type === "session") yield { kind: "session", id: parsed.id };
      else if (parsed.type === "done") return;
      else if (parsed.type === "error") throw new Error(parsed.message);
    }
  }
}
