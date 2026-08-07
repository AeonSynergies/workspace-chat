import { randomUUID } from "node:crypto";
import { redis } from "../../lib/redis.js";
import { createQueue } from "../../lib/bullmq.js";

export type NotificationType = "REPLY" | "MESSAGE" | "MENTION" | "SYSTEM";

export type Notification = {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  sourceRef?: string;
  readAt: string | null;
  createdAt: string;
};

export type NotificationJobData = { userEmail: string; notification: Notification };

export const notificationsQueue = createQueue<NotificationJobData>("notifications");

const MAX_NOTIFICATIONS = 50;

function notificationsKey(userId: string): string {
  return `notifications:${userId}`;
}

export async function listNotifications(userId: string): Promise<Notification[]> {
  const raw = await redis.lrange(notificationsKey(userId), 0, MAX_NOTIFICATIONS - 1);
  return raw.map((entry) => JSON.parse(entry) as Notification);
}

export type CreateNotificationInput = {
  userId: string;
  userEmail: string;
  type: NotificationType;
  title: string;
  body: string;
  sourceRef?: string;
};

// Notifications live in a per-user Redis list (most recent first, capped at
// MAX_NOTIFICATIONS) rather than Postgres — see schema.prisma for why.
export async function createNotification(input: CreateNotificationInput): Promise<Notification> {
  const notification: Notification = {
    id: randomUUID(),
    type: input.type,
    title: input.title,
    body: input.body,
    sourceRef: input.sourceRef,
    readAt: null,
    createdAt: new Date().toISOString(),
  };

  const key = notificationsKey(input.userId);
  await redis
    .multi()
    .lpush(key, JSON.stringify(notification))
    .ltrim(key, 0, MAX_NOTIFICATIONS - 1)
    .exec();

  // Async delivery (e.g. an email digest for offline users) goes through
  // BullMQ rather than blocking the request on an outbound send.
  await notificationsQueue.add("deliver", { userEmail: input.userEmail, notification });
  return notification;
}

async function rewriteList(userId: string, notifications: Notification[]): Promise<void> {
  const key = notificationsKey(userId);
  const pipeline = redis.multi().del(key);
  for (const n of notifications) {
    pipeline.rpush(key, JSON.stringify(n));
  }
  await pipeline.exec();
}

export async function markRead(userId: string, notificationId: string): Promise<void> {
  const notifications = await listNotifications(userId);
  const now = new Date().toISOString();
  await rewriteList(
    userId,
    notifications.map((n) => (n.id === notificationId ? { ...n, readAt: n.readAt ?? now } : n)),
  );
}

export async function markAllRead(userId: string): Promise<void> {
  const notifications = await listNotifications(userId);
  const now = new Date().toISOString();
  await rewriteList(
    userId,
    notifications.map((n) => ({ ...n, readAt: n.readAt ?? now })),
  );
}
