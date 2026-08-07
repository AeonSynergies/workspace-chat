import { createWorker } from "../../lib/bullmq.js";
import { sendEmail } from "../../lib/email.js";
import type { NotificationJobData } from "./service.js";

export const notificationsWorker = createWorker<NotificationJobData>(
  "notifications",
  async (job) => {
    const { userEmail, notification } = job.data;
    if (notification.readAt) return;
    await sendEmail(userEmail, notification.title, `<p>${notification.body}</p>`);
  },
);
