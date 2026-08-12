// Demo/dev data for a fresh database - run with `pnpm db:seed` (see
// package.json). Safe to re-run: every create is preceded by a lookup
// (upsert or findFirst-then-create) keyed on a stable field, so re-seeding
// an already-seeded database doesn't create duplicates.
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function upsertUser(data: {
  email: string;
  name: string;
  password: string;
  initials: string;
  color: string;
  phone?: string;
}) {
  const passwordHash = await bcrypt.hash(data.password, 10);
  return prisma.user.upsert({
    where: { email: data.email },
    update: {},
    create: {
      email: data.email,
      name: data.name,
      passwordHash,
      initials: data.initials,
      color: data.color,
      phone: data.phone,
    },
  });
}

async function main() {
  const workspace = await prisma.workspace.upsert({
    where: { slug: "acme-corp" },
    update: {},
    create: {
      name: "Acme Corp",
      slug: "acme-corp",
      color: "#1558D0",
      initials: "AC",
      onboardingCompletedAt: new Date(),
    },
  });

  // The requested "role: owner" has no matching WorkspaceRole enum value
  // (ADMIN | AUTH_USER | MEMBER | EXTERNAL - see prisma/schema.prisma) -
  // ADMIN is the closest equivalent and is what the rest of the app treats
  // as the top permission tier.
  const owner = await upsertUser({
    email: "admin@acme.com",
    password: "Admin1234!",
    name: "Alex Rivera",
    initials: "AR",
    color: "#1558D0",
  });

  const jordan = await upsertUser({
    email: "jordan.lee@acme.com",
    password: "Member1234!",
    name: "Jordan Lee",
    initials: "JL",
    color: "#7C3AED",
  });
  const sam = await upsertUser({
    email: "sam.chen@acme.com",
    password: "Member1234!",
    name: "Sam Chen",
    initials: "SC",
    color: "#0F8A78",
  });
  const taylor = await upsertUser({
    email: "taylor.brooks@acme.com",
    password: "Member1234!",
    name: "Taylor Brooks",
    initials: "TB",
    color: "#D97706",
  });

  // One member per remaining WorkspaceRole value, so the seeded workspace
  // exercises all four roles between the owner and its three members.
  const memberships: Array<[string, "ADMIN" | "AUTH_USER" | "MEMBER" | "EXTERNAL"]> = [
    [owner.id, "ADMIN"],
    [jordan.id, "AUTH_USER"],
    [sam.id, "MEMBER"],
    [taylor.id, "EXTERNAL"],
  ];
  for (const [userId, role] of memberships) {
    await prisma.workspaceMember.upsert({
      where: { userId_workspaceId: { userId, workspaceId: workspace.id } },
      update: { role },
      create: { userId, workspaceId: workspace.id, role },
    });
  }

  // --- Conversations: 1 DM, 1 group, 1 broadcast --------------------------

  async function upsertConversation(
    name: string,
    data: Omit<Parameters<typeof prisma.conversation.create>[0]["data"], "name" | "workspaceId">,
    memberUserIds: string[],
  ) {
    let conversation = await prisma.conversation.findFirst({
      where: { workspaceId: workspace.id, name },
    });
    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: { workspaceId: workspace.id, name, ...data },
      });
    }
    for (const userId of memberUserIds) {
      await prisma.conversationMember.upsert({
        where: { conversationId_userId: { conversationId: conversation.id, userId } },
        update: {},
        create: { conversationId: conversation.id, userId },
      });
    }
    return conversation;
  }

  const dm = await upsertConversation(
    "Jordan Lee",
    { type: "PERSON", initials: "JL", color: "#7C3AED", defaultChannel: "INAPP" },
    [owner.id, jordan.id],
  );
  const group = await upsertConversation(
    "Acme Leadership",
    {
      type: "GROUP",
      initials: "AL",
      color: "#0F8A78",
      defaultChannel: "INAPP",
      subtitle: "Alex, Jordan, Sam, Taylor",
    },
    [owner.id, jordan.id, sam.id, taylor.id],
  );
  const broadcast = await upsertConversation(
    "All Hands Announcements",
    {
      type: "BROADCAST",
      initials: "AH",
      color: "#D97706",
      defaultChannel: "SMS",
      subtitle: "Broadcast · Acme Corp",
    },
    [owner.id, jordan.id, sam.id, taylor.id],
  );

  async function seedMessage(conversationId: string, authorId: string | null, text: string) {
    const existing = await prisma.message.findFirst({ where: { conversationId, text } });
    if (existing) return existing;
    return prisma.message.create({
      data: { conversationId, authorId, channel: "INAPP", text },
    });
  }
  await seedMessage(dm.id, owner.id, "Hey Jordan, welcome to Acme Corp!");
  await seedMessage(group.id, owner.id, "Kicking off our leadership sync thread here.");
  await seedMessage(
    broadcast.id,
    owner.id,
    "Welcome to Acme Corp's company-wide announcements channel.",
  );

  // --- External contacts ---------------------------------------------------

  async function upsertContact(data: {
    name: string;
    phone: string;
    status: string;
    color: string;
    initials: string;
    invitedAt?: Date;
  }) {
    let contact = await prisma.contact.findFirst({
      where: { workspaceId: workspace.id, phone: data.phone },
    });
    if (!contact) {
      contact = await prisma.contact.create({ data: { workspaceId: workspace.id, ...data } });
    }
    return contact;
  }

  const morgan = await upsertContact({
    name: "Morgan Diaz",
    phone: "+15551234567",
    status: "Invite Sent",
    color: "#DC2626",
    initials: "MD",
    invitedAt: new Date(),
  });
  await upsertContact({
    name: "Casey Kim",
    phone: "+15559876543",
    status: "contact",
    color: "#1558D0",
    initials: "CK",
  });

  const externalConversation = await prisma.conversation.findFirst({
    where: { workspaceId: workspace.id, contactId: morgan.id },
  });
  if (!externalConversation) {
    await prisma.conversation.create({
      data: {
        workspaceId: workspace.id,
        contactId: morgan.id,
        name: morgan.name,
        type: "EXTERNAL",
        defaultChannel: "SMS",
        initials: morgan.initials,
        color: morgan.color,
        isExternal: true,
      },
    });
  }

  // --- Integrations (all disconnected) --------------------------------------
  // Matches the demo names/colors shown in Settings > Connected Apps
  // (src/components/settings/ConnectedApps.tsx).

  const integrations: Array<{ name: string; provider: string }> = [
    { name: "ERP Finance", provider: "erp" },
    { name: "CRM Pro", provider: "crm" },
    { name: "Recruitment ATS", provider: "ats" },
    { name: "Dispatch Ops", provider: "dispatch" },
    { name: "Fleet Management", provider: "fleet" },
  ];
  for (const integration of integrations) {
    const existing = await prisma.integration.findFirst({
      where: { workspaceId: workspace.id, provider: integration.provider },
    });
    if (!existing) {
      await prisma.integration.create({
        data: { workspaceId: workspace.id, ...integration, status: "disconnected" },
      });
    }
  }

  console.log("Seed complete:");
  console.log(`  Workspace: ${workspace.name} (${workspace.slug})`);
  console.log("  Owner login: admin@acme.com / Admin1234!");
  console.log(
    "  Member logins: jordan.lee@acme.com, sam.chen@acme.com, taylor.brooks@acme.com (password: Member1234!)",
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
