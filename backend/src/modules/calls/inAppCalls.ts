import { redis } from "../../lib/redis.js";

const CALL_TTL_SECONDS = 24 * 60 * 60;

export type InAppCallStatus = "ringing" | "active" | "ended";

export type InAppCallSession = {
  conversationId: string;
  initiatorId: string;
  participants: string[];
  callType: "audio" | "video";
  status: InAppCallStatus;
  startedAt: string;
};

function callKey(callId: string): string {
  return `call:${callId}`;
}

export async function createCallSession(callId: string, session: InAppCallSession): Promise<void> {
  await redis.set(callKey(callId), JSON.stringify(session), "EX", CALL_TTL_SECONDS);
}

export async function getCallSession(callId: string): Promise<InAppCallSession | null> {
  const raw = await redis.get(callKey(callId));
  return raw ? (JSON.parse(raw) as InAppCallSession) : null;
}

export async function updateCallSession(
  callId: string,
  patch: Partial<InAppCallSession>,
): Promise<InAppCallSession | null> {
  const existing = await getCallSession(callId);
  if (!existing) return null;
  const next = { ...existing, ...patch };
  await redis.set(callKey(callId), JSON.stringify(next), "EX", CALL_TTL_SECONDS);
  return next;
}

export async function endCallSession(callId: string): Promise<void> {
  await redis.del(callKey(callId));
}
