import { prisma } from "../../lib/prisma.js";

export async function listIntegrations(workspaceId: string) {
  return prisma.integration.findMany({ where: { workspaceId }, orderBy: { createdAt: "asc" } });
}

export async function connectIntegration(workspaceId: string, name: string, provider: string) {
  return prisma.integration.create({ data: { workspaceId, name, provider, status: "connected" } });
}

export async function disconnectIntegration(integrationId: string) {
  return prisma.integration.update({
    where: { id: integrationId },
    data: { status: "disconnected" },
  });
}
