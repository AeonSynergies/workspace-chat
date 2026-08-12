import type { Channel } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { sendSMS, sendMMS, formatPhoneNumber } from "./twilio.js";
import { getSocketServer, conversationRoom } from "../../lib/socket.js";
import { uploadFile } from "../../lib/storage.js";
import * as presence from "../members/presence.js";
import * as contactsService from "../contacts/service.js";
import { logAudit } from "../audit/service.js";
import { smsBroadcastQueue } from "../../lib/bullmq.js";
import { deliverWebhook } from "../integrations/webhooks.js";
import { logger } from "../../lib/logger.js";

const MESSAGE_INCLUDE = { author: true, attachments: true, reactions: true } as const;

function statusCallbackUrl(messageId: string): string | undefined {
  const base = process.env.BACKEND_URL;
  if (!base) return undefined;
  return `${base.replace(/\/$/, "")}/webhooks/twilio/status?messageId=${messageId}`;
}

// Dispatches an already-persisted message over Twilio and reflects the
// outcome back onto that Message row (SENT on success, FAILED otherwise),
// broadcasting message:updated either way so the sender's bubble reflects
// delivery state. `to` is the resolved recipient phone - see
// sendMessageForConversation for how the tRPC layer resolves it.
export async function sendMessage(
  conversationId: string,
  messageId: string,
  to: string,
  body: string,
  channel: Channel,
  mediaUrl?: string,
): Promise<void> {
  const callback = statusCallbackUrl(messageId);
  try {
    if (mediaUrl) await sendMMS(to, body, mediaUrl, callback);
    else await sendSMS(to, body, callback);
    await setMessageDeliveryStatus(messageId, "SENT");
    // Never log message body/content - just enough to see send volume/failures.
    logger.info("SMS sent", { conversationId, messageId, hasMedia: !!mediaUrl });

    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { workspaceId: true },
    });
    if (conversation) {
      await deliverWebhook(conversation.workspaceId, "sms.sent", {
        conversationId,
        messageId,
        to,
        body,
      });
    }
  } catch (err) {
    await setMessageDeliveryStatus(messageId, "FAILED");
    logger.error("SMS send failed", err);
    throw err;
  }
}

// tRPC-facing entry point (sms.send): resolves the recipient phone from the
// conversation's linked Contact so the client only ever has to know a
// conversationId + messageId, never a raw phone number.
export async function sendMessageForConversation(
  conversationId: string,
  messageId: string,
  body: string,
  mediaUrl?: string,
): Promise<void> {
  const conversation = await prisma.conversation.findUniqueOrThrow({
    where: { id: conversationId },
    include: { contact: true },
  });
  if (!conversation.contact?.phone) {
    throw new Error("Conversation has no phone number on file");
  }
  await sendMessage(conversationId, messageId, conversation.contact.phone, body, "SMS", mediaUrl);
}

async function setMessageDeliveryStatus(messageId: string, status: "SENT" | "FAILED") {
  const message = await prisma.message.update({
    where: { id: messageId },
    data: { status },
    include: MESSAGE_INCLUDE,
  });
  getSocketServer().to(conversationRoom(message.conversationId)).emit("message:updated", message);
  return message;
}

export async function getMessageStatus(messageId: string) {
  const message = await prisma.message.findUniqueOrThrow({
    where: { id: messageId },
    select: { status: true },
  });
  return message.status;
}

// --- Inbound SMS -------------------------------------------------------

const MAX_MMS_BYTES = 5 * 1024 * 1024;
const SUPPORTED_MMS_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "video/mp4",
  "audio/mpeg",
]);

function classifyAttachmentKind(mimeType: string): "image" | "doc" | "sheet" | "other" {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/") || mimeType.startsWith("audio/")) return "other";
  return "other";
}

// Downloads MMS media from Twilio's (Basic-Auth-protected, temporary) URL
// and re-hosts it in our own storage so the message doesn't depend on
// Twilio's media retention window. Returns null (rather than throwing) for
// anything outside Twilio's MMS policy - oversized or unsupported files are
// dropped from the message rather than failing the whole inbound webhook.
export async function downloadMMSMedia(
  mediaUrl: string,
  authSid: string,
  authToken: string,
): Promise<{ url: string; mimeType: string; size: number } | null> {
  const res = await fetch(mediaUrl, {
    headers: {
      authorization: `Basic ${Buffer.from(`${authSid}:${authToken}`).toString("base64")}`,
    },
  });
  if (!res.ok) throw new Error(`Failed to download MMS media (${res.status})`);

  const mimeType = res.headers.get("content-type") ?? "application/octet-stream";
  if (!SUPPORTED_MMS_TYPES.has(mimeType)) {
    logger.warn("Skipping unsupported MMS media type", { mimeType });
    return null;
  }

  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.byteLength > MAX_MMS_BYTES) {
    logger.warn("Skipping MMS media over the 5MB limit", { byteLength: buffer.byteLength });
    return null;
  }

  const ext = mimeType.split("/")[1] ?? "bin";
  const { url } = await uploadFile(buffer, `mms-${Date.now()}.${ext}`, mimeType);
  return { url, mimeType, size: buffer.byteLength };
}

async function defaultWorkspaceId(): Promise<string> {
  // Single-workspace-per-deployment simplification (matches lib/socket.ts'
  // connection handler) - there's no per-Twilio-number workspace routing yet.
  const workspace = await prisma.workspace.findFirst();
  if (!workspace) throw new Error("No workspace exists to attach an inbound SMS to");
  return workspace.id;
}

export type InboundMediaUrl = { url: string; contentType?: string };

// Twilio webhook entry point: resolves (or creates) the sending contact and
// their external conversation, persists the message with any downloaded MMS
// attachments, and broadcasts it live.
export async function handleInbound(
  from: string,
  body: string,
  mediaUrls: string[] = [],
): Promise<void> {
  const workspaceId = await defaultWorkspaceId();
  const { conversation } = await contactsService.resolveInboundContact(
    formatPhoneNumber(from),
    workspaceId,
  );

  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const downloaded =
    sid && token
      ? await Promise.all(
          mediaUrls.map((url) =>
            downloadMMSMedia(url, sid, token).catch((err) => {
              logger.error("MMS download failed", err);
              return null;
            }),
          ),
        )
      : [];

  const message = await prisma.message.create({
    data: {
      conversationId: conversation.id,
      channel: "SMS",
      text: body,
      attachments: {
        create: downloaded
          .filter((d): d is NonNullable<typeof d> => !!d)
          .map((media, i) => ({
            name: `attachment-${i + 1}`,
            url: media.url,
            mimeType: media.mimeType,
            size: media.size,
            kind: classifyAttachmentKind(media.mimeType),
          })),
      },
    },
    include: MESSAGE_INCLUDE,
  });

  // Never log message body/content - just enough to see receive volume.
  logger.info("SMS received", {
    conversationId: conversation.id,
    messageId: message.id,
    mediaCount: mediaUrls.length,
  });

  getSocketServer().to(conversationRoom(conversation.id)).emit("message:new", message);
  await deliverWebhook(workspaceId, "sms.received", message);
}

// --- Nudges --------------------------------------------------------------

const NUDGE_INACTIVITY_THRESHOLD_MS = 30 * 60 * 1000;

// Called by the sms-nudge BullMQ worker when a scheduled nudge fires. Rather
// than trusting the delay alone, it re-checks last_active in case the user
// became active again after the nudge was scheduled but the job wasn't
// cancelled in time (e.g. cancelNudge racing the worker).
export async function sendNudge(
  userId: string,
  workspaceId: string,
  messagePreview: string,
): Promise<void> {
  const lastActive = await presence.getLastActive(workspaceId, userId);
  const inactiveMs = lastActive ? Date.now() - lastActive.getTime() : Infinity;
  if (inactiveMs < NUDGE_INACTIVITY_THRESHOLD_MS) return;

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user?.phone) return;

  await sendSMS(user.phone, `New message: ${messagePreview}`);
  await logAudit({
    workspaceId,
    actorId: userId,
    action: "sms.nudge_sent",
    target: user.phone,
  });
}

// --- Broadcast -------------------------------------------------------------

// Queues one job per recipient onto the rate-limited sms-broadcast queue
// (1/sec, see lib/bullmq.ts + sms/broadcastWorker.ts) rather than sending
// synchronously, so a large broadcast list doesn't block the request or blow
// through Twilio's per-number throughput.
export async function broadcastSMS(
  conversationId: string,
  body: string,
  mediaUrl?: string,
): Promise<number> {
  const conversation = await prisma.conversation.findUniqueOrThrow({
    where: { id: conversationId },
    include: { members: { include: { user: true } } },
  });

  const recipients = conversation.members
    .map((m) => m.user.phone)
    .filter((phone): phone is string => !!phone);

  for (const to of recipients) {
    await smsBroadcastQueue.add("broadcast", { to, body, mediaUrl });
  }

  return recipients.length;
}
