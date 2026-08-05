import { prisma } from "../../lib/prisma.js";
import { createQueue } from "../../lib/bullmq.js";
import type { NotificationType } from "@prisma/client";

export type NotificationJobData = { notificationId: string };

export const notificationsQueue = createQueue<NotificationJobData>("notifications");

export async function listNotifications(userId: string) {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
}

export type CreateNotificationInput = {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  sourceRef?: string;
};

export async function createNotification(input: CreateNotificationInput) {
  const notification = await prisma.notification.create({ data: input });
  // Async delivery (e.g. an email digest for offline users) goes through
  // BullMQ rather than blocking the request on an outbound send.
  await notificationsQueue.add("deliver", { notificationId: notification.id });
  return notification;
}

export async function markRead(notificationId: string) {
  return prisma.notification.update({
    where: { id: notificationId },
    data: { readAt: new Date() },
  });
}

export async function markAllRead(userId: string) {
  return prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
}
