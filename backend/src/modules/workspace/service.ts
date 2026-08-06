import { prisma } from "../../lib/prisma.js";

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
