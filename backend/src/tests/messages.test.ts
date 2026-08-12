import { describe, it, expect } from "vitest";
import { prisma } from "../lib/prisma.js";
import * as messagesService from "../modules/messages/service.js";

let counter = 0;
function unique(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now()}-${counter}`;
}

async function setupConversation() {
  const workspace = await prisma.workspace.create({
    data: { name: "Test WS", slug: unique("test-ws"), color: "#1558D0", initials: "TW" },
  });
  const author = await prisma.user.create({
    data: {
      email: `${unique("author")}@example.com`,
      name: "Author",
      passwordHash: "x",
      initials: "AU",
      color: "#111",
    },
  });
  const other = await prisma.user.create({
    data: {
      email: `${unique("other")}@example.com`,
      name: "Other",
      passwordHash: "x",
      initials: "OT",
      color: "#222",
    },
  });
  const conversation = await prisma.conversation.create({
    data: {
      workspaceId: workspace.id,
      name: "Test Conv",
      type: "PERSON",
      initials: "TC",
      color: "#333",
    },
  });
  await prisma.conversationMember.createMany({
    data: [
      { conversationId: conversation.id, userId: author.id },
      { conversationId: conversation.id, userId: other.id },
    ],
  });
  return { workspace, author, other, conversation };
}

describe("createMessage", () => {
  it("saves the message to the database", async () => {
    const { author, conversation } = await setupConversation();
    const message = await messagesService.createMessage({
      conversationId: conversation.id,
      authorId: author.id,
      channel: "INAPP",
      text: "Hello there",
    });

    const stored = await prisma.message.findUnique({ where: { id: message.id } });
    expect(stored).not.toBeNull();
    expect(stored?.text).toBe("Hello there");
    expect(stored?.channel).toBe("INAPP");
    expect(stored?.status).toBe("SENT");
  });

  it("increments unread count for every other member, not the author", async () => {
    const { author, other, conversation } = await setupConversation();
    await messagesService.createMessage({
      conversationId: conversation.id,
      authorId: author.id,
      channel: "INAPP",
      text: "Hello there",
    });

    const authorMembership = await prisma.conversationMember.findUnique({
      where: { conversationId_userId: { conversationId: conversation.id, userId: author.id } },
    });
    const otherMembership = await prisma.conversationMember.findUnique({
      where: { conversationId_userId: { conversationId: conversation.id, userId: other.id } },
    });
    expect(authorMembership?.unreadCount).toBe(0);
    expect(otherMembership?.unreadCount).toBe(1);
  });
});

describe("getMessages", () => {
  it("returns messages oldest-to-newest with cursor-based pagination", async () => {
    const { author, conversation } = await setupConversation();
    for (const text of ["first", "second", "third"]) {
      await messagesService.createMessage({
        conversationId: conversation.id,
        authorId: author.id,
        channel: "INAPP",
        text,
      });
    }

    const latestTwo = await messagesService.getMessages(conversation.id, 2);
    expect(latestTwo.map((m) => m.text)).toEqual(["second", "third"]);

    const olderPage = await messagesService.getMessages(conversation.id, 2, latestTwo[0].id);
    expect(olderPage.map((m) => m.text)).toEqual(["first"]);
  });
});

describe("reactions", () => {
  it("adds a reaction to a message", async () => {
    const { author, conversation } = await setupConversation();
    const message = await messagesService.createMessage({
      conversationId: conversation.id,
      authorId: author.id,
      channel: "INAPP",
      text: "react to me",
    });

    await messagesService.addReaction(message.id, author.id, "👍");

    const reactions = await prisma.reaction.findMany({ where: { messageId: message.id } });
    expect(reactions).toHaveLength(1);
    expect(reactions[0].emoji).toBe("👍");
    expect(reactions[0].userId).toBe(author.id);
  });

  it("removes a reaction from a message", async () => {
    const { author, conversation } = await setupConversation();
    const message = await messagesService.createMessage({
      conversationId: conversation.id,
      authorId: author.id,
      channel: "INAPP",
      text: "react to me",
    });
    await messagesService.addReaction(message.id, author.id, "👍");

    await messagesService.removeReaction(message.id, author.id, "👍");

    const reactions = await prisma.reaction.findMany({ where: { messageId: message.id } });
    expect(reactions).toHaveLength(0);
  });
});

describe("createThreadReply", () => {
  it("links the reply to its parent message", async () => {
    const { author, conversation } = await setupConversation();
    const parent = await messagesService.createMessage({
      conversationId: conversation.id,
      authorId: author.id,
      channel: "INAPP",
      text: "parent message",
    });

    const reply = await messagesService.createThreadReply({
      parentMessageId: parent.id,
      authorId: author.id,
      channel: "INAPP",
      text: "a reply",
    });

    expect(reply.replyToId).toBe(parent.id);
    const replies = await messagesService.getThreadReplies(parent.id);
    expect(replies).toHaveLength(1);
    expect(replies[0].id).toBe(reply.id);
  });
});
