import { prisma } from "../../lib/prisma.js";
import { sendSms } from "./twilio.js";
import { getSocketServer, conversationRoom } from "../../lib/socket.js";

export async function sendTestSms(to: string, body: string) {
  return sendSms(to, body);
}

// Handles Twilio's inbound-SMS webhook payload: matches the sender's phone
// number to a Contact, finds that contact's external conversation, and
// appends the message — mirrors the frontend's "Switched to SMS" thread
// divider behavior.
export async function receiveInboundSms(input: { from: string; to: string; body: string }) {
  const contact = await prisma.contact.findFirst({ where: { phone: input.from } });
  if (!contact) return null;

  const conversation = await prisma.conversation.findFirst({
    where: { workspaceId: contact.workspaceId, isExternal: true, name: contact.name },
  });
  if (!conversation) return null;

  const message = await prisma.message.create({
    data: { conversationId: conversation.id, channel: "SMS", text: input.body },
    include: { author: true, attachments: true, reactions: true },
  });

  getSocketServer().to(conversationRoom(conversation.id)).emit("message:new", message);
  return message;
}
