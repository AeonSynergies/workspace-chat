import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { prisma } from "../../lib/prisma.js";
import { redis } from "../../lib/redis.js";

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET ?? "dev-access-secret";
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "dev-refresh-secret";
const ACCESS_TTL = (process.env.JWT_ACCESS_TTL ?? "15m") as SignOptions["expiresIn"];
const REFRESH_TTL_DAYS = Number(process.env.JWT_REFRESH_TTL_DAYS ?? "7");
const REFRESH_TTL_SECONDS = REFRESH_TTL_DAYS * 24 * 60 * 60;

export type AccessTokenPayload = { sub: string; email: string };

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, ACCESS_SECRET, { expiresIn: ACCESS_TTL });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, ACCESS_SECRET) as AccessTokenPayload;
}

type SessionRecord = {
  userId: string;
  deviceLabel?: string;
  userAgent?: string;
  createdAt: string;
};

function sessionKey(sessionId: string): string {
  return `session:${sessionId}`;
}

function userSessionsKey(userId: string): string {
  return `user:${userId}:sessions`;
}

// Sessions live in Redis, not Postgres: a refresh token is a JWT carrying a
// random session id, and `session:<id>` in Redis is the source of truth for
// whether it's still valid — deleting the key is what "invalidates" it.
// Multi-account support: each login mints its own session id, so a user can
// hold several concurrently-valid refresh tokens (one per device/account)
// tracked in a `user:<id>:sessions` Redis set, without touching the others.
async function issueSession(
  userId: string,
  deviceLabel?: string | null,
  userAgent?: string | null,
): Promise<string> {
  const sessionId = randomUUID();
  const record: SessionRecord = {
    userId,
    deviceLabel: deviceLabel ?? undefined,
    userAgent: userAgent ?? undefined,
    createdAt: new Date().toISOString(),
  };

  await redis
    .multi()
    .set(sessionKey(sessionId), JSON.stringify(record), "EX", REFRESH_TTL_SECONDS)
    .sadd(userSessionsKey(userId), sessionId)
    .exec();

  return jwt.sign({ sid: sessionId }, REFRESH_SECRET, {
    expiresIn: `${REFRESH_TTL_DAYS}d` as SignOptions["expiresIn"],
  });
}

async function readSession(sessionId: string): Promise<SessionRecord | null> {
  const raw = await redis.get(sessionKey(sessionId));
  return raw ? (JSON.parse(raw) as SessionRecord) : null;
}

async function revokeSession(sessionId: string, userId: string): Promise<void> {
  await redis.multi().del(sessionKey(sessionId)).srem(userSessionsKey(userId), sessionId).exec();
}

export type AuthResult = {
  accessToken: string;
  refreshToken: string;
  user: { id: string; email: string; name: string; initials: string; color: string };
};

export async function login(
  email: string,
  password: string,
  deviceLabel?: string,
  userAgent?: string | null,
): Promise<AuthResult> {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error("Invalid email or password");
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw new Error("Invalid email or password");

  const accessToken = signAccessToken({ sub: user.id, email: user.email });
  const refreshToken = await issueSession(user.id, deviceLabel, userAgent);

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      initials: user.initials,
      color: user.color,
    },
  };
}

export async function refresh(
  refreshToken: string,
): Promise<{ accessToken: string; refreshToken: string }> {
  let decoded: { sid: string };
  try {
    decoded = jwt.verify(refreshToken, REFRESH_SECRET) as { sid: string };
  } catch {
    throw new Error("Invalid refresh token");
  }

  const session = await readSession(decoded.sid);
  if (!session) {
    throw new Error("Refresh token is no longer valid");
  }

  // Rotation: invalidate the presented session and mint a fresh one. A
  // replayed (already-deleted) token fails the readSession check above.
  await revokeSession(decoded.sid, session.userId);

  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.userId } });
  const accessToken = signAccessToken({ sub: user.id, email: user.email });
  const newRefreshToken = await issueSession(user.id, session.deviceLabel, session.userAgent);

  return { accessToken, refreshToken: newRefreshToken };
}

export async function logout(refreshToken: string): Promise<void> {
  let decoded: { sid: string };
  try {
    decoded = jwt.verify(refreshToken, REFRESH_SECRET) as { sid: string };
  } catch {
    return;
  }
  const session = await readSession(decoded.sid);
  if (!session) return;
  await revokeSession(decoded.sid, session.userId);
}

// Lists this user's other active sessions/accounts — backs a "signed in as"
// switcher (see Rail's account switcher on the frontend).
export async function listActiveSessions(
  userId: string,
): Promise<Array<{ id: string } & SessionRecord>> {
  const sessionIds = await redis.smembers(userSessionsKey(userId));
  const sessions: Array<{ id: string } & SessionRecord> = [];
  for (const id of sessionIds) {
    const record = await readSession(id);
    if (record) {
      sessions.push({ id, ...record });
    } else {
      // Expired session key with a stale index entry — tidy it up.
      await redis.srem(userSessionsKey(userId), id);
    }
  }
  return sessions;
}
