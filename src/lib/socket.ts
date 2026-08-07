import { io, type Socket } from "socket.io-client";
import { API_URL, getAccessToken } from "./auth";

// Mirrors backend/src/lib/socket.ts + modules/messages/{service,attachments}.ts.
// Payload shapes are kept structural/minimal here rather than importing the
// backend's Prisma types, so the frontend isn't coupled to the generated
// Prisma Client.
export type ServerToClientEvents = {
  "message:new": (message: { id: string; conversationId: string; text: string }) => void;
  "message:reaction": (reaction: { id: string; messageId: string; emoji: string }) => void;
  "attachment:new": (attachment: { id: string; messageId: string; url: string }) => void;
};

export type ClientToServerEvents = {
  "conversation:join": (conversationId: string) => void;
  "conversation:leave": (conversationId: string) => void;
};

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: AppSocket | null = null;

export function connectSocket(): AppSocket {
  if (socket?.connected) return socket;
  socket = io(API_URL, {
    // Re-read the token on every (re)connect attempt rather than once at
    // construction time, since access tokens are short-lived (15 min) and
    // live in memory only (see lib/auth.ts) — a long-lived socket needs the
    // current token, not whatever was valid when connectSocket() was called.
    auth: (cb) => cb({ token: getAccessToken() }),
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 30000,
    randomizationFactor: 0.5,
  });
  return socket;
}

export function getSocket(): AppSocket | null {
  return socket;
}

export function disconnectSocket(): void {
  socket?.disconnect();
  socket = null;
}
