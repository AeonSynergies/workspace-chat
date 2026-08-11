import { prisma } from "../../lib/prisma.js";
import type { WorkspaceRole } from "@prisma/client";
import { inviteMember, updateMemberRole } from "../members/service.js";

export async function listWorkspacesForUser(userId: string) {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    include: { workspace: true },
  });
  return memberships.map((m) => ({ ...m.workspace, role: m.role }));
}

export async function getWorkspace(workspaceId: string) {
  return prisma.workspace.findUniqueOrThrow({ where: { id: workspaceId } });
}

export type UpdateWorkspaceInput = {
  name?: string;
  slug?: string;
  color?: string;
  initials?: string;
};

export async function updateWorkspace(workspaceId: string, data: UpdateWorkspaceInput) {
  return prisma.workspace.update({ where: { id: workspaceId }, data });
}

// Onboarding step 1 (workspace name/slug) checks this live as the admin
// types a slug — excludeWorkspaceId lets a workspace keep its own slug when
// re-saving unchanged settings rather than flagging it as taken by itself.
export async function checkSlugAvailable(
  slug: string,
  excludeWorkspaceId?: string,
): Promise<boolean> {
  const existing = await prisma.workspace.findUnique({ where: { slug } });
  if (!existing) return true;
  return existing.id === excludeWorkspaceId;
}

export type InviteInput = { email: string; name: string; role?: WorkspaceRole };

// Onboarding step 3 (team invites) — batches members/service.ts's single
// inviteMember (each call upserts a user + membership and logs its own audit
// entry, same as People > Add today) rather than a bespoke bulk-insert path.
export async function sendInvites(workspaceId: string, invites: InviteInput[], actorId: string) {
  const results = [];
  for (const invite of invites) {
    const member = await inviteMember(workspaceId, invite.email, invite.name, actorId);
    results.push(
      invite.role && invite.role !== "MEMBER"
        ? await updateMemberRole(member.id, invite.role, actorId)
        : member,
    );
  }
  return results;
}

export async function completeOnboarding(workspaceId: string) {
  return prisma.workspace.update({
    where: { id: workspaceId },
    data: { onboardingCompletedAt: new Date() },
  });
}

export async function getOnboardingStatus(workspaceId: string) {
  const workspace = await prisma.workspace.findUniqueOrThrow({
    where: { id: workspaceId },
    select: { onboardingCompletedAt: true },
  });
  return {
    completed: workspace.onboardingCompletedAt !== null,
    completedAt: workspace.onboardingCompletedAt,
  };
}
