import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { prisma } from "../lib/prisma.js";
import { verifyAccessToken } from "../modules/auth/service.js";

export type AuthedUser = { id: string; email: string };

export function createContext({ req }: CreateExpressContextOptions) {
  let user: AuthedUser | null = null;
  let sessionId: string | null = null;

  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
  if (token) {
    try {
      const payload = verifyAccessToken(token);
      user = { id: payload.sub, email: payload.email };
      sessionId = payload.sid;
    } catch {
      user = null;
    }
  }

  return { prisma, user, sessionId };
}

export type Context = Awaited<ReturnType<typeof createContext>>;
