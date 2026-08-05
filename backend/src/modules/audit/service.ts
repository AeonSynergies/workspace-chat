import { prisma } from "../../lib/prisma.js";
import type { Prisma } from "@prisma/client";

export type LogAuditInput = {
  workspaceId: string;
  actorId?: string | null;
  action: string;
  target: string;
  metadata?: Prisma.InputJsonValue;
};

// Shared helper other modules call to record an audit entry (mirrors the
// frontend's AuditLog screen: date/actor/action/target rows).
export async function logAudit(input: LogAuditInput) {
  return prisma.auditLog.create({
    data: {
      workspaceId: input.workspaceId,
      actorId: input.actorId ?? undefined,
      action: input.action,
      target: input.target,
      metadata: input.metadata,
    },
  });
}

export async function listAuditLog(workspaceId: string, limit = 100) {
  return prisma.auditLog.findMany({
    where: { workspaceId },
    include: { actor: true },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}
