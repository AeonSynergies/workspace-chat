import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { prisma } from "../../lib/prisma.js";

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET ?? "dev-access-secret";
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "dev-refresh-secret";
const ACCESS_TTL = (process.env.JWT_ACCESS_TTL ?? "15m") as SignOptions["expiresIn"];
const REFRESH_TTL_DAYS = Number(process.env.JWT_REFRESH_TTL_DAYS ?? "30");

export type AccessTokenPayload = { sub: string; email: string };

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, ACCESS_SECRET, { expiresIn: ACCESS_TTL });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, ACCESS_SECRET) as AccessTokenPayload;
}

async function issueSession(
  userId: string,
  deviceLabel?: string | null,
  userAgent?: string | null,
): Promise<string> {
  const sessionId = randomUUID();
  const expiresAt = new Date(Date.now() + REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000);
  const refreshToken = jwt.sign({ sid: sessionId }, REFRESH_SECRET, {
    expiresIn: `${REFRESH_TTL_DAYS}d` as SignOptions["expiresIn"],
  });
  await prisma.session.create({
    data: {
      id: sessionId,
      userId,
      refreshToken,
      deviceLabel: deviceLabel ?? undefined,
      userAgent: userAgent ?? undefined,
      expiresAt,
    },
  });
  return refreshToken;
}

export type AuthResult = {
  accessToken: string;
  refreshToken: string;
  user: { id: string; email: string; name: string; initials: string; color: string };
};

// Multi-account support: each login call creates a brand-new Session row, so
// the same user can hold several concurrently-valid refresh tokens (one per
// device/tab/account switch) without invalidating the others.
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

  const session = await prisma.session.findUnique({ where: { id: decoded.sid } });
  if (
    !session ||
    session.revokedAt ||
    session.expiresAt < new Date() ||
    session.refreshToken !== refreshToken
  ) {
    throw new Error("Refresh token is no longer valid");
  }

  // Rotation: revoke the presented session and mint a fresh one. If a
  // revoked token is replayed, the check above already rejects it.
  await prisma.session.update({
    where: { id: session.id },
    data: { revokedAt: new Date() },
  });

  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.userId } });
  const accessToken = signAccessToken({ sub: user.id, email: user.email });
  const newRefreshToken = await issueSession(user.id, session.deviceLabel, session.userAgent);

  return { accessToken, refreshToken: newRefreshToken };
}

export async function logout(refreshToken: string): Promise<void> {
  await prisma.session.updateMany({
    where: { refreshToken, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

// Lists this user's other active sessions/accounts — backs a "signed in as"
// switcher (see Rail's account switcher on the frontend).
export async function listActiveSessions(userId: string) {
  return prisma.session.findMany({
    where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
}
