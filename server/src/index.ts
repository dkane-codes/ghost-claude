import "dotenv/config";
import express from "express";
import cors from "cors";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { requireApiKey } from "./auth.js";
import { streamPrompt } from "./claude.js";
import { loadWorkingDirs } from "./dirs.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PORT = Number(process.env.PORT ?? 3000);
const API_SECRET = process.env.API_SECRET;

if (!API_SECRET) {
  console.error("missing API_SECRET in env — refusing to start");
  process.exit(1);
}

const WORKING_DIRS = loadWorkingDirs(process.env.WORKING_DIRS);
const dirById = new Map(WORKING_DIRS.map((d) => [d.id, d]));

const app = express();

app.use(
  cors({
    origin: true,
    credentials: false,
    allowedHeaders: ["Content-Type", "x-api-key"],
  }),
);
app.use(express.json({ limit: "256kb" }));

// Health — unauthenticated, useful for tailnet reachability checks
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "ghost-claude", ts: Date.now() });
});

// Auth-gated endpoints
app.use("/api", requireApiKey(API_SECRET));

app.get("/api/dirs", (_req, res) => {
  res.json(WORKING_DIRS.map(({ id, label, path }) => ({ id, label, path })));
});

app.post("/api/prompt", async (req, res) => {
  const prompt = typeof req.body?.prompt === "string" ? req.body.prompt : "";
  const sessionId =
    typeof req.body?.sessionId === "string" && req.body.sessionId.trim()
      ? req.body.sessionId
      : undefined;
  const requestedDirId =
    typeof req.body?.dirId === "string" && req.body.dirId.trim()
      ? req.body.dirId
      : undefined;
  if (!prompt.trim()) {
    res.status(400).json({ error: "prompt required" });
    return;
  }
  const dir = requestedDirId ? dirById.get(requestedDirId) : WORKING_DIRS[0];
  if (requestedDirId && !dir) {
    res.status(400).json({ error: `unknown dirId: ${requestedDirId}` });
    return;
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  const abort = new AbortController();
  res.on("close", () => {
    if (!res.writableEnded) abort.abort();
  });

  const write = (event: Record<string, unknown>) => {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  try {
    for await (const ev of streamPrompt(prompt, abort.signal, sessionId, dir?.path)) {
      if (ev.kind === "text") write({ type: "token", content: ev.text });
      else if (ev.kind === "tool") write({ type: "tool", name: ev.name });
      else if (ev.kind === "model") write({ type: "model", name: ev.name });
      else if (ev.kind === "session") write({ type: "session", id: ev.id });
    }
    write({ type: "done" });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    write({ type: "error", message });
  }
  res.end();
});

// Static frontend (production). dist is web/dist/ two levels up from server/dist/.
const webDist = path.resolve(__dirname, "../../web/dist");
app.use(express.static(webDist));
app.get(/^(?!\/api).*/, (_req, res) => {
  res.sendFile(path.join(webDist, "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`ghost-claude server listening on 0.0.0.0:${PORT}`);
  console.log(`working dirs: ${WORKING_DIRS.map((d) => d.label).join(", ")}`);
});
