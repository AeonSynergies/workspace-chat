import type { Server as HttpServer } from "node:http";
import { Server as SocketIOServer, type Socket } from "socket.io";
import { verifyAccessToken } from "../modules/auth/service.js";
import { prisma } from "./prisma.js";
// Circular by design: these modules emit through getSocketServer()/room
// helpers exported below. Safe because every cross-reference here resolves
// to a hoisted `function` declaration, never a `const`, so it's already
// bound by the time any of these modules' top-level code runs.
import { createMessage, markConversationRead } from "../modules/messages/service.js";
import * as presence from "../modules/members/presence.js";
import { cancelNudge } from "./bullmq.js";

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
        console.error("message:send failed:", err);
      });
    },
  );

  socket.on("message:read", (data: { conversationId: string }) => {
    markConversationRead(data.conversationId, userId).catch((err) => {
      console.error("message:read failed:", err);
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
      console.error("presence:heartbeat failed:", err);
    });
  });

  socket.on("disconnect", () => {
    if (!workspaceId) return;
    presence.markOffline(workspaceId, userId).catch((err) => {
      console.error("presence markOffline on disconnect failed:", err);
    });
  });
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
