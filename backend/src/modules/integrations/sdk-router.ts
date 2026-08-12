// Express (not tRPC) routes for third-party host apps embedding the SDK
// (packages/sdk) — tRPC's AppRouter type isn't something an external app can
// consume, so this follows the same plain-REST pattern as modules/auth/
// router.ts and modules/messages/attachments.ts instead of extending the
// internal-only integrationsRouter (tRPC) in this module's router.ts.
import { randomUUID } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { issueTokensForUser } from "../auth/service.js";
import { verifyToken, type AuthenticatedRequest } from "../auth/middleware.js";

export const sdkRouter = Router();

type IntegrationApiKeyConfig = { apiKey?: string };

// Host apps identify their own user however they like; we map that identity
// onto a real Workspace Chat User via a deterministic synthetic email scoped
// to the integration, so the same host user always resolves to the same
// workspace member across sessions. There's no separate "external SDK
// identity" model in this schema (see prisma/schema.prisma's 11-model
// comment) — this mirrors how members/service.ts's inviteMember already
// upserts a User by email.
function bridgeEmail(integrationId: string, hostUserId: string): string {
  return `sdk+${integrationId}+${hostUserId}@embed.workspacechat.local`;
}

const exchangeSchema = z.object({
  apiKey: z.string().min(1),
  hostUserId: z.string().min(1),
  hostUserName: z.string().optional(),
});

/**
 * @openapi
 * /api/sdk/auth/exchange:
 *   post:
 *     summary: Exchange an integration API key + host user identity for a Workspace Chat token pair
 *     tags: [SDK Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [apiKey, hostUserId]
 *             properties:
 *               apiKey: { type: string }
 *               hostUserId: { type: string }
 *               hostUserName: { type: string }
 *     responses:
 *       200:
 *         description: Access/refresh token pair, workspaceId, and the bridged user.
 *       401:
 *         description: Invalid API key.
 */
sdkRouter.post("/auth/exchange", async (req, res) => {
  const parsed = exchangeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const { apiKey, hostUserId, hostUserName } = parsed.data;

  const integration = await prisma.integration.findFirst({
    where: { status: "connected", config: { path: ["apiKey"], equals: apiKey } },
  });
  if (!integration) {
    res.status(401).json({ error: "Invalid API key" });
    return;
  }

  const email = bridgeEmail(integration.id, hostUserId);
  const name = hostUserName ?? "Embedded user";
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const user = await prisma.user.upsert({
    where: { email },
    update: { name },
    create: { email, name, passwordHash: randomUUID(), initials, color: "#64748B" },
  });

  await prisma.workspaceMember.upsert({
    where: { userId_workspaceId: { userId: user.id, workspaceId: integration.workspaceId } },
    update: {},
    create: { userId: user.id, workspaceId: integration.workspaceId, role: "EXTERNAL" },
  });

  const { accessToken, refreshToken } = await issueTokensForUser(
    { id: user.id, email: user.email },
    `sdk:${integration.name}`,
  );

  res.json({
    accessToken,
    refreshToken,
    workspaceId: integration.workspaceId,
    user: { id: user.id, name: user.name, initials: user.initials, color: user.color },
  });
});

// Every route below requires the Workspace JWT minted by /auth/exchange
// above, not the API key — the API key only proves "this host app is who it
// says it is", once. Ordinary embed requests are made as the bridged user.
sdkRouter.use(verifyToken);

// No per-request workspaceId in AuthenticatedRequest (verifyToken only sets
// {id, email} — see auth/middleware.ts), so this resolves it from the
// bridged user's membership. Single-workspace-per-embed simplification:
// same "first membership wins" pattern already used by
// modules/sms/service.ts's defaultWorkspaceId() and lib/socket.ts.
async function resolveWorkspaceId(userId: string): Promise<string | null> {
  const membership = await prisma.workspaceMember.findFirst({ where: { userId } });
  return membership?.workspaceId ?? null;
}

/**
 * @openapi
 * /api/sdk/context/{entityType}/{entityId}:
 *   get:
 *     summary: Look up the conversation linked to a host-app entity
 *     tags: [SDK Auth]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: entityType
 *         required: true
 *         schema: { type: string }
 *       - in: path
 *         name: entityId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: The linked conversation.
 *       404:
 *         description: No workspace for this user, or no conversation exists for this entity yet.
 */
sdkRouter.get("/context/:entityType/:entityId", async (req: AuthenticatedRequest, res) => {
  const workspaceId = await resolveWorkspaceId(req.user!.id);
  if (!workspaceId) {
    res.status(404).json({ error: "No workspace found for this user" });
    return;
  }

  const conversation = await prisma.conversation.findFirst({
    where: {
      workspaceId,
      contextType: req.params.entityType,
      externalEntityId: req.params.entityId,
    },
  });
  if (!conversation) {
    res.status(404).json({ error: "No conversation exists for this entity yet" });
    return;
  }
  res.json(conversation);
});

const createContextSchema = z.object({
  entityType: z.string().min(1),
  entityId: z.string().min(1),
  entityName: z.string().min(1),
  metadata: z.record(z.unknown()).optional(),
});

/**
 * @openapi
 * /api/sdk/context:
 *   post:
 *     summary: Create (or fetch) the conversation linked to a host-app entity
 *     tags: [SDK Auth]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [entityType, entityId, entityName]
 *             properties:
 *               entityType: { type: string }
 *               entityId: { type: string }
 *               entityName: { type: string }
 *               metadata: { type: object }
 *     responses:
 *       200:
 *         description: "The existing conversation for this entity (created=false)."
 *       201:
 *         description: "A newly created conversation for this entity (created=true)."
 *       404:
 *         description: No workspace found for this user.
 */
sdkRouter.post("/context", async (req: AuthenticatedRequest, res) => {
  const parsed = createContextSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const { entityType, entityId, entityName, metadata } = parsed.data;

  const workspaceId = await resolveWorkspaceId(req.user!.id);
  if (!workspaceId) {
    res.status(404).json({ error: "No workspace found for this user" });
    return;
  }

  const existing = await prisma.conversation.findFirst({
    where: { workspaceId, contextType: entityType, externalEntityId: entityId },
  });
  if (existing) {
    res.json({ conversation: existing, created: false });
    return;
  }

  const initials = entityName.slice(0, 2).toUpperCase();
  const conversation = await prisma.conversation.create({
    data: {
      workspaceId,
      name: entityName,
      type: "PERSON",
      defaultChannel: "INAPP",
      initials,
      color: "#1558D0",
      contextType: entityType,
      externalEntityId: entityId,
      context: {
        entityType,
        entityId,
        entityName,
        metadata: (metadata ?? {}) as Prisma.InputJsonValue,
      } as Prisma.InputJsonValue,
      members: { create: { userId: req.user!.id } },
    },
  });

  res.status(201).json({ conversation, created: true });
});
