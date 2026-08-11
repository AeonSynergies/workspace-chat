import { prisma } from "../../lib/prisma.js";
import type { Prisma, WorkspaceRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { logAudit } from "../audit/service.js";

// Fields safe to return to the client for "my own profile" reads — excludes
// passwordHash and twoFactorSecret the same way login()/inviteMember() never
// echo them back either.
const SELF_SELECT = {
  id: true,
  email: true,
  name: true,
  initials: true,
  color: true,
  phone: true,
  bio: true,
  avatarUrl: true,
  timezone: true,
  language: true,
  settings: true,
  notificationPrefs: true,
  privacy: true,
  twoFactorEnabled: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

export async function getSelf(userId: string) {
  return prisma.user.findUniqueOrThrow({ where: { id: userId }, select: SELF_SELECT });
}

// Personal profile/settings/notification/privacy updates are self-service —
// unlike inviteMember/updateMemberRole/removeMember above, nobody is acting
// on someone else's behalf or on the workspace itself, so these intentionally
// skip logAudit (which is scoped to workspace-administration actions).
export async function updateProfile(
  userId: string,
  data: {
    name?: string;
    bio?: string;
    avatarUrl?: string;
    phone?: string;
    timezone?: string;
    language?: string;
  },
) {
  return prisma.user.update({ where: { id: userId }, data, select: SELF_SELECT });
}

export async function updateSettings(userId: string, settings: Prisma.InputJsonValue) {
  return prisma.user.update({ where: { id: userId }, data: { settings }, select: SELF_SELECT });
}

export async function updateNotificationPrefs(
  userId: string,
  notificationPrefs: Prisma.InputJsonValue,
) {
  return prisma.user.update({
    where: { id: userId },
    data: { notificationPrefs },
    select: SELF_SELECT,
  });
}

export async function updatePrivacy(userId: string, privacy: Prisma.InputJsonValue) {
  return prisma.user.update({ where: { id: userId }, data: { privacy }, select: SELF_SELECT });
}

export async function setConversationMuted(
  conversationId: string,
  userId: string,
  muted: boolean,
) {
  return prisma.conversationMember.update({
    where: { conversationId_userId: { conversationId, userId } },
    data: { muted },
  });
}

export async function listMutedConversations(userId: string) {
  return prisma.conversationMember.findMany({
    where: { userId, muted: true },
    include: { conversation: true },
  });
}

export async function listMembers(workspaceId: string) {
  return prisma.workspaceMember.findMany({
    where: { workspaceId },
    include: { user: true },
    orderBy: { joinedAt: "asc" },
  });
}

// Maps to People > Add > "Invite member": creates the user record (with a
// random one-time password the invite email would carry a reset link for)
// plus the workspace membership, and records an audit entry.
export async function inviteMember(
  workspaceId: string,
  email: string,
  name: string,
  actorId: string,
) {
  const temporaryPassword = randomUUID();
  const passwordHash = await bcrypt.hash(temporaryPassword, 10);
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, name, passwordHash, initials, color: "#1558D0" },
  });

  const member = await prisma.workspaceMember.upsert({
    where: { userId_workspaceId: { userId: user.id, workspaceId } },
    update: {},
    create: { userId: user.id, workspaceId, role: "MEMBER" },
    include: { user: true },
  });

  await logAudit({ workspaceId, actorId, action: "member.invited", target: user.email });
  return member;
}

export async function updateMemberRole(memberId: string, role: WorkspaceRole, actorId: string) {
  const member = await prisma.workspaceMember.update({
    where: { id: memberId },
    data: { role },
    include: { user: true },
  });
  await logAudit({
    workspaceId: member.workspaceId,
    actorId,
    action: "role.changed",
    target: member.user.name,
  });
  return member;
}

export async function removeMember(memberId: string, actorId: string) {
  const member = await prisma.workspaceMember.delete({
    where: { id: memberId },
    include: { user: true },
  });
  await logAudit({
    workspaceId: member.workspaceId,
    actorId,
    action: "member.removed",
    target: member.user.name,
  });
  return member;
}
