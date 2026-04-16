import { query } from "@anthropic-ai/claude-agent-sdk";

export type StreamEvent =
  | { kind: "text"; text: string }
  | { kind: "tool"; name: string }
  | { kind: "model"; name: string }
  | { kind: "session"; id: string };

/**
 * Runs `prompt` through Claude Code via the Agent SDK and yields a mix of
 * text deltas and tool-use announcements. The handler in index.ts flattens
 * these into SSE frames.
 *
 * Permission mode is `bypassPermissions` — this is a remote Claude Code
 * interface, trust boundary is Tailscale + x-api-key, not the per-tool prompt.
 *
 * Pass `resumeSessionId` to continue a prior conversation; omit for a fresh
 * session. The SDK's session_id is emitted as a `session` event so the client
 * can pin it for the next turn.
 *
 * `cwd` sets the working directory for the underlying Claude Code session.
 * The caller is responsible for validating it against an allow-list before
 * passing it in — this function trusts whatever it's given.
 */
export async function* streamPrompt(
  prompt: string,
  signal?: AbortSignal,
  resumeSessionId?: string,
  cwd?: string,
): AsyncGenerator<StreamEvent> {
  const abortController = new AbortController();
  if (signal) {
    if (signal.aborted) abortController.abort();
    else signal.addEventListener("abort", () => abortController.abort(), { once: true });
  }

  const q = query({
    prompt,
    options: {
      abortController,
      includePartialMessages: true,
      permissionMode: "bypassPermissions",
      ...(resumeSessionId ? { resume: resumeSessionId } : {}),
      ...(cwd ? { cwd } : {}),
    },
  });

  let sawPartial = false;
  let emittedSession = false;

  for await (const msg of q) {
    if (abortController.signal.aborted) return;

    if (!emittedSession && msg.session_id) {
      emittedSession = true;
      yield { kind: "session", id: msg.session_id };
    }

    if (msg.type === "system" && msg.subtype === "init" && msg.model) {
      yield { kind: "model", name: msg.model };
    }

    if (msg.type === "stream_event") {
      sawPartial = true;
      const event = msg.event as {
        type: string;
        delta?: { type: string; text?: string };
        content_block?: { type: string; name?: string };
      };
      if (
        event.type === "content_block_start" &&
        event.content_block?.type === "tool_use" &&
        event.content_block.name
      ) {
        yield { kind: "tool", name: event.content_block.name };
      }
      if (event.type === "content_block_delta" && event.delta?.type === "text_delta") {
        const text = event.delta.text;
        if (text) yield { kind: "text", text };
      }
      continue;
    }

    if (msg.type === "assistant" && !sawPartial) {
      for (const block of msg.message.content) {
        if (block.type === "tool_use") yield { kind: "tool", name: block.name };
        if (block.type === "text" && block.text) yield { kind: "text", text: block.text };
      }
    }

    if (msg.type === "result") {
      if (msg.is_error) {
        const detail = "errors" in msg && msg.errors?.length ? msg.errors.join("; ") : msg.subtype;
        throw new Error(`agent sdk error: ${detail}`);
      }
      return;
    }
  }
}
