import { createWorker } from "../../lib/bullmq.js";
import { prisma } from "../../lib/prisma.js";
import { sendEmail } from "../../lib/email.js";
import type { NotificationJobData } from "./service.js";

export const notificationsWorker = createWorker<NotificationJobData>(
  "notifications",
  async (job) => {
    const notification = await prisma.notification.findUnique({
      where: { id: job.data.notificationId },
      include: { user: true },
    });
    if (!notification || notification.readAt) return;
    await sendEmail(notification.user.email, notification.title, `<p>${notification.body}</p>`);
  },
);
