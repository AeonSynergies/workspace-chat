import { Queue, Worker, type Job, type Processor, type WorkerOptions } from "bullmq";

const connection = { url: process.env.REDIS_URL ?? "redis://localhost:6379" };

export function createQueue<T>(name: string): Queue<T> {
  return new Queue<T>(name, { connection });
}

export function createWorker<T>(
  name: string,
  processor: Processor<T>,
  options?: Omit<WorkerOptions, "connection">,
): Worker<T> {
  return new Worker<T>(name, processor, { connection, ...options });
}

export type { Job };

// --- SMS nudge queue -------------------------------------------------------
// One pending job per (workspaceId, userId), keyed by a deterministic jobId
// so a later schedule/cancel call can find and replace/remove it rather than
// piling up duplicate nudges for the same user.

export type SmsNudgeJobData = {
  workspaceId: string;
  userId: string;
  messagePreview: string;
};

export const smsNudgeQueue = createQueue<SmsNudgeJobData>("sms-nudge");

const DEFAULT_NUDGE_DELAY_MS = 30 * 60 * 1000;

function nudgeJobId(workspaceId: string, userId: string): string {
  return `nudge:${workspaceId}:${userId}`;
}

// Called when a user receives a message while disconnected (see
// modules/messages/service.ts). Replaces any already-pending nudge for this
// user so the delay restarts from their latest inbound message.
export async function scheduleNudge(
  workspaceId: string,
  userId: string,
  messagePreview: string,
  delayMs: number = DEFAULT_NUDGE_DELAY_MS,
): Promise<void> {
  const jobId = nudgeJobId(workspaceId, userId);
  const existing = await smsNudgeQueue.getJob(jobId);
  if (existing) await existing.remove();
  await smsNudgeQueue.add(
    "nudge",
    { workspaceId, userId, messagePreview },
    { jobId, delay: delayMs },
  );
}

// Called when a user (re)connects via Socket.io, before their nudge delay
// fires - see modules/lib/socket.ts.
export async function cancelNudge(workspaceId: string, userId: string): Promise<void> {
  const existing = await smsNudgeQueue.getJob(nudgeJobId(workspaceId, userId));
  if (existing) await existing.remove();
}

// --- SMS broadcast queue ----------------------------------------------------
// Fans a broadcast conversation's SMS out one job per recipient; the worker
// (modules/sms/broadcastWorker.ts) is rate-limited to 1/sec, matching
// Twilio's per-number throughput guidance.

export type SmsBroadcastJobData = {
  to: string;
  body: string;
  mediaUrl?: string;
};

export const smsBroadcastQueue = createQueue<SmsBroadcastJobData>("sms-broadcast");

// --- In-app call missed-timeout queue --------------------------------------
// One job per callId, fired 30s after call:initiate (see lib/socket.ts). The
// worker (modules/calls/callTimeoutWorker.ts) re-checks the Redis call
// session and only fires call:missed if it's still "ringing" at that point.

export type CallTimeoutJobData = { callId: string };

export const callTimeoutQueue = createQueue<CallTimeoutJobData>("call-timeout");

const CALL_MISSED_TIMEOUT_MS = 30_000;

export async function scheduleCallTimeout(callId: string): Promise<void> {
  await callTimeoutQueue.add(
    "timeout",
    { callId },
    { jobId: callId, delay: CALL_MISSED_TIMEOUT_MS },
  );
}

export async function cancelCallTimeout(callId: string): Promise<void> {
  const existing = await callTimeoutQueue.getJob(callId);
  if (existing) await existing.remove();
}

// --- Outbound webhook delivery queue (Phase 7 SDK) --------------------------
// One job per (integration, event) delivery attempt; the worker (modules/
// integrations/webhookWorker.ts) does the actual signed HTTP POST. Retries -
// the original attempt plus 3 more - are BullMQ's own attempts/backoff job
// options rather than a hand-rolled loop, matching how every other queue
// here delegates retry/scheduling semantics to BullMQ.

export type WebhookDeliveryJobData = {
  integrationId: string;
  url: string;
  secret: string;
  event: string;
  payload: unknown;
};

export const webhookQueue = createQueue<WebhookDeliveryJobData>("webhook-delivery");
