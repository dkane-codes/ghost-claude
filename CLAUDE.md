# Ghost Claude — project context

Mobile-first web app that runs Claude Code on a home PC and is controlled from a
phone over Tailscale. v1 is typed input + streamed text response. Voice (STT/TTS)
is explicitly deferred to v2.

## Architecture

- **Monorepo** via npm workspaces. Two workspaces: `web/` (Vite + React) and
  `server/` (Express).
- **One origin, one port.** `server/` serves the built `web/dist/` and the
  `/api/*` routes on the same port (default 3000). No CORS in prod.
- **Streaming** is SSE. `POST /api/prompt` → `data: {type,content}\n\n` frames.
  Client uses `fetch` + `ReadableStream` (not `EventSource`, because EventSource
  doesn't support POST).
- **Claude integration** is `@anthropic-ai/claude-agent-sdk` — not a CLI spawn.
  `server/src/claude.ts` wraps `query({ prompt, options })` and yields text
  deltas. `includePartialMessages: true` is what gives us token-level streaming;
  if that's off, fall back to whole `assistant` messages.
- **Auth** is a shared secret (`API_SECRET` server-side, `VITE_API_KEY` baked
  into the web build). Header: `x-api-key`. Tailscale is the outer boundary.
- **Permission mode** is `bypassPermissions`. Intentional — this is a remote
  Claude Code interface; the trust boundary is the tailnet + the shared secret,
  not a per-tool prompt (which we have no UI for anyway).

## Key files

- `server/src/index.ts` — Express app, SSE route, static serve.
- `server/src/claude.ts` — Agent SDK → `AsyncGenerator<string>`.
- `server/src/auth.ts` — x-api-key middleware.
- `web/src/App.tsx` — chat state + send loop.
- `web/src/lib/stream.ts` — SSE client, parses `data:` frames.
- `web/src/components/` — `BackgroundCycle`, `MessageList`, `PromptInput`.
- `web/vite.config.ts` — Vite + Tailwind v4 + vite-plugin-pwa. Dev proxy
  `/api` → `localhost:3000`.
- `web/scripts/make_icons.py` — regenerates the three PWA icons.

## Gotchas

- Detect client disconnect with `res.on("close")`, **not** `req.on("close")`.
  In recent Node, the latter fires right after the request body is drained,
  which cancels the SDK mid-stream.
- Any `fixed`-positioned decorative layer needs a non-negative `z-index`; with
  a negative one the body background paints over it in some stacking contexts.
- vite-plugin-pwa 1.x peer-requires Vite ≤ 7. Don't bump Vite past that until
  the plugin catches up.

## Design constraints (carry these into any UI work)

- Greyscale palette with a single vivid green accent (`#22ff88`). No other
  color families.
- Glassmorphism: frosted cards/inputs with `backdrop-filter`, thin hairline
  borders, semi-transparent fills.
- Font Awesome icons only. **No emoji in the UI, ever.**
- Mobile-first, scales up. Safe-area insets matter for iOS.
- Only three UI elements: background, message stream, prompt input. No header,
  no nav, no labels.

## Deferred (v2+)

- Web Speech API (STT + TTS for AirPods).
- Session continuity across requests (each request is a fresh session today).
- Multi-backend switcher in one PWA (for now: one install per laptop).
- `npx` distribution packaging.
