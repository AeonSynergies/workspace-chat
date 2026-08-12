import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { generateSecret, generateURI, verify as verifyOTP } from "otplib";
import { prisma } from "../../lib/prisma.js";
import { redis } from "../../lib/redis.js";
import { logger } from "../../lib/logger.js";

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET ?? "dev-access-secret";
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "dev-refresh-secret";
const ACCESS_TTL = (process.env.JWT_ACCESS_TTL ?? "15m") as SignOptions["expiresIn"];
const REFRESH_TTL_DAYS = Number(process.env.JWT_REFRESH_TTL_DAYS ?? "7");
const REFRESH_TTL_SECONDS = REFRESH_TTL_DAYS * 24 * 60 * 60;
const TWO_FACTOR_PENDING_TTL_SECONDS = 10 * 60;

// sid ties an access token to the Redis session it was minted from, so a
// request can tell "am I the session being revoked" (getSessions/revokeSession
// below) without a separate lookup.
export type AccessTokenPayload = { sub: string; email: string; sid: string };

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
): Promise<{ sessionId: string; refreshToken: string }> {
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

  const refreshToken = jwt.sign({ sid: sessionId }, REFRESH_SECRET, {
    expiresIn: `${REFRESH_TTL_DAYS}d` as SignOptions["expiresIn"],
  });
  return { sessionId, refreshToken };
}

async function readSession(sessionId: string): Promise<SessionRecord | null> {
  const raw = await redis.get(sessionKey(sessionId));
  return raw ? (JSON.parse(raw) as SessionRecord) : null;
}

export async function revokeSession(sessionId: string, userId: string): Promise<void> {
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
  if (!user) {
    logger.warn("Login failed - unknown email", { email });
    throw new Error("Invalid email or password");
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    logger.warn("Login failed - wrong password", { userId: user.id });
    throw new Error("Invalid email or password");
  }

  const { sessionId, refreshToken } = await issueSession(user.id, deviceLabel, userAgent);
  const accessToken = signAccessToken({ sub: user.id, email: user.email, sid: sessionId });

  logger.info("Login succeeded", { userId: user.id });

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

// Issues a real access/refresh token pair for a user that's already been
// resolved by some other flow — used by modules/integrations/sdk-router.ts's
// token exchange, where the "authentication" already happened (the host app
// vouches for its own user; we've verified its API key) so there's no
// password to check, unlike login() above.
export async function issueTokensForUser(
  user: { id: string; email: string },
  deviceLabel?: string,
): Promise<{ accessToken: string; refreshToken: string }> {
  const { sessionId, refreshToken } = await issueSession(user.id, deviceLabel);
  const accessToken = signAccessToken({ sub: user.id, email: user.email, sid: sessionId });
  return { accessToken, refreshToken };
}

export async function refresh(
  refreshToken: string,
): Promise<{ accessToken: string; refreshToken: string }> {
  let decoded: { sid: string };
  try {
    decoded = jwt.verify(refreshToken, REFRESH_SECRET) as { sid: string };
  } catch {
    logger.warn("Refresh failed - invalid or expired token");
    throw new Error("Invalid refresh token");
  }

  const session = await readSession(decoded.sid);
  if (!session) {
    logger.warn("Refresh failed - session no longer valid", { sessionId: decoded.sid });
    throw new Error("Refresh token is no longer valid");
  }

  // Rotation: invalidate the presented session and mint a fresh one. A
  // replayed (already-deleted) token fails the readSession check above.
  await revokeSession(decoded.sid, session.userId);

  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.userId } });
  const { sessionId, refreshToken: newRefreshToken } = await issueSession(
    user.id,
    session.deviceLabel,
    session.userAgent,
  );
  const accessToken = signAccessToken({ sub: user.id, email: user.email, sid: sessionId });

  logger.info("Refresh succeeded", { userId: user.id });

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
  logger.info("Logout succeeded", { userId: session.userId });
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

// Same list, shaped for the Security & Privacy "active sessions" UI: flags
// which entry is the one the caller is currently making this request with,
// so the client can grey out its own revoke button.
export async function getSessions(userId: string, currentSessionId?: string | null) {
  const sessions = await listActiveSessions(userId);
  return sessions.map((session) => ({ ...session, current: session.id === currentSessionId }));
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) throw new Error("Current password is incorrect");
  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
}

function twoFactorPendingKey(userId: string): string {
  return `2fa:pending:${userId}`;
}

// Secret is generated and briefly held in Redis (not yet on the User row)
// until verifyTwoFactorSetup confirms the client actually scanned it and can
// produce a valid code — mirrors issueSession's "don't persist until proven
// usable" shape. The QR image itself is rendered client-side from otpauthUrl
// (via the frontend's qrcode package), so the backend never handles image bytes.
export async function generateTwoFactorSecret(
  userId: string,
  email: string,
): Promise<{ secret: string; otpauthUrl: string }> {
  const secret = generateSecret();
  await redis.set(twoFactorPendingKey(userId), secret, "EX", TWO_FACTOR_PENDING_TTL_SECONDS);
  const otpauthUrl = generateURI({ issuer: "Workspace Chat", label: email, secret });
  return { secret, otpauthUrl };
}

export async function verifyTwoFactorSetup(userId: string, code: string): Promise<void> {
  const secret = await redis.get(twoFactorPendingKey(userId));
  if (!secret) throw new Error("No pending 2FA setup — request a new QR code");
  const result = await verifyOTP({ token: code, secret });
  if (!result.valid) {
    throw new Error("Invalid verification code");
  }
  await prisma.user.update({
    where: { id: userId },
    data: { twoFactorSecret: secret, twoFactorEnabled: true },
  });
  await redis.del(twoFactorPendingKey(userId));
}

export async function disableTwoFactor(userId: string, code: string): Promise<void> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (!user.twoFactorEnabled || !user.twoFactorSecret) {
    throw new Error("Two-factor authentication is not enabled");
  }
  const result = await verifyOTP({ token: code, secret: user.twoFactorSecret });
  if (!result.valid) {
    throw new Error("Invalid verification code");
  }
  await prisma.user.update({
    where: { id: userId },
    data: { twoFactorSecret: null, twoFactorEnabled: false },
  });
}
