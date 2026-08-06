import { prisma } from "../../lib/prisma.js";
import type { Channel } from "@prisma/client";
import { getSocketServer, conversationRoom } from "../../lib/socket.js";

export async function listMessages(conversationId: string, cursor?: string, limit = 50) {
  return prisma.message.findMany({
    where: { conversationId },
    include: { author: true, attachments: true, reactions: true },
    orderBy: { createdAt: "asc" },
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    take: limit,
  });
}

export type SendMessageInput = {
  conversationId: string;
  authorId: string;
  channel: Channel;
  text: string;
  replyToId?: string;
};

export async function sendMessage(input: SendMessageInput) {
  const message = await prisma.message.create({
    data: input,
    include: { author: true, attachments: true, reactions: true },
  });

  await prisma.conversationMember.updateMany({
    where: { conversationId: input.conversationId, userId: { not: input.authorId } },
    data: { unreadCount: { increment: 1 } },
  });

  getSocketServer().to(conversationRoom(input.conversationId)).emit("message:new", message);
  return message;
}

export async function addReaction(messageId: string, userId: string, emoji: string) {
  const reaction = await prisma.reaction.upsert({
    where: { messageId_userId_emoji: { messageId, userId, emoji } },
    update: {},
    create: { messageId, userId, emoji },
  });
  const message = await prisma.message.findUniqueOrThrow({ where: { id: messageId } });
  getSocketServer().to(conversationRoom(message.conversationId)).emit("message:reaction", reaction);
  return reaction;
}
