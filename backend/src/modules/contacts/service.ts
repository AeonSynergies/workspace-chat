import jwt from "jsonwebtoken";
import type { Contact, Conversation } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { getSocketServer, userRoom, conversationRoom } from "../../lib/socket.js";
import { sendSMS, formatPhoneNumber } from "../sms/twilio.js";
import { createQueue } from "../../lib/bullmq.js";
import { logAudit } from "../audit/service.js";
import { deliverWebhook } from "../integrations/webhooks.js";

const INVITE_SECRET =
  process.env.JWT_INVITE_SECRET ?? process.env.JWT_ACCESS_SECRET ?? "dev-access-secret";
const INVITE_TTL_DAYS = 7;

export async function listContacts(workspaceId: string) {
  return prisma.contact.findMany({ where: { workspaceId }, orderBy: { createdAt: "desc" } });
}

export async function createContact(
  workspaceId: string,
  data: { name: string; phone: string; color: string; initials: string },
) {
  const contact = await prisma.contact.create({
    data: { workspaceId, status: "Invite Sent", invitedAt: new Date(), ...data },
  });
  await deliverWebhook(workspaceId, "contact.created", contact);
  return contact;
}

export async function resendInvite(contactId: string) {
  return prisma.contact.update({
    where: { id: contactId },
    data: { status: "Invite Sent", invitedAt: new Date() },
  });
}

export async function deleteContact(contactId: string) {
  return prisma.contact.delete({ where: { id: contactId } });
}

// --- External contact SMS flow ---------------------------------------------

// Called by modules/sms/service.ts handleInbound when a message arrives from
// a phone number with no matching Contact: creates the Contact + its
// external DM conversation and notifies admins, all in one place so "unknown
// number texted in" has a single owner. Idempotent for numbers we already
// know about - returns the existing contact/conversation instead of
// duplicating them.
export async function resolveInboundContact(
  phone: string,
  workspaceId: string,
): Promise<{ contact: Contact; conversation: Conversation; isNewContact: boolean }> {
  let contact = await prisma.contact.findFirst({ where: { workspaceId, phone } });
  let isNewContact = false;

  if (!contact) {
    contact = await prisma.contact.create({
      data: {
        workspaceId,
        name: phone,
        phone,
        status: "contact",
        color: "#64748B",
        initials: phone.replace(/\D/g, "").slice(-2) || "??",
      },
    });
    isNewContact = true;
  }

  let conversation = await prisma.conversation.findFirst({
    where: { workspaceId, contactId: contact.id },
  });
  if (!conversation) {
    conversation = await prisma.conversation.create({
      data: {
        workspaceId,
        contactId: contact.id,
        name: contact.name,
        type: "EXTERNAL",
        defaultChannel: "SMS",
        initials: contact.initials,
        color: contact.color,
        isExternal: true,
      },
    });
  }

  if (isNewContact) {
    await notifyAuthorizedUsersOfNewContact(workspaceId, contact, conversation);
    await deliverWebhook(workspaceId, "contact.created", contact);
  }

  return { contact, conversation, isNewContact };
}

async function notifyAuthorizedUsersOfNewContact(
  workspaceId: string,
  contact: Contact,
  conversation: Conversation,
): Promise<void> {
  const authorizedMembers = await prisma.workspaceMember.findMany({
    where: { workspaceId, role: { in: ["ADMIN", "AUTH_USER"] } },
  });
  const io = getSocketServer();
  for (const member of authorizedMembers) {
    io.to(userRoom(member.userId)).emit("conversation:updated", {
      conversationId: conversation.id,
      unreadCount: 1,
      lastMessage: {
        text: `New contact texted in: ${contact.phone}`,
        createdAt: new Date().toISOString(),
      },
    });
  }
}

const inviteExpiryQueue = createQueue<{ contactId: string }>("contact-invite-expiry");

// Sends a 7-day workspace-invite link over SMS. The token itself is the
// source of truth for expiry (a JWT with a 7d `exp`); the queued expiry
// check just reverts a contact who never accepted back to a plain "contact"
// so they don't stay stuck showing "invited" in the UI forever.
export async function sendWorkspaceInvite(contactId: string, invitedBy: string): Promise<void> {
  const contact = await prisma.contact.findUniqueOrThrow({ where: { id: contactId } });

  const token = jwt.sign(
    { contactId: contact.id, workspaceId: contact.workspaceId },
    INVITE_SECRET,
    {
      expiresIn: `${INVITE_TTL_DAYS}d`,
    },
  );
  const inviteUrl = `${process.env.FRONTEND_URL ?? "http://localhost:3000"}/invite?token=${token}`;

  await sendSMS(
    formatPhoneNumber(contact.phone),
    `You've been invited to join the workspace: ${inviteUrl}`,
  );

  await prisma.contact.update({
    where: { id: contactId },
    data: { status: "invited", invitedAt: new Date() },
  });

  await inviteExpiryQueue.add(
    "check-expiry",
    { contactId },
    { delay: INVITE_TTL_DAYS * 24 * 60 * 60 * 1000 },
  );

  await logAudit({
    workspaceId: contact.workspaceId,
    actorId: invitedBy,
    action: "contact.invited",
    target: contact.phone,
  });
}

// Called once a contact accepts an invite and creates/links their account:
// promotes them from a phone-only Contact to a full workspace participant.
export async function upgradeContactToExternal(contactId: string, userId: string): Promise<void> {
  const contact = await prisma.contact.findUniqueOrThrow({ where: { id: contactId } });

  await prisma.contact.update({ where: { id: contactId }, data: { status: "external" } });

  await prisma.workspaceMember.upsert({
    where: { userId_workspaceId: { userId, workspaceId: contact.workspaceId } },
    update: {},
    create: { userId, workspaceId: contact.workspaceId, role: "EXTERNAL" },
  });

  const conversation = await prisma.conversation.findFirst({
    where: { workspaceId: contact.workspaceId, contactId: contact.id },
  });
  if (conversation) {
    await prisma.conversationMember.upsert({
      where: { conversationId_userId: { conversationId: conversation.id, userId } },
      update: {},
      create: { conversationId: conversation.id, userId },
    });

    const message = await prisma.message.create({
      data: { conversationId: conversation.id, channel: "INAPP", text: "Joined workspace" },
      include: { author: true, attachments: true, reactions: true },
    });
    getSocketServer().to(conversationRoom(conversation.id)).emit("message:new", message);
  }

  await logAudit({
    workspaceId: contact.workspaceId,
    actorId: userId,
    action: "contact.upgraded",
    target: contact.phone,
  });
}
