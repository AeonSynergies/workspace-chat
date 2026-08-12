import { describe, it, expect } from "vitest";
import { prisma } from "../lib/prisma.js";
import * as contactsService from "../modules/contacts/service.js";

let counter = 0;
function unique(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now()}-${counter}`;
}

async function setupWorkspace() {
  return prisma.workspace.create({
    data: { name: "WS", slug: unique("ws"), color: "#1558D0", initials: "W" },
  });
}

describe("createContact", () => {
  it("creates a contact with a phone number", async () => {
    const workspace = await setupWorkspace();

    const contact = await contactsService.createContact(workspace.id, {
      name: "Jamie Rivera",
      phone: "+15550001111",
      color: "#0F8A78",
      initials: "JR",
    });

    const stored = await prisma.contact.findUnique({ where: { id: contact.id } });
    expect(stored).not.toBeNull();
    expect(stored?.phone).toBe("+15550001111");
    expect(stored?.status).toBe("Invite Sent");
  });
});

describe("sendWorkspaceInvite", () => {
  it("updates the contact status to invited", async () => {
    const workspace = await setupWorkspace();
    const inviter = await prisma.user.create({
      data: {
        email: `${unique("inviter")}@example.com`,
        name: "Inviter",
        passwordHash: "x",
        initials: "IN",
        color: "#000",
      },
    });
    const contact = await contactsService.createContact(workspace.id, {
      name: "Jamie Rivera",
      phone: "+15550002222",
      color: "#0F8A78",
      initials: "JR",
    });

    await contactsService.sendWorkspaceInvite(contact.id, inviter.id);

    const updated = await prisma.contact.findUnique({ where: { id: contact.id } });
    expect(updated?.status).toBe("invited");
  });
});

describe("upgradeContactToExternal", () => {
  it("promotes the contact to an EXTERNAL workspace member and joins their conversation", async () => {
    const workspace = await setupWorkspace();
    const phone = "+15550003333";
    const contact = await contactsService.createContact(workspace.id, {
      name: "Jamie Rivera",
      phone,
      color: "#0F8A78",
      initials: "JR",
    });
    // Mirrors the real flow: an inbound SMS from this contact creates their
    // external conversation before anyone accepts an invite.
    const { conversation } = await contactsService.resolveInboundContact(phone, workspace.id);
    const newUser = await prisma.user.create({
      data: {
        email: `${unique("newuser")}@example.com`,
        name: "Jamie Rivera",
        passwordHash: "x",
        initials: "JR",
        color: "#0F8A78",
      },
    });

    await contactsService.upgradeContactToExternal(contact.id, newUser.id);

    const updatedContact = await prisma.contact.findUnique({ where: { id: contact.id } });
    expect(updatedContact?.status).toBe("external");

    const membership = await prisma.workspaceMember.findUnique({
      where: { userId_workspaceId: { userId: newUser.id, workspaceId: workspace.id } },
    });
    expect(membership?.role).toBe("EXTERNAL");

    const conversationMember = await prisma.conversationMember.findUnique({
      where: { conversationId_userId: { conversationId: conversation.id, userId: newUser.id } },
    });
    expect(conversationMember).not.toBeNull();
  });
});
