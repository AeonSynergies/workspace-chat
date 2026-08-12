# Workspace Chat Backend API

This document covers everything that isn't a plain REST endpoint with a URL
and HTTP method: tRPC procedures, Socket.io events, the auth flow, and the
outbound webhook payload format. Plain REST endpoints (Twilio webhooks, SDK
auth/context, file uploads, health) are documented as an OpenAPI spec and
browsable at `GET /docs` when running in development (see `src/lib/swagger.ts`
— it's not mounted in production).

## Authentication flow

1. **Login** — `POST /auth/login` with `{ email, password, deviceLabel? }`
   returns `{ accessToken, refreshToken, user }`. `accessToken` is a
   short-lived JWT (`JWT_ACCESS_TTL`, default 15m); `refreshToken` is a
   longer-lived JWT (`JWT_REFRESH_TTL_DAYS`, default 7d) whose validity is
   tracked in Redis (`session:<id>`), not just its own expiry.
2. **Authenticated requests** — every tRPC procedure and REST route below
   expects `Authorization: Bearer <accessToken>`. tRPC's `createContext`
   (`src/trpc/context.ts`) decodes it into `ctx.user`; procedures built on
   `protectedProcedure` (`src/trpc/trpc.ts`) throw `UNAUTHORIZED` if it's
   missing or invalid.
3. **Refresh** — `POST /auth/refresh` with `{ refreshToken }` returns a new
   token pair and **rotates** the refresh token: the presented one is
   invalidated immediately, so a replayed (already-used) refresh token
   always fails with 401.
4. **Logout** — `POST /auth/logout` with `{ refreshToken }` invalidates that
   session. Returns `204` unconditionally (even for an already-invalid
   token — logout is idempotent).
5. **2FA** (`auth.generateTwoFactorSecret` / `verifyTwoFactorSetup` /
   `disableTwoFactor` tRPC procedures) layers a TOTP secret onto the
   account; it isn't currently enforced at login (there's no login-time
   step-up in this phase) — only the settings screen surfaces it today.
6. **SDK auth** — third-party host apps embedding `packages/sdk` don't have
   a Workspace Chat password. They call `POST /api/sdk/auth/exchange` with
   `{ apiKey, hostUserId, hostUserName? }`; the backend resolves `apiKey`
   against a connected `Integration.config.apiKey`, upserts a bridged
   `User` (a deterministic synthetic email — see `bridgeEmail` in
   `src/modules/integrations/sdk-router.ts`), and returns a normal
   access/refresh token pair for that user. From then on the embed makes
   ordinary authenticated requests as that bridged user.

## tRPC procedures

Mounted at `/trpc` (`createExpressMiddleware`, `src/trpc/router.ts`). All
procedures below are `protectedProcedure` (require a valid access token)
unless noted. Inputs are the Zod schema each procedure validates; outputs
are whatever the underlying Prisma call returns unless summarized.

### `auth` (`src/modules/auth/trpc-router.ts`)

| Procedure | Input | Output |
|---|---|---|
| `changePassword` | `{ currentPassword, newPassword (min 8) }` | `void` |
| `getSessions` | — | `Array<Session & { current: boolean }>` |
| `revokeSession` | `{ sessionId }` | `void` (throws if you target your own current session) |
| `generateTwoFactorSecret` | — | `{ secret, otpauthUrl }` |
| `verifyTwoFactorSetup` | `{ code (6 digits) }` | `void` |
| `disableTwoFactor` | `{ code (6 digits) }` | `void` |

### `workspace` (`src/modules/workspace/router.ts`)

| Procedure | Input | Output |
|---|---|---|
| `list` | — | `Workspace[]` the caller belongs to |
| `get` | `{ workspaceId }` | `Workspace` |
| `update` | `{ workspaceId, name?, slug?, color?, initials? }` | `Workspace` |
| `checkSlugAvailable` | `{ slug, excludeWorkspaceId? }` | `boolean` |
| `sendInvites` | `{ workspaceId, invites: [{ email, name, role? }] }` | invite results |
| `completeOnboarding` | `{ workspaceId }` | `Workspace` |
| `getOnboardingStatus` | `{ workspaceId }` | `{ completed: boolean }`-shaped status |

### `members` (`src/modules/members/router.ts`)

| Procedure | Input | Output |
|---|---|---|
| `list` | `{ workspaceId }` | members list |
| `me` | — | the caller's `User` record |
| `updateProfile` | `{ name?, bio? (≤280 chars), avatarUrl?, phone?, timezone?, language? }` | updated `User` |
| `updateSettings` | partial `{ theme, density, fontSize, sendOnEnter, showReadReceipts, messageSound, callRingtone }` | updated `User` |
| `updateNotificationPrefs` | partial `{ desktopEnabled, emailEnabled, smsEnabled, emailFrequency, inactivityThresholdMinutes }` | updated `User` |
| `updatePrivacy` | partial `{ profileVisibility, presenceVisibility, readReceiptsEnabled }` | updated `User` |
| `muteConversation` | `{ conversationId, muted }` | updated membership |
| `listMutedConversations` | — | muted conversation rows |
| `invite` | `{ workspaceId, email, name }` | invited member |
| `updateRole` | `{ memberId, role: ADMIN\|AUTH_USER\|MEMBER\|EXTERNAL }` | updated member |
| `remove` | `{ memberId }` | `void` |

### `contacts` (`src/modules/contacts/router.ts`)

| Procedure | Input | Output |
|---|---|---|
| `list` | `{ workspaceId }` | `Contact[]` |
| `create` | `{ workspaceId, name, phone, color, initials }` | `Contact` (status `"Invite Sent"`) |
| `resendInvite` | `{ contactId }` | `Contact` |
| `delete` | `{ contactId }` | `void` |
| `sendInvite` | `{ contactId }` | `void` — sends a 7-day workspace-invite SMS link |
| `upgradeToExternal` | `{ contactId }` | `void` — promotes a Contact to an EXTERNAL workspace member |

### `conversations` (`src/modules/conversations/router.ts`)

| Procedure | Input | Output |
|---|---|---|
| `list` | `{ workspaceId }` | conversations for the caller |
| `get` | `{ conversationId }` | `Conversation` |
| `create` | `{ workspaceId, name, type: PERSON\|GROUP\|BROADCAST\|EXTERNAL, defaultChannel: INAPP\|SMS, initials, color, subtitle?, isExternal?, memberIds }` | `Conversation` |
| `markRead` | `{ conversationId }` | `void` |
| `updateChannel` | `{ conversationId, channel: INAPP\|SMS }` | `Conversation` |

### `messages` (`src/modules/messages/router.ts`)

| Procedure | Input | Output |
|---|---|---|
| `list` | `{ conversationId, limit? (1-200), cursor? }` | `Message[]`, oldest→newest |
| `send` | `{ conversationId, channel: INAPP\|SMS, text, replyToId? }` | created `Message` |
| `react` | `{ messageId, emoji, remove? }` | `{ removed: true }` or `{ removed: false, reaction }` |
| `thread` | `{ parentMessageId }` | thread replies |
| `replyToThread` | `{ parentMessageId, channel: INAPP\|SMS, text }` | created `Message` |

### `sms` (`src/modules/sms/router.ts`)

| Procedure | Input | Output |
|---|---|---|
| `send` | `{ conversationId, messageId, body, mediaUrl? }` | `void` — dispatches an already-created message over Twilio. **Rate-limited to 60/min per workspace** (`TOO_MANY_REQUESTS` beyond that). |
| `broadcast` | `{ conversationId, body, mediaUrl? }` | `number` (recipient count) — queues one job per recipient |
| `getStatus` | `{ messageId }` | `"SENT" \| "DELIVERED" \| "READ" \| "FAILED"` |

### `notifications` (`src/modules/notifications/router.ts`)

| Procedure | Input | Output |
|---|---|---|
| `list` | — | the caller's notifications |
| `markRead` | `{ notificationId }` | `void` |
| `markAllRead` | — | `void` |

### `integrations` (`src/modules/integrations/router.ts`)

Internal admin management of connected apps — distinct from the public SDK
REST endpoints under `/api/sdk` (see the SDK integration guide below).

| Procedure | Input | Output |
|---|---|---|
| `list` | `{ workspaceId }` | `Integration[]` |
| `connect` | `{ workspaceId, name, provider }` | `Integration` (status `"connected"`) |
| `disconnect` | `{ integrationId }` | `Integration` (status `"disconnected"`) |

### `audit` (`src/modules/audit/router.ts`)

| Procedure | Input | Output |
|---|---|---|
| `list` | `{ workspaceId, limit? (1-500) }` | `AuditLog[]`, newest first |

### `calls` (`src/modules/calls/router.ts`)

| Procedure | Input | Output |
|---|---|---|
| `getAccessToken` | — | `{ token }` — a Twilio Voice SDK access token for the caller's workspace |
| `initiate` | `{ conversationId, to }` | `{ callSid }` — dials `to` from `TWILIO_CALLER_ID` |
| `end` | `{ callSid }` | `void` |
| `getHistory` | `{ conversationId, limit? (1-100), cursor? }` | `Call[]` |
| `initiateGroup` | `{ conversationId }` | `string` (conference name) |
| `getSettings` | `{ workspaceId }` | `Workspace.callSettings` blob |
| `updateSettings` | `{ workspaceId, inAppCallsEnabled?, phoneCallsEnabled?, recordingEnabled?, groupCallsEnabled? }` | updated settings blob |

## Socket.io events

Connect with `io(API_URL, { auth: { token: accessToken } })` — the server's
`io.use()` middleware (`src/lib/socket.ts`) verifies the access token on
every (re)connect and rejects the connection if it's missing/invalid. On
connect, the socket auto-joins its user room, its workspace room (first
membership), and a room per conversation it's a member of.

### Client → server

| Event | Payload | Notes |
|---|---|---|
| `conversation:join` | `conversationId: string` | Join a conversation's room (e.g. when opening a thread not already joined at connect time) |
| `conversation:leave` | `conversationId: string` | |
| `message:send` | `{ conversationId, channel: "INAPP"\|"SMS", text, replyToId? }` | Same effect as the `messages.send` tRPC mutation |
| `message:read` | `{ conversationId }` | Marks all unread messages in the conversation read for the caller |
| `typing:start` / `typing:stop` | `{ conversationId }` | Relayed to everyone else in the conversation room |
| `presence:heartbeat` | `{ status?: "online"\|"away" }` | Refreshes the caller's presence TTL in Redis |
| `call:initiate` | `{ conversationId, callType: "audio"\|"video", targetUserIds: string[] }`, ack callback `(result: { callId }) => void` | Starts an in-app WebRTC call |
| `call:accept` / `call:decline` / `call:end` | `{ callId }` | In-app call lifecycle |
| `call:signal` | `{ targetUserId, signal }` | WebRTC signaling relay (offer/answer/ICE candidates) between two peers |

### Server → client

| Event | Payload | Notes |
|---|---|---|
| `message:new` | `Message` | New message in a joined conversation |
| `message:updated` | `Message` | Status change (delivered/read/failed) or reaction-triggered refetch |
| `message:reaction` | `{ reaction: { messageId, userId, emoji }, removed: boolean }` | |
| `typing:start` / `typing:stop` | `{ conversationId, userId }` | |
| `presence:update` | `{ workspaceId, userId, status, lastSeen }` | |
| `conversation:updated` | `{ conversationId, unreadCount, lastMessage? }` | Sent to each member's own room (unread counts are per-member) |
| `conversation:channel-changed` | `{ conversationId, channel, changedAt }` | |
| `attachment:new` | `Attachment` | |
| `call:incoming` | `{ callId, callType, conversationId, fromUserId, from: { name, initials, color } }` | |
| `call:accepted` / `call:declined` / `call:ended` | `{ callId, by }` | |
| `call:missed` | `{ callId }` | Fired by the call-timeout worker if nobody answers within 30s |
| `call:signal` | `{ fromUserId, signal }` | |
| `call:updated` | `{ callId, status, duration? }` | Twilio phone-call lifecycle (see `calls.initiate`/status webhook) |

## Webhook payload format and signing

Outbound webhooks (to integrations your workspace has connected, not to be
confused with the inbound Twilio webhooks under `/webhooks/twilio/*`
documented in `GET /docs`) are queued per-integration by
`deliverWebhook()` (`src/modules/integrations/webhooks.ts`) whenever one of
these events happens, and delivered by a BullMQ worker with up to 4 attempts
(exponential backoff):

- `message.created`
- `sms.sent`
- `sms.received`
- `contact.created`
- `conversation.created`

Each connected `Integration` opts in via `Integration.config`:

```json
{
  "webhookUrl": "https://your-app.example.com/webhooks/workspace-chat",
  "webhookSecret": "whsec_...",
  "subscribedEvents": ["message.created", "sms.received"]
}
```

Delivery is an HTTP `POST` to `webhookUrl` with:

```json
{
  "event": "message.created",
  "payload": { "...": "the event's own data, e.g. the created Message" },
  "deliveredAt": "2026-01-01T00:00:00.000Z"
}
```

and headers:

```
Content-Type: application/json
X-Workspace-Event: message.created
X-Workspace-Signature: sha256=<hex HMAC-SHA256 of the raw JSON body, keyed with webhookSecret>
```

Verify it the same way Twilio/Stripe webhooks are verified: recompute the
HMAC over the exact raw request body using your `webhookSecret`, and compare
it to `X-Workspace-Signature` with a constant-time comparison. Reject
anything that doesn't match. A non-2xx response is treated as a failed
attempt and retried.

## SDK integration guide

`packages/sdk` (framework-agnostic) and `packages/sdk-react` (React
bindings) let a host app (ERP/CRM/ATS/Dispatch/Fleet, per the Connected Apps
list) embed Workspace Chat against one of its own entities (a deal, a
ticket, a shipment, ...).

1. **Connect the integration** once, via the `integrations.connect` tRPC
   procedure (or the Settings UI) — this creates an `Integration` row. Set
   `config.apiKey` on it (however your admin tooling does that) so the SDK
   can authenticate.
2. **Exchange the API key for a session**: the SDK calls
   `POST /api/sdk/auth/exchange` with `{ apiKey, hostUserId, hostUserName? }`
   and gets back `{ accessToken, refreshToken, workspaceId, user }`. See
   "SDK auth" under Authentication flow above for how the identity bridging
   works.
3. **Attach (or create) a conversation for the current entity**:
   - `GET /api/sdk/context/:entityType/:entityId` looks up an existing
     conversation linked to that entity (404 if none yet).
   - `POST /api/sdk/context` with `{ entityType, entityId, entityName, metadata? }`
     creates one if it doesn't exist yet (idempotent — returns the existing
     one with `created: false` if you call it again).
4. **Render the embed** using the returned `accessToken` — from here it's
   the same Socket.io connection + tRPC calls any other client uses,
   scoped to that one conversation. See `packages/sdk/README.md` and
   `packages/sdk-react`'s components for the embed/theming/context-card API
   itself.

Every `/api/sdk/*` route past `/auth/exchange` requires that bridged access
token (`sdkRouter.use(verifyToken)` in `src/modules/integrations/sdk-router.ts`).
