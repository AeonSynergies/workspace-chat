# Deployment Guide

Production deployment for Workspace Chat: a TanStack Start frontend
(repo root) and an Express + tRPC + Socket.io backend (`backend/`), backed by
PostgreSQL, Redis, Twilio, and S3-compatible object storage.

## Prerequisites

- Node.js 20+
- pnpm 9+ (pinned to `9.15.9` — see CLAUDE.md's "pnpm version" gotcha; use
  `corepack prepare pnpm@9.15.9 --activate` rather than whatever `pnpm` is
  already on `PATH`)
- PostgreSQL 16+
- Redis 7+
- A Twilio account with SMS and Voice enabled (Account SID/Auth Token, a
  phone number, an API Key, and a TwiML App)
- An S3-compatible bucket (AWS S3 or Cloudflare R2) for chat attachments and
  re-hosted inbound MMS media
- A domain with a valid SSL certificate for both the frontend and backend
  (Twilio webhooks and the browser's WebRTC/Socket.io connections both
  require HTTPS/WSS in production)

## Steps (bare-metal / VM)

1. **Clone the repo and install dependencies.** The frontend (root),
   `backend/`, `packages/sdk`, and `packages/sdk-react` are four separate,
   standalone projects — each has its own `package.json` and lockfile and
   needs its own `pnpm install` (see CLAUDE.md's "pnpm workspace.yaml"
   gotcha for why there's no root `pnpm-workspace.yaml` tying them together):

   ```bash
   pnpm install
   (cd backend && pnpm install)
   (cd packages/sdk && pnpm install)
   (cd packages/sdk-react && pnpm install)
   ```

2. **Copy `.env.example` files and fill in real values:**

   ```bash
   cp .env.example .env
   cp backend/.env.example backend/.env
   cp packages/sdk/.env.example packages/sdk/.env
   ```

   See the environment variable reference below for what every value means.

3. **Run database migrations:**

   ```bash
   cd backend && pnpm exec prisma migrate deploy
   ```

   (`pnpm db:migrate` runs `prisma migrate dev`, which is for local
   development — it can prompt for a migration name and isn't meant for
   production. `migrate deploy` applies the already-committed migrations in
   `backend/prisma/migrations/` non-interactively.)

4. **Seed the database** (optional — creates a demo workspace, users,
   conversations, contacts, and integrations; skip this in a real
   production deployment, it's meant for local dev/demo):

   ```bash
   pnpm db:seed
   ```

5. **Build the frontend:**

   ```bash
   NITRO_PRESET=node-server pnpm build
   ```

   `NITRO_PRESET=node-server` is required — the bundled TanStack Start/Nitro
   config (`vite.config.ts`) defaults to the `cloudflare-module` preset,
   which builds fine but produces a Cloudflare Worker, not something `node`
   can run (the process exits immediately without binding a port). Skip the
   override only if you're deploying to Cloudflare Workers instead of the
   `node .output/server/index.mjs` step below.

6. **Build the backend:**

   ```bash
   cd backend && pnpm build
   ```

7. **Start the backend:**

   ```bash
   cd backend && NODE_ENV=production node dist/server.js
   ```

8. **Start the frontend:**

   ```bash
   NODE_ENV=production node .output/server/index.mjs
   ```

Run steps 7 and 8 under a process manager (systemd, pm2, etc.) so they
restart on crash and start on boot. Put a reverse proxy (nginx, Caddy, an
ALB, ...) in front of both for TLS termination; the backend's
`app.set("trust proxy", true)` (see `backend/src/server.ts`) already trusts
`X-Forwarded-*` headers from it — this matters for both Twilio's webhook
signature verification (computed over the exact URL Twilio hit) and for
`req.ip`-based rate limiting.

## Docker deployment

`docker-compose.yml` at the repo root brings up Postgres, Redis, the backend,
and the frontend together — see `backend/Dockerfile` and the root
`Dockerfile` for how each image is built.

```bash
docker-compose up -d --build
docker-compose exec backend pnpm exec prisma migrate deploy
docker-compose exec backend pnpm db:seed   # optional, see step 4 above
```

The compose file's `backend`/`frontend` services are configured for local
development against the bundled Postgres/Redis containers (plain-text
default credentials, `NODE_ENV=production` build but no TLS). For a real
production deployment, override its environment with real secrets (via an
env file or your orchestrator's secret store) and put the compose stack
behind a TLS-terminating reverse proxy — don't expose `postgres`'s or
`redis`'s ports publicly.

## Twilio configuration

In the Twilio Console, set these webhook URLs on your phone number and
TwiML App (all must be publicly reachable over HTTPS):

| Purpose | Where to set it | URL |
|---|---|---|
| Inbound SMS/MMS | Phone number → Messaging → "A message comes in" | `https://yourdomain.com/webhooks/twilio/inbound` |
| SMS delivery status | Set per-message via `statusCallback` (automatic — built from `BACKEND_URL`, see `modules/sms/service.ts`) | `https://yourdomain.com/webhooks/twilio/status?messageId=...` |
| Inbound voice call | Phone number → Voice → "A call comes in" | `https://yourdomain.com/webhooks/twilio/voice` |
| Outbound Voice SDK call (TwiML App) | TwiML App (`TWILIO_TWIML_APP_SID`) → Voice → "Request URL" | `https://yourdomain.com/webhooks/twilio/voice/app` |
| Call status | Set per-call via `statusCallback` (automatic, same pattern as SMS status) | `https://yourdomain.com/webhooks/twilio/voice/status` |
| Call recording ready | Set per-call if recording is enabled | `https://yourdomain.com/webhooks/twilio/voice/recording` |

Every one of these routes verifies Twilio's `X-Twilio-Signature` header
against `TWILIO_AUTH_TOKEN` (`modules/sms/twilio.ts` `validateWebhook`) and
rejects the request with `403` if it's missing or doesn't match — so
`BACKEND_URL` must be the exact public HTTPS URL Twilio is configured to
hit, scheme and host included.

## Environment variables reference

### Backend (`backend/.env`)

| Variable | Required | Example | Description |
|---|---|---|---|
| `DATABASE_URL` | required | `postgresql://user:pass@host:5432/workspace_chat` | Postgres connection string (Prisma) |
| `REDIS_URL` | required | `redis://host:6379` | Redis connection string (sessions, presence, BullMQ) |
| `NODE_ENV` | required | `production` | `production` → JSON logs, no `/docs`; anything else → pretty logs, `/docs` mounted |
| `PORT` | optional | `3001` | HTTP port (default `3001`) |
| `BACKEND_URL` | required in production | `https://api.yourdomain.com` | This backend's own public URL — builds Twilio status-callback URLs |
| `FRONTEND_URL` | required in production | `https://yourdomain.com` | Used to build workspace-invite SMS links |
| `CORS_ORIGINS` | required | `https://yourdomain.com` | Comma-separated list of allowed frontend origins |
| `JWT_ACCESS_SECRET` | required | — | Signs access tokens (15 min default TTL) |
| `JWT_REFRESH_SECRET` | required | — | Signs refresh tokens (7 day default TTL) |
| `JWT_ACCESS_TTL` | optional | `15m` | Access token lifetime |
| `JWT_REFRESH_TTL_DAYS` | optional | `7` | Refresh token lifetime, in days |
| `JWT_INVITE_SECRET` | optional | — | Signs workspace-invite links; falls back to `JWT_ACCESS_SECRET` if unset — set a distinct value in production |
| `TWILIO_ACCOUNT_SID` | required for SMS/Voice | — | Twilio account SID |
| `TWILIO_AUTH_TOKEN` | required for SMS/Voice | — | Twilio auth token — also verifies inbound webhook signatures |
| `TWILIO_PHONE_NUMBER` | required for SMS | `+15550000000` | Twilio number SMS is sent from |
| `TWILIO_API_KEY_SID` | required for Voice | — | Twilio API Key SID (Voice access tokens are signed with an API key, not the account auth token) |
| `TWILIO_API_KEY_SECRET` | required for Voice | — | Twilio API Key secret |
| `TWILIO_TWIML_APP_SID` | required for Voice | — | TwiML App SID (its Voice Request URL is `/webhooks/twilio/voice/app`) |
| `TWILIO_CALLER_ID` | required for Voice | `+15550000000` | Caller ID used for outbound Voice SDK / server-initiated calls |
| `RESEND_API_KEY` | optional | — | Resend API key for transactional email |
| `RESEND_FROM_EMAIL` | optional | `notifications@workspace.app` | From address for transactional email |
| `AWS_REGION` | optional | `us-east-1` | Region for the chat-attachments S3 client (`lib/s3.ts`) |
| `AWS_S3_BUCKET` | required for attachments | — | Bucket for chat attachments |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | required unless using an instance role | — | Shared by both S3 clients below |
| `S3_BUCKET` | required for inbound MMS | — | Bucket for re-hosted inbound MMS media (`lib/storage.ts`) — historically a separate client/bucket from `AWS_S3_BUCKET`; point it at the same bucket unless you have a reason to split them |
| `S3_REGION` | optional | `us-east-1` | Region for that same client |
| `LOG_LEVEL` | optional | `info` | Overrides the default pino level (`info` in production, `debug` in development) |

### Frontend (`.env` at repo root)

| Variable | Required | Example | Description |
|---|---|---|---|
| `VITE_API_URL` | required | `https://api.yourdomain.com` | Backend base URL for REST/tRPC calls and the Socket.io connection |
| `VITE_SOCKET_URL` | optional | `https://api.yourdomain.com` | Only needed if Socket.io is served from a different host than `VITE_API_URL`; defaults to it |
| `VITE_APP_NAME` | optional | `Workspace` | Display name shown in the UI shell |
| `VITE_STUN_SERVER` | optional | `stun:stun.l.google.com:19302` | WebRTC STUN server for in-app calls; defaults to a public Google STUN server |
| `VITE_TURN_SERVER` / `VITE_TURN_USERNAME` / `VITE_TURN_CREDENTIAL` | recommended in production | — | TURN server for calls between peers behind restrictive NATs/firewalls — no default, calls between such peers will fail without one |

### SDK (`packages/sdk/.env`)

| Variable | Required | Example | Description |
|---|---|---|---|
| `VITE_SDK_API_URL` | optional | `https://api.yourdomain.com` | Documents which backend a local example/demo app embedding the SDK should point at |
