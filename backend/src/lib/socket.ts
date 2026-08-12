import { randomUUID } from "node:crypto";
import type { Server as HttpServer } from "node:http";
import { Server as SocketIOServer, type Socket } from "socket.io";
import { verifyAccessToken } from "../modules/auth/service.js";
import { prisma } from "./prisma.js";
// Circular by design: these modules emit through getSocketServer()/room
// helpers exported below. Safe because every cross-reference here resolves
// to a hoisted `function` declaration, never a `const`, so it's already
// bound by the time any of these modules' top-level code runs.
import {
  createMessage,
  markConversationRead,
  createCallRecord,
} from "../modules/messages/service.js";
import * as presence from "../modules/members/presence.js";
import * as inAppCalls from "../modules/calls/inAppCalls.js";
import { cancelNudge, scheduleCallTimeout, cancelCallTimeout } from "./bullmq.js";
import { logger } from "./logger.js";

let io: SocketIOServer | undefined;

export function initSocketServer(httpServer: HttpServer, corsOrigins: string[]): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: { origin: corsOrigins, credentials: true },
  });

  io.use((socket, next) => {
    const token =
      (socket.handshake.auth?.token as string | undefined) ??
      socket.handshake.headers.authorization?.replace(/^Bearer /, "");
    if (!token) return next(new Error("Missing auth token"));
    try {
      const payload = verifyAccessToken(token);
      socket.data.userId = payload.sub;
      next();
    } catch {
      next(new Error("Invalid auth token"));
    }
  });

  io.on("connection", (socket) => {
    void handleConnection(socket);
  });

  return io;
}

async function handleConnection(socket: Socket): Promise<void> {
  const userId: string = socket.data.userId;
  logger.info("Socket connected", { socketId: socket.id, userId });

  socket.join(userRoom(userId));

  // The frontend has no multi-workspace switcher wired up yet, so this
  // assumes a single workspace per user (their first membership) - the same
  // simplification the rest of Phase 3 makes.
  const membership = await prisma.workspaceMember.findFirst({ where: { userId } });
  const workspaceId = membership?.workspaceId ?? null;
  socket.data.workspaceId = workspaceId;

  if (workspaceId) {
    socket.join(workspaceRoom(workspaceId));
    await presence.setPresence(workspaceId, userId, "online");
    // The user is here now - don't let a nudge scheduled while they were
    // disconnected fire on top of a conversation they can already see.
    await cancelNudge(workspaceId, userId);
  }

  const memberships = await prisma.conversationMember.findMany({
    where: { userId },
    select: { conversationId: true },
  });
  for (const { conversationId } of memberships) {
    socket.join(conversationRoom(conversationId));
  }

  socket.on("conversation:join", (conversationId: string) => {
    socket.join(conversationRoom(conversationId));
  });
  socket.on("conversation:leave", (conversationId: string) => {
    socket.leave(conversationRoom(conversationId));
  });

  socket.on(
    "message:send",
    (data: {
      conversationId: string;
      channel: "INAPP" | "SMS";
      text: string;
      replyToId?: string;
    }) => {
      createMessage({ ...data, authorId: userId }).catch((err) => {
        logger.error("message:send failed", err);
      });
    },
  );

  socket.on("message:read", (data: { conversationId: string }) => {
    markConversationRead(data.conversationId, userId).catch((err) => {
      logger.error("message:read failed", err);
    });
  });

  socket.on("typing:start", (data: { conversationId: string }) => {
    socket.to(conversationRoom(data.conversationId)).emit("typing:start", {
      conversationId: data.conversationId,
      userId,
    });
  });
  socket.on("typing:stop", (data: { conversationId: string }) => {
    socket.to(conversationRoom(data.conversationId)).emit("typing:stop", {
      conversationId: data.conversationId,
      userId,
    });
  });

  socket.on("presence:heartbeat", (data?: { status?: "online" | "away" }) => {
    if (!workspaceId) return;
    presence.setPresence(workspaceId, userId, data?.status ?? "online").catch((err) => {
      logger.error("presence:heartbeat failed", err);
    });
  });

  socket.on(
    "call:initiate",
    (
      data: { conversationId: string; callType: "audio" | "video"; targetUserIds: string[] },
      callback?: (result: { callId: string }) => void,
    ) => {
      handleCallInitiate(userId, data)
        .then((callId) => callback?.({ callId }))
        .catch((err) => logger.error("call:initiate failed", err));
    },
  );

  socket.on("call:accept", (data: { callId: string }) => {
    handleCallAccept(userId, data.callId).catch((err) => {
      logger.error("call:accept failed", err);
    });
  });

  socket.on("call:decline", (data: { callId: string }) => {
    handleCallDecline(userId, data.callId).catch((err) => {
      logger.error("call:decline failed", err);
    });
  });

  socket.on("call:end", (data: { callId: string }) => {
    handleCallEnd(userId, data.callId).catch((err) => {
      logger.error("call:end failed", err);
    });
  });

  socket.on("call:signal", (data: { targetUserId: string; signal: unknown }) => {
    socket
      .to(userRoom(data.targetUserId))
      .emit("call:signal", { fromUserId: userId, signal: data.signal });
  });

  socket.on("disconnect", () => {
    logger.info("Socket disconnected", { socketId: socket.id, userId });
    if (!workspaceId) return;
    presence.markOffline(workspaceId, userId).catch((err) => {
      logger.error("presence markOffline on disconnect failed", err);
    });
  });
}

// --- In-app call (WebRTC) signalling ----------------------------------------

async function handleCallInitiate(
  initiatorId: string,
  data: { conversationId: string; callType: "audio" | "video"; targetUserIds: string[] },
): Promise<string> {
  const callId = randomUUID();
  const participants = [initiatorId, ...data.targetUserIds];

  await inAppCalls.createCallSession(callId, {
    conversationId: data.conversationId,
    initiatorId,
    participants,
    callType: data.callType,
    status: "ringing",
    startedAt: new Date().toISOString(),
  });

  const initiator = await prisma.user.findUnique({ where: { id: initiatorId } });
  const io = getSocketServer();
  for (const targetUserId of data.targetUserIds) {
    io.to(userRoom(targetUserId)).emit("call:incoming", {
      callId,
      callType: data.callType,
      conversationId: data.conversationId,
      fromUserId: initiatorId,
      from: initiator
        ? { name: initiator.name, initials: initiator.initials, color: initiator.color }
        : { name: "Unknown", initials: "??", color: "#64748B" },
    });
  }

  logger.info("In-app call initiated", {
    callId,
    conversationId: data.conversationId,
    callType: data.callType,
  });

  await scheduleCallTimeout(callId);
  return callId;
}

async function handleCallAccept(userId: string, callId: string): Promise<void> {
  const session = await inAppCalls.updateCallSession(callId, { status: "active" });
  if (!session) return;
  await cancelCallTimeout(callId);
  getSocketServer().to(userRoom(session.initiatorId)).emit("call:accepted", { callId, by: userId });
}

async function handleCallDecline(userId: string, callId: string): Promise<void> {
  const session = await inAppCalls.getCallSession(callId);
  if (!session) return;

  getSocketServer().to(userRoom(session.initiatorId)).emit("call:declined", { callId, by: userId });

  // A group call can still be answered by someone else; only 1:1 calls end
  // outright on a decline.
  if (session.participants.length <= 2) {
    await cancelCallTimeout(callId);
    await inAppCalls.endCallSession(callId);
  }
}

async function handleCallEnd(userId: string, callId: string): Promise<void> {
  const session = await inAppCalls.getCallSession(callId);
  if (!session) return;

  await cancelCallTimeout(callId);
  const io = getSocketServer();
  for (const participantId of session.participants) {
    if (participantId !== userId)
      io.to(userRoom(participantId)).emit("call:ended", { callId, by: userId });
  }

  if (session.status === "active") {
    const durationSeconds = Math.max(
      0,
      Math.round((Date.now() - new Date(session.startedAt).getTime()) / 1000),
    );
    await createCallRecord(session.conversationId, {
      callKind: session.callType === "video" ? "INAPP_VIDEO" : "INAPP_AUDIO",
      status: "COMPLETED",
      duration: durationSeconds,
      startedAt: new Date(session.startedAt),
    });
  }

  logger.info("In-app call ended", { callId, status: session.status });

  await inAppCalls.endCallSession(callId);
}

export function getSocketServer(): SocketIOServer {
  if (!io) throw new Error("Socket.io server has not been initialized yet");
  return io;
}

// Used by the SMS nudge scheduler (modules/messages/service.ts) to skip
// nudging someone who's already looking at the app.
export function isUserConnected(userId: string): boolean {
  return !!io?.sockets.adapter.rooms.get(userRoom(userId))?.size;
}

export function conversationRoom(conversationId: string): string {
  return `conversation:${conversationId}`;
}

export function userRoom(userId: string): string {
  return `user:${userId}`;
}

export function workspaceRoom(workspaceId: string): string {
  return `workspace:${workspaceId}`;
}
