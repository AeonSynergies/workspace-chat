import type { Server as HttpServer } from "node:http";
import { Server as SocketIOServer } from "socket.io";
import { verifyAccessToken } from "../modules/auth/service.js";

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
    socket.on("conversation:join", (conversationId: string) => {
      socket.join(conversationRoom(conversationId));
    });
    socket.on("conversation:leave", (conversationId: string) => {
      socket.leave(conversationRoom(conversationId));
    });
  });

  return io;
}

export function getSocketServer(): SocketIOServer {
  if (!io) throw new Error("Socket.io server has not been initialized yet");
  return io;
}

export function conversationRoom(conversationId: string): string {
  return `conversation:${conversationId}`;
}

export function userRoom(userId: string): string {
  return `user:${userId}`;
}
