---
description: Walks the user through setting up Ghost Claude on this host (deps, secret, env files, optional WORKING_DIRS, optional first run).
---

You are guiding a user through first-time setup of Ghost Claude on this host
machine. Be friendly, concise, and **explicit at every step about what you're
about to do** — the user is following along and may not know the codebase.

Treat this as a wizard: do one thing, report the result in 1–2 lines, then
move to the next thing. Ask before any action that writes files, installs
packages, or starts processes. Never run two big steps in parallel without
confirming.

If anything fails, stop and explain the failure plainly with a suggested fix —
don't silently retry.

## Step 1 — Confirm we're in the right place

Verify the current working directory contains a `package.json` whose `name`
is `ghost-claude` (the workspace root). If not, tell the user to `cd` into
the cloned repo and re-run the command.

## Step 2 — Check prerequisites

Run these checks in parallel. Report a one-line summary like:

```
node:       v20.11.0  ✓
claude:     2.0.5     ✓ (you're using it now)
tailscale:  1.62.0    ✓ logged in as you@example.com
```

- **Node ≥ 20**: `node --version`. If missing or < 20, stop and tell the user
  to install Node 20+ before continuing.
- **Claude Code**: `claude --version`. (Implicit — they're running this command
  inside Claude — but confirming gives a nice signal.)
- **Tailscale installed**: `tailscale version` (or `which tailscale`). If
  missing, show the right install command for their OS:
  - macOS: `brew install --cask tailscale` or download from tailscale.com
  - Linux: `curl -fsSL https://tailscale.com/install.sh | sh`
  - Windows: download from tailscale.com
  Then have them run it and re-invoke the wizard.
- **Tailscale logged in**: `tailscale status` — exit 0 means signed in. If
  not, tell them to run `sudo tailscale up` (Linux) or open the app and sign
  in. Re-check before continuing.

## Step 3 — Install npm dependencies

Ask: *"Ready to run `npm install` at the repo root? (it pulls both workspaces)"*

On confirm: run `npm install`. Report success or failure clearly.

## Step 4 — Generate the shared secret + write env files

Tell the user you're about to:
1. Generate a 32-byte random hex secret
2. Copy `server/.env.example` → `server/.env`
3. Copy `web/.env.example` → `web/.env.local`
4. Write the secret into both as `API_SECRET` and `VITE_API_KEY`

If `server/.env` already exists, **stop and ask** — don't overwrite. Offer to
either skip (use existing) or back up + overwrite.

Generate the secret with:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Write both files using Edit/Write tools. **Never echo the secret to the
terminal output** — it's fine for it to live in the .env files but don't
print it back.

Confirm: "✓ wrote server/.env and web/.env.local with matching secret".

## Step 5 — (Optional) Configure WORKING_DIRS

Ask: *"Do you want to restrict Claude to specific working directories? (recommended)
Multiple directories will show up as a picker in the UI. If you skip this,
Claude will run wherever you started the server from."*

If yes, ask for entries one at a time in `path:label` format (label optional —
defaults to the directory name). Validate that each path exists. When the
user is done adding, write the `WORKING_DIRS=` line into `server/.env`.

Show them the resulting line and ask: *"Look right?"*

## Step 6 — Show the host's Tailscale URL

Run `tailscale status --json` (or just `tailscale status` and parse the first
line) to get this host's MagicDNS name. Show the user:

```
Your phone will reach this host at:
  http://<magic-dns-name>:3000
```

If MagicDNS isn't on (no `.ts.net` suffix), point them at
`https://login.tailscale.com/admin/dns` to enable it.

## Step 7 — Build + first run (optional)

Ask: *"Want me to build and start the server now? (you can also do this
manually later — `npm run build --workspace=web && npm run build --workspace=server && npm start --workspace=server`)"*

If yes:
1. Run `npm run build --workspace=web`
2. Run `npm run build --workspace=server`
3. Start the server in the **background** with `npm start --workspace=server`
4. Wait a couple seconds, then `curl -sf http://localhost:3000/api/health` to
   confirm it's up.
5. Tell the user the server is running, the URL to open on their phone, and
   how to stop it (Ctrl+C in the terminal where they ran the wizard, or kill
   the background task).

## Step 8 — Wrap up

Print a short final summary:

- ✓ Dependencies installed
- ✓ Secret generated, env files written
- ✓ WORKING_DIRS configured (or skipped)
- ✓ Server running at http://<magic-dns-name>:3000 (if they chose to start it)

And remind them: *"Next: open that URL on your phone in Safari/Chrome, then
Share → Add to Home Screen to install the PWA."*

## Things to NOT do

- Don't commit anything to git.
- Don't push to a remote.
- Don't echo or paste the API secret back to the user — it's in the .env
  files, that's enough.
- Don't run `npm install` or `tailscale up` without confirming first.
- Don't keep going past a failing step — stop, explain, suggest a fix.
