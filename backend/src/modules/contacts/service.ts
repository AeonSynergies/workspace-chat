import { prisma } from "../../lib/prisma.js";

export async function listContacts(workspaceId: string) {
  return prisma.contact.findMany({ where: { workspaceId }, orderBy: { createdAt: "desc" } });
}

export async function createContact(
  workspaceId: string,
  data: { name: string; phone: string; color: string; initials: string },
) {
  return prisma.contact.create({
    data: { workspaceId, status: "Invite Sent", invitedAt: new Date(), ...data },
  });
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
