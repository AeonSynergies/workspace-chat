## CI gotchas we have hit

### pnpm workspace.yaml
Never create a pnpm-workspace.yaml inside backend/ or any subdirectory. The
monorepo root already manages workspaces. A stray pnpm-workspace.yaml in a
subdirectory causes pnpm 9 to treat it as a workspace root and fail with
"packages field missing or empty".

### pnpm version
CI pins pnpm 9.15.9 via pnpm/action-setup@v3. Always verify locally using
`corepack pnpm@9.15.9` not whatever pnpm is on PATH, which may be a newer
version with different behaviour.

## Architecture overview

```
┌──────────────────────────┐        ┌──────────────────────────────────────┐
│  Frontend (repo root)    │        │  Backend (backend/)                   │
│  React 19 + TanStack     │  tRPC  │  Express                              │
│  Start/Router, Tailwind  │◄──────►│   /trpc        - all typed procedures │
│  v4, Radix UI            │  REST  │   /auth        - login/refresh/logout │
│                           │◄──────►│   /messages    - attachment upload   │
│  src/lib/api.ts (tRPC     │        │   /members,/workspace - avatar/logo  │
│   client + REST wrapper) │        │   /api/sdk     - SDK auth/context     │
│  src/lib/socket.ts        │        │   /webhooks/twilio/*  - inbound SMS/  │
│                           │Socket. │                          voice        │
│                           │  io    │  Socket.io (lib/socket.ts)             │
│                           │◄──────►│   presence, typing, message/call      │
└──────────────────────────┘        │   events, WebRTC signaling relay      │
                                     │                                        │
┌──────────────────────────┐        │  BullMQ workers (queued off Redis):    │
│  packages/sdk (vanilla)  │  REST  │   sms-nudge, sms-broadcast,            │
│  packages/sdk-react      │◄──────►│   call-timeout, contact-invite-expiry, │
│  (3rd-party embeds)      │        │   webhook-delivery, notifications      │
└──────────────────────────┘        └───────────────┬───────────┬────────────┘
                                                     │           │
                                        ┌────────────▼───┐  ┌────▼─────┐
                                        │  PostgreSQL     │  │  Redis    │
                                        │  (Prisma)       │  │ sessions, │
                                        │  11 models -    │  │ presence, │
                                        │  see schema     │  │ BullMQ    │
                                        │  overview below │  │  queues   │
                                        └─────────────────┘  └───────────┘

                External services the backend talks to:
                Twilio (SMS + Voice)  ·  S3 / R2 (attachments, MMS, recordings)  ·  Resend (email)
```

## How to run locally

1. Start Postgres and Redis — either `docker-compose up -d postgres redis`,
   or your own local instances.
2. Copy env files and fill in values (see DEPLOYMENT.md's environment
   variable reference for what each one means):
   ```bash
   cp .env.example .env
   cp backend/.env.example backend/.env
   cp packages/sdk/.env.example packages/sdk/.env
   ```
3. Install dependencies (each of these four is a standalone project — see
   the "pnpm workspace.yaml" gotcha above):
   ```bash
   pnpm install
   (cd backend && pnpm install)
   (cd packages/sdk && pnpm install)
   (cd packages/sdk-react && pnpm install)
   ```
4. Run migrations and (optionally) seed demo data:
   ```bash
   cd backend
   pnpm db:migrate   # prisma migrate dev - interactive, for local dev only
   pnpm db:seed      # demo workspace "Acme Corp", admin@acme.com / Admin1234!
   ```
5. Start the backend (`backend/`): `pnpm dev` — runs on `:3001` by default.
6. Start the frontend (repo root): `pnpm dev` — runs on `:3000` (Vite dev
   server) by default.
7. In development, browse the REST API reference at `http://localhost:3001/docs`
   (Scalar UI over the OpenAPI spec — see `backend/src/lib/swagger.ts`; not
   mounted when `NODE_ENV=production`). tRPC procedures, Socket.io events,
   the auth flow, and the webhook payload format are documented in
   `backend/API.md` instead — see also that file for the SDK integration
   guide.

Twilio SMS/Voice, S3 attachments, and Resend email all degrade gracefully
without credentials configured (the relevant calls throw a clear
"X is not configured" error only when actually invoked) — you don't need
real Twilio/AWS credentials to run the app locally and exercise most
features.

## How to run tests

- **Backend** (`backend/`): `pnpm test` (or `pnpm test:watch` /
  `pnpm test:coverage`). Needs a real Postgres and Redis reachable via
  `DATABASE_URL`/`REDIS_URL` (defaults to `localhost` — see
  `backend/src/tests/globalSetup.ts`, which also runs `prisma migrate deploy`
  against that database before the suite starts). Heavy external
  dependencies (Socket.io emission, BullMQ queues, Twilio, outbound
  webhooks) are mocked globally in `backend/src/tests/setup.ts`; every test
  runs against the real Prisma client and Postgres, with all tables
  truncated between tests.
- **Frontend** (repo root): `pnpm test` (or `pnpm test:watch`). jsdom +
  Testing Library, configured in `vitest.config.ts` (a standalone config,
  not the app's `vite.config.ts` — see that file's own comment for why) and
  `src/tests/setup.ts` (jest-dom matchers, a `matchMedia` polyfill for
  `useIsMobile()`).
- **CI** (`.github/workflows/ci.yml`) runs both, plus each package's
  typecheck/build, against real `postgres:16-alpine`/`redis:7-alpine`
  service containers.

## How to add a new tRPC procedure

1. Add a Zod input schema and a `protectedProcedure` (or `publicProcedure`,
   for something that must work unauthenticated) to the relevant module's
   `router.ts` — e.g. `backend/src/modules/messages/router.ts`. Put the
   actual logic in that module's `service.ts` instead of inline in the
   procedure; routers should stay a thin validation + service-call layer.
2. If it's a new module, export its router from `backend/src/trpc/router.ts`'s
   `appRouter` — every existing module (`auth`, `workspace`, `members`,
   `contacts`, `conversations`, `messages`, `notifications`, `sms`,
   `integrations`, `audit`, `calls`) is already wired up there.
3. The frontend gets the new procedure's types for free through
   `src/lib/api.ts`'s `trpc` client (`AppRouter` is a type-only import from
   `backend/src/trpc/router.ts` — no codegen step, no backend code ends up
   bundled into the frontend).
4. Document it in `backend/API.md`'s tRPC procedures table.
5. If it needs a rate limit that isn't per-IP (express-rate-limit already
   covers plain REST routes), see how `sms.send` does it with a `.use()`
   middleware and `backend/src/lib/rateLimit.ts`'s in-memory limiter.

## How to add a new Socket.io event

**Client → server:** add a `socket.on("your:event", handler)` inside
`handleConnection` in `backend/src/lib/socket.ts`, and add its signature to
`ClientToServerEvents` in the frontend's `src/lib/socket.ts` so
`getSocket()?.emit(...)` stays type-checked.

**Server → client:** emit with
`getSocketServer().to(someRoom(...)).emit("your:event", payload)` from
wherever the triggering logic lives (a service function, another socket
handler, a BullMQ worker), and add its signature to `ServerToClientEvents`
in the frontend's `src/lib/socket.ts`. Pick the right room helper
(`conversationRoom`, `userRoom`, `workspaceRoom`, all exported from
`lib/socket.ts`) — user rooms for per-member data (unread counts, DMs),
conversation rooms for anything every member of a thread should see.

Document the new event in `backend/API.md`'s Socket.io events tables.

## How to add a new settings option

User-level settings/notification-prefs/privacy and workspace call settings
are all free-form `Json?` columns (`User.settings`, `.notificationPrefs`,
`.privacy`, `Workspace.callSettings`) rather than one column per toggle —
there's no migration needed to add a new option:

1. Add the field to the relevant partial Zod schema in
   `backend/src/modules/members/router.ts` (`settingsSchema`,
   `notificationPrefsSchema`, or `privacySchema`) or
   `backend/src/modules/calls/router.ts` (`updateSettings`'s input) —
   these validate only the keys the client sends, merged into the existing
   blob by the corresponding service function.
2. Add the same field to the matching frontend type in `src/types/index.ts`
   (`UserSettings`, `UserNotificationPrefs`, `UserPrivacySettings`, or
   `CallSettingsBlob` — see `src/lib/api.ts`'s comment on why these are
   cast through `unknown` rather than inferred from the tRPC return type).
3. Wire up the actual UI control in the relevant settings screen
   (`src/components/settings/`).

## Database schema overview

11 Prisma models (`backend/prisma/schema.prisma`) — refresh-token sessions
and notifications live in Redis instead, not modeled here:

- **User** — account + profile + free-form `settings`/`notificationPrefs`/`privacy` blobs
- **Workspace** — one per tenant; `callSettings` blob
- **WorkspaceMember** — join table, carries `role` (ADMIN/AUTH_USER/MEMBER/EXTERNAL) and `presence`
- **Contact** — an external (phone-only) party, before/without a full User account
- **Conversation** — PERSON/GROUP/BROADCAST/EXTERNAL; optionally linked to a `Contact` (SMS-only) or an SDK embed context (`contextType`/`externalEntityId`/`context`)
- **ConversationMember** — join table; per-member `unreadCount`/`lastReadAt`/`muted`
- **Message** — text or `CALL_RECORD` type (covers both Twilio phone calls and in-app WebRTC calls); channel is INAPP or SMS
- **Attachment**, **Reaction** — belong to a Message
- **Call** — Twilio phone-call lifecycle tracking (distinct from Message's call-record bubble)
- **Integration** — a connected third-party app; `config` blob holds its API key/webhook config
- **AuditLog** — workspace activity trail

## Known limitations and future work

- **Single workspace per deployment, in a few places.** Inbound SMS
  (`defaultWorkspaceId` in `modules/sms/service.ts`) and a new Socket.io
  connection's room assignment (`lib/socket.ts`) both just take the user's/
  the only workspace's first membership — there's no per-Twilio-number
  workspace routing and no multi-workspace switcher wired into the socket
  layer yet, even though the schema supports multiple workspaces.
- **BullMQ rate limiting and the SDK-send limiter are in-memory,
  per-process** (`lib/rateLimit.ts`) — fine for a single backend instance,
  but wouldn't enforce a real shared limit across multiple replicas without
  moving that state into Redis.
- **Two separate S3 clients/buckets** (`lib/s3.ts` for chat attachments vs.
  `lib/storage.ts` for re-hosted inbound MMS) with different env var names
  (`AWS_S3_BUCKET`/`AWS_REGION` vs. `S3_BUCKET`/`S3_REGION`) — historical,
  not a deliberate split; see DEPLOYMENT.md's env var reference.
- **2FA isn't enforced at login** — the TOTP secret/enable/disable
  procedures exist (`auth.generateTwoFactorSecret` etc.) but there's no
  login-time step-up challenge yet, only the settings screen.
- **No automated migration for existing deployments' historical schema
  drift** — `backend/prisma/migrations/` starts from a single `init`
  migration generated for this phase; earlier phases ran against the
  schema via ad-hoc `db push`/`migrate dev`, so a deployment with data from
  before this phase should be diffed against `init` before applying it.
- **SQL injection:** not a concern in this codebase today — every database
  access goes through Prisma Client, which parameterises all queries (including
  the raw `$executeRawUnsafe` truncate in `backend/src/tests/setup.ts`, which
  only ever interpolates a hardcoded table-name list, never request input).
  Keep it that way: never build a query string by concatenating unsanitized
  input, even via Prisma's `$queryRawUnsafe`/`$executeRawUnsafe` escape hatches.
