import { createWorker, type WebhookDeliveryJobData } from "../../lib/bullmq.js";
import { sendWebhookRequest } from "./webhooks.js";

export const webhookDeliveryWorker = createWorker<WebhookDeliveryJobData>(
  "webhook-delivery",
  async (job) => {
    await sendWebhookRequest(job.data, job.attemptsMade + 1);
  },
);
