import type { Message } from "../components/MessageList";

const STORAGE_KEY = "ghost-claude:v1:state";

export type PersistedState = {
  messages: Message[];
  sessionId: string | null;
  sessionStartedAt: number | null;
  model: string | null;
  activeDirId: string | null;
};

type StoredShape = PersistedState & { v: 1 };

/**
 * Hydrates conversation state from localStorage. Strips any partially-streamed
 * assistant placeholders so the UI doesn't render an empty bubble + caret on
 * load. Returns null if nothing is saved or the saved blob is unreadable.
 */
export function load(): PersistedState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredShape;
    if (parsed.v !== 1 || !Array.isArray(parsed.messages)) return null;
    const messages = parsed.messages
      .filter(
        (m) =>
          !(m.role === "assistant" && (!m.content || m.content.trim() === "")),
      )
      .map((m) => ({ ...m, streaming: false, tool: undefined }));
    return {
      messages,
      sessionId: parsed.sessionId ?? null,
      sessionStartedAt: parsed.sessionStartedAt ?? null,
      model: parsed.model ?? null,
      activeDirId: parsed.activeDirId ?? null,
    };
  } catch {
    return null;
  }
}

export function save(state: PersistedState): void {
  try {
    const cleaned: StoredShape = {
      v: 1,
      messages: state.messages.map(({ id, role, content, tool }) => ({
        id,
        role,
        content,
        ...(tool ? { tool } : {}),
      })),
      sessionId: state.sessionId,
      sessionStartedAt: state.sessionStartedAt,
      model: state.model,
      activeDirId: state.activeDirId,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
  } catch {
    // Storage may be full or disabled (private mode etc.) — drop silently.
  }
}

export function clear(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
