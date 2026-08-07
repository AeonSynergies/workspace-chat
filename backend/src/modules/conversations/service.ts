import { prisma } from "../../lib/prisma.js";
import type { Channel, ConversationType } from "@prisma/client";
import { getSocketServer, conversationRoom } from "../../lib/socket.js";

export async function listConversations(workspaceId: string, userId: string) {
  return prisma.conversation.findMany({
    where: { workspaceId, members: { some: { userId } } },
    include: {
      members: { include: { user: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getConversation(conversationId: string) {
  return prisma.conversation.findUniqueOrThrow({
    where: { id: conversationId },
    include: { members: { include: { user: true } } },
  });
}

export type CreateConversationInput = {
  workspaceId: string;
  name: string;
  type: ConversationType;
  defaultChannel: Channel;
  initials: string;
  color: string;
  subtitle?: string;
  isExternal?: boolean;
  memberIds: string[];
};

export async function createConversation(input: CreateConversationInput) {
  const { memberIds, ...data } = input;
  return prisma.conversation.create({
    data: {
      ...data,
      members: { create: memberIds.map((userId) => ({ userId })) },
    },
    include: { members: { include: { user: true } } },
  });
}

export async function markRead(conversationId: string, userId: string) {
  return prisma.conversationMember.update({
    where: { conversationId_userId: { conversationId, userId } },
    data: { unreadCount: 0, lastReadAt: new Date() },
  });
}

// Persists an In-App <-> SMS channel switch and broadcasts it to everyone
// currently in the conversation room, so the frontend can insert a
// "Switched to X" divider live instead of only seeing it after a refetch.
export async function updateChannel(conversationId: string, channel: Channel) {
  const conversation = await prisma.conversation.update({
    where: { id: conversationId },
    data: { defaultChannel: channel },
  });
  getSocketServer().to(conversationRoom(conversationId)).emit("conversation:channel-changed", {
    conversationId,
    channel,
    changedAt: new Date().toISOString(),
  });
  return conversation;
}
