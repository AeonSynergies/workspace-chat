import { prisma } from "../../lib/prisma.js";
import type { WorkspaceRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { logAudit } from "../audit/service.js";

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
