import { Redis } from "ioredis";
import { redis } from "../../lib/redis.js";
import { getSocketServer, workspaceRoom } from "../../lib/socket.js";
import { logger } from "../../lib/logger.js";

const PRESENCE_TTL_SECONDS = 35;

export type PresenceStatus = "online" | "away" | "offline";
export type PresenceRecord = { status: PresenceStatus; lastSeen: string };

function presenceKey(workspaceId: string, userId: string): string {
  return `presence:${workspaceId}:${userId}`;
}

function emitPresenceUpdate(workspaceId: string, userId: string, record: PresenceRecord): void {
  getSocketServer()
    .to(workspaceRoom(workspaceId))
    .emit("presence:update", { workspaceId, userId, ...record });
}

// Client heartbeats (and initial connect) call this with "online"; going to
// the background tab calls it with "away". Either way it resets the TTL, so
// only a stopped heartbeat - not merely being "away" - eventually expires
// the key and flips someone to offline (see subscribeToPresenceExpiry).
export async function setPresence(
  workspaceId: string,
  userId: string,
  status: Exclude<PresenceStatus, "offline">,
): Promise<void> {
  const record: PresenceRecord = { status, lastSeen: new Date().toISOString() };
  await redis.set(
    presenceKey(workspaceId, userId),
    JSON.stringify(record),
    "EX",
    PRESENCE_TTL_SECONDS,
  );
  await touchLastActive(workspaceId, userId);
  emitPresenceUpdate(workspaceId, userId, record);
}

// Explicit "I'm leaving" path (graceful socket disconnect) - deletes the key
// and emits immediately, rather than waiting out the TTL.
export async function markOffline(workspaceId: string, userId: string): Promise<void> {
  await redis.del(presenceKey(workspaceId, userId));
  emitPresenceUpdate(workspaceId, userId, {
    status: "offline",
    lastSeen: new Date().toISOString(),
  });
}

export async function getPresence(workspaceId: string, userId: string): Promise<PresenceRecord> {
  const raw = await redis.get(presenceKey(workspaceId, userId));
  return raw
    ? (JSON.parse(raw) as PresenceRecord)
    : { status: "offline", lastSeen: new Date(0).toISOString() };
}

export async function listWorkspacePresence(
  workspaceId: string,
): Promise<Record<string, PresenceRecord>> {
  const keys = await redis.keys(presenceKey(workspaceId, "*"));
  if (keys.length === 0) return {};
  const values = await redis.mget(...keys);
  const result: Record<string, PresenceRecord> = {};
  keys.forEach((key, i) => {
    const userId = key.slice(presenceKey(workspaceId, "").length);
    const raw = values[i];
    if (raw) result[userId] = JSON.parse(raw) as PresenceRecord;
  });
  return result;
}

function lastActiveKey(workspaceId: string, userId: string): string {
  return `last_active:${workspaceId}:${userId}`;
}

// Backs the SMS nudge queue's inactivity check (see modules/sms/service.ts
// sendNudge): "active" means connected, heartbeating, or having just sent a
// message - see call sites in lib/socket.ts and modules/messages/service.ts.
// No TTL: this is a timestamp to diff against, not a liveness flag like the
// presence key above.
export async function touchLastActive(workspaceId: string, userId: string): Promise<void> {
  await redis.set(lastActiveKey(workspaceId, userId), new Date().toISOString());
}

export async function getLastActive(workspaceId: string, userId: string): Promise<Date | null> {
  const raw = await redis.get(lastActiveKey(workspaceId, userId));
  return raw ? new Date(raw) : null;
}

let expirySubscriber: Redis | undefined;

// Redis only *publishes* a notification when a TTL actually expires if
// keyspace notifications are turned on - by default a key just silently
// disappears. Subscribing to expired-key events is what lets a stopped
// heartbeat (dropped connection, closed laptop) flip someone to offline
// without any explicit "I'm leaving" message from the client.
export async function subscribeToPresenceExpiry(): Promise<void> {
  const url = process.env.REDIS_URL ?? "redis://localhost:6379";
  expirySubscriber = new Redis(url);

  try {
    // Best-effort: some managed Redis providers restrict CONFIG SET, in
    // which case presence still updates via explicit heartbeats/disconnects,
    // just not via TTL expiry.
    await redis.config("SET", "notify-keyspace-events", "Ex");
  } catch (err) {
    logger.warn(
      "Could not enable Redis keyspace notifications (CONFIG SET notify-keyspace-events) - " +
        "presence will only update via explicit heartbeats/disconnects, not TTL expiry",
      { error: err instanceof Error ? err.message : String(err) },
    );
  }

  const db = expirySubscriber.options.db ?? 0;
  await expirySubscriber.psubscribe(`__keyevent@${db}__:expired`);

  expirySubscriber.on("pmessage", (_pattern, _channel, expiredKey: string) => {
    const match = /^presence:([^:]+):([^:]+)$/.exec(expiredKey);
    if (!match) return;
    const [, workspaceId, userId] = match;
    emitPresenceUpdate(workspaceId, userId, {
      status: "offline",
      lastSeen: new Date().toISOString(),
    });
  });
}
