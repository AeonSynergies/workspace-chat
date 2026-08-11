import { prisma } from "../../lib/prisma.js";
import type { Channel, MessageStatus, CallKind, CallRecordStatus } from "@prisma/client";
import { getSocketServer, conversationRoom, userRoom, isUserConnected } from "../../lib/socket.js";
import { touchLastActive } from "../members/presence.js";
import { scheduleNudge } from "../../lib/bullmq.js";
import { deliverWebhook } from "../integrations/webhooks.js";

const MESSAGE_INCLUDE = { author: true, attachments: true, reactions: true } as const;

export type CreateMessageInput = {
  conversationId: string;
  authorId: string;
  channel: Channel;
  text: string;
  replyToId?: string;
};

export async function createMessage(input: CreateMessageInput) {
  const message = await prisma.message.create({
    data: input,
    include: MESSAGE_INCLUDE,
  });

  await prisma.conversationMember.updateMany({
    where: { conversationId: input.conversationId, userId: { not: input.authorId } },
    data: { unreadCount: { increment: 1 } },
  });

  getSocketServer().to(conversationRoom(input.conversationId)).emit("message:new", message);
  await emitConversationUpdate(input.conversationId, message);
  await scheduleNudgesForRecipients(input.conversationId, input.authorId, message.text);

  const conversation = await prisma.conversation.findUnique({
    where: { id: input.conversationId },
    select: { workspaceId: true },
  });
  if (conversation) await deliverWebhook(conversation.workspaceId, "message.created", message);

  return message;
}

// Sending a message counts as activity for the sender; any other member of
// the conversation who's currently disconnected gets a nudge queued (see
// lib/bullmq.ts scheduleNudge) rather than being emailed/pushed immediately -
// it only actually sends if they're still inactive when the delay elapses.
async function scheduleNudgesForRecipients(
  conversationId: string,
  authorId: string,
  messageText: string,
): Promise<void> {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: { workspaceId: true },
  });
  if (!conversation) return;

  await touchLastActive(conversation.workspaceId, authorId);

  const members = await prisma.conversationMember.findMany({
    where: { conversationId, userId: { not: authorId } },
    select: { userId: true },
  });
  const preview = messageText.length > 100 ? `${messageText.slice(0, 100)}…` : messageText;
  for (const { userId } of members) {
    if (!isUserConnected(userId)) {
      await scheduleNudge(conversation.workspaceId, userId, preview);
    }
  }
}

// No cursor: latest `limit` messages (initial thread view). With cursor (the
// oldest message id currently loaded on the client): the next-older batch —
// fetched descending from just before that id, then reversed back to
// ascending order — backing "load older on scroll to top" infinite scroll.
export async function getMessages(conversationId: string, limit = 50, cursor?: string) {
  const rows = await prisma.message.findMany({
    where: { conversationId },
    include: MESSAGE_INCLUDE,
    orderBy: { createdAt: "desc" },
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    take: limit,
  });
  return rows.reverse();
}

export async function updateMessageStatus(messageId: string, status: MessageStatus) {
  const message = await prisma.message.update({
    where: { id: messageId },
    data: { status },
    include: MESSAGE_INCLUDE,
  });
  getSocketServer().to(conversationRoom(message.conversationId)).emit("message:updated", message);
  return message;
}

// Backs the client's "message:read" socket event: marks every not-yet-read
// message in the conversation as read for this user, zeroes their unread
// count, and notifies both the sender (message:updated, so their bubble
// shows "Read") and the reader themself (conversation:updated).
export async function markConversationRead(conversationId: string, userId: string) {
  const unread = await prisma.message.findMany({
    where: { conversationId, authorId: { not: userId }, status: { not: "READ" } },
    select: { id: true },
  });

  if (unread.length > 0) {
    await prisma.message.updateMany({
      where: { id: { in: unread.map((m) => m.id) } },
      data: { status: "READ" },
    });
  }

  await prisma.conversationMember.updateMany({
    where: { conversationId, userId },
    data: { unreadCount: 0, lastReadAt: new Date() },
  });

  const io = getSocketServer();
  for (const { id } of unread) {
    const message = await prisma.message.findUniqueOrThrow({
      where: { id },
      include: MESSAGE_INCLUDE,
    });
    io.to(conversationRoom(conversationId)).emit("message:updated", message);
  }
  io.to(userRoom(userId)).emit("conversation:updated", { conversationId, unreadCount: 0 });
}

export async function addReaction(messageId: string, userId: string, emoji: string) {
  const reaction = await prisma.reaction.upsert({
    where: { messageId_userId_emoji: { messageId, userId, emoji } },
    update: {},
    create: { messageId, userId, emoji },
  });
  const message = await prisma.message.findUniqueOrThrow({ where: { id: messageId } });
  getSocketServer()
    .to(conversationRoom(message.conversationId))
    .emit("message:reaction", { reaction, removed: false });
  return reaction;
}

export async function removeReaction(messageId: string, userId: string, emoji: string) {
  const message = await prisma.message.findUniqueOrThrow({ where: { id: messageId } });
  await prisma.reaction.deleteMany({ where: { messageId, userId, emoji } });
  getSocketServer()
    .to(conversationRoom(message.conversationId))
    .emit("message:reaction", { reaction: { messageId, userId, emoji }, removed: true });
}

export type CreateThreadReplyInput = {
  parentMessageId: string;
  authorId: string;
  channel: Channel;
  text: string;
};

export async function createThreadReply(input: CreateThreadReplyInput) {
  const parent = await prisma.message.findUniqueOrThrow({
    where: { id: input.parentMessageId },
  });
  return createMessage({
    conversationId: parent.conversationId,
    authorId: input.authorId,
    channel: input.channel,
    text: input.text,
    replyToId: input.parentMessageId,
  });
}

export async function getThreadReplies(parentMessageId: string) {
  return prisma.message.findMany({
    where: { replyToId: parentMessageId },
    include: MESSAGE_INCLUDE,
    orderBy: { createdAt: "asc" },
  });
}

// Notifies each conversation member's personal room (not the shared
// conversation room, since unread counts are per-member) with their own
// current unread count and a preview of the new message — backs the
// frontend Sidebar's live preview/unread badge.
async function emitConversationUpdate(
  conversationId: string,
  message: { authorId: string | null; text: string; createdAt: Date },
): Promise<void> {
  const members = await prisma.conversationMember.findMany({
    where: { conversationId },
    select: { userId: true, unreadCount: true },
  });
  const io = getSocketServer();
  for (const member of members) {
    io.to(userRoom(member.userId)).emit("conversation:updated", {
      conversationId,
      unreadCount: member.userId === message.authorId ? 0 : member.unreadCount,
      lastMessage: { text: message.text, createdAt: message.createdAt.toISOString() },
    });
  }
}

export type CreateCallRecordInput = {
  callKind: CallKind;
  status: CallRecordStatus;
  startedAt: Date;
  duration?: number;
};

// Inserts the call-summary bubble a thread shows once a call ends - covers
// both Twilio phone calls (modules/calls/service.ts handleCallStatus) and
// in-app WebRTC calls (lib/socket.ts's call:end handler), neither of which
// otherwise has a Message row of its own.
export async function createCallRecord(conversationId: string, callData: CreateCallRecordInput) {
  const message = await prisma.message.create({
    data: {
      conversationId,
      channel: "INAPP",
      text: "",
      type: "CALL_RECORD",
      callKind: callData.callKind,
      callDuration: callData.duration,
      callStatus: callData.status,
      callStartedAt: callData.startedAt,
    },
    include: MESSAGE_INCLUDE,
  });
  getSocketServer().to(conversationRoom(conversationId)).emit("message:new", message);
  return message;
}
