import { createHmac } from "node:crypto";
import { prisma } from "../../lib/prisma.js";
import { webhookQueue, type WebhookDeliveryJobData } from "../../lib/bullmq.js";
import { logger } from "../../lib/logger.js";

// Per-integration webhook config lives in Integration.config (Json?) rather
// than dedicated columns - same flexible-blob pattern as every other Json?
// field in this schema. Shape is app-defined, not enforced by Prisma:
// { webhookUrl?: string, webhookSecret?: string, subscribedEvents?: string[] }.
type IntegrationWebhookConfig = {
  webhookUrl?: string;
  webhookSecret?: string;
  subscribedEvents?: string[];
};

export type WebhookEvent =
  "message.created" | "sms.sent" | "sms.received" | "contact.created" | "conversation.created";

const WEBHOOK_DELIVERY_ATTEMPTS = 4; // original attempt + 3 retries
const WEBHOOK_RETRY_BASE_DELAY_MS = 1000;

// Enqueues one delivery job per subscribed Integration rather than delivering
// inline: callers (message/sms/contact services) shouldn't block a user
// action on a third-party endpoint being slow or unreachable.
export async function deliverWebhook(
  workspaceId: string,
  event: WebhookEvent,
  payload: unknown,
): Promise<void> {
  const integrations = await prisma.integration.findMany({
    where: { workspaceId, status: "connected" },
  });

  for (const integration of integrations) {
    const config = (integration.config ?? {}) as IntegrationWebhookConfig;
    if (!config.webhookUrl || !config.subscribedEvents?.includes(event)) continue;

    const jobData: WebhookDeliveryJobData = {
      integrationId: integration.id,
      url: config.webhookUrl,
      secret: config.webhookSecret ?? "",
      event,
      payload,
    };
    await webhookQueue.add("deliver", jobData, {
      attempts: WEBHOOK_DELIVERY_ATTEMPTS,
      backoff: { type: "exponential", delay: WEBHOOK_RETRY_BASE_DELAY_MS },
    });
  }
}

// Called by the webhook-delivery worker for each attempt. Signs the raw JSON
// body with HMAC-SHA256 so the receiving host app can verify the request came
// from us - same `sha256=<hex>` header convention Twilio/Stripe use for their
// own webhooks, just under our own header name since we're the sender here
// rather than a webhook consumer (contrast modules/sms/webhook.ts, which
// verifies Twilio's signature on inbound requests). Throws on a non-2xx
// response so BullMQ's attempts/backoff options actually retry it.
export async function sendWebhookRequest(
  job: WebhookDeliveryJobData,
  attempt: number,
): Promise<void> {
  const body = JSON.stringify({
    event: job.event,
    payload: job.payload,
    deliveredAt: new Date().toISOString(),
  });
  const signature = createHmac("sha256", job.secret).update(body).digest("hex");

  const res = await fetch(job.url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-workspace-signature": `sha256=${signature}`,
      "x-workspace-event": job.event,
    },
    body,
  });

  logger.info("Webhook delivery attempt", {
    url: job.url,
    event: job.event,
    status: res.status,
    attempt,
  });

  if (!res.ok) {
    throw new Error(`Webhook delivery to ${job.url} failed with status ${res.status}`);
  }
}
