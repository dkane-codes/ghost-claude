# Ghost Claude

Remote Claude Code from your phone. Type a prompt, it runs on a laptop you own,
the response streams back. Tailscale glues the two together — no port
forwarding, no cloud, your code never leaves your machine.

## What you'll need

- A laptop or desktop you can leave running (this is the "host")
- Node 20 or newer on the host
- [Claude Code](https://docs.claude.com/claude-code) installed and signed in
  on the host — `claude --version` should work. Ghost Claude reuses that auth.
- A [Tailscale](https://tailscale.com) account (free), installed on the host
  and on your phone

## Set up Tailscale

Tailscale is a free private network that lets your phone talk directly to
your laptop. Nothing gets exposed to the public internet.

1. **Sign up** at [tailscale.com](https://tailscale.com) — free for personal
   use, sign in with Google/GitHub/etc.
2. **Install on the host:**
   - macOS: download the app from the website (or `brew install --cask tailscale`)
   - Windows: download the installer from the website
   - Linux: `curl -fsSL https://tailscale.com/install.sh | sh`, then
     `sudo tailscale up`
3. **Install on your phone** from the iOS App Store or Google Play Store, and
   sign in with the same account.
4. **Check it worked.** On the host, run `tailscale status`. You should see
   your phone listed.
5. **Note the host's name** — the first column of `tailscale status` for the
   host machine, something like `your-laptop.tail-xxxx.ts.net`. You'll use
   this URL on your phone later.

If MagicDNS isn't already on, enable it at
[login.tailscale.com/admin/dns](https://login.tailscale.com/admin/dns) — that's
what gives the host a friendly hostname instead of a raw IP.

## Install Ghost Claude — the easy way

Since you're already running Claude Code, the project ships a setup wizard
as a slash command. It checks your prereqs, installs deps, generates the
shared secret, writes both env files, optionally configures `WORKING_DIRS`,
and (if you want) builds and starts the server for you.

```sh
git clone https://github.com/dkane-codes/ghost-claude.git
cd ghost-claude
claude
```

Then in Claude Code, type:

```
/ghost-claude-setup
```

Follow the prompts. Skip ahead to **[Use it from your phone](#use-it-from-your-phone)**
when it finishes.

## Install Ghost Claude — manually

If you'd rather do it by hand, here are the same steps:

```sh
git clone https://github.com/dkane-codes/ghost-claude.git
cd ghost-claude
npm install
```

Generate a shared secret and write it to both env files:

```sh
SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")

cp server/.env.example server/.env
cp web/.env.example web/.env.local

sed -i "s|^API_SECRET=.*|API_SECRET=$SECRET|" server/.env
sed -i "s|^VITE_API_KEY=.*|VITE_API_KEY=$SECRET|" web/.env.local
```

(Optional) tell the server which directories Claude is allowed to run in.
Edit `server/.env` and uncomment / edit the `WORKING_DIRS` line:

```
WORKING_DIRS=/path/to/project-a:Project A,/path/to/project-b:Project B
```

If you skip this, Claude runs in whatever directory you started the server
from. Multiple entries show up as a directory picker in the UI.

Build once, then start the server:

```sh
npm run build --workspace=web
npm run build --workspace=server
npm start --workspace=server
```

The host now serves the whole app on port `3000`. Keep it alive however you
like — a `tmux` session works fine, or `pm2 start server/dist/index.js` if you
want it to auto-restart.

## Use it from your phone

1. Make sure Tailscale is connected on your phone.
2. Open `http://<your-host-name>:3000` in iOS Safari or Android Chrome
   (the host name from the Tailscale step above).
3. Share → **Add to Home Screen**. It launches full-screen as a PWA.

That's it. Tap the icon, type a prompt, watch Claude work.

## Multiple machines

To remote into a second laptop, repeat the install on it and add the second
PWA to your phone's home screen as a separate icon. One install per host.

## Dev (if you're hacking on Ghost Claude itself)

Two terminals:

```sh
npm run dev --workspace=server   # Express on :3000
npm run dev --workspace=web      # Vite on :5173 (proxies /api to :3000)
```

Open `http://localhost:5173`.

Note: `tsx watch` only watches `.ts` files, so if you edit `server/.env`
you need to restart the server process manually (Ctrl+C, `npm run dev` again).

## Security

- The `x-api-key` header check is belt-and-suspenders. **Tailscale is the real
  boundary** — never expose port `3000` to the public internet.
- `API_SECRET` and `VITE_API_KEY` must match. The web build bakes the key in,
  so rotating the secret means rebuilding the web workspace.
- The server runs Claude Code in `bypassPermissions` mode. That's the point
  (it IS Claude Code, remotely), but only point `WORKING_DIRS` at repos you
  trust Claude to edit and run commands in.
