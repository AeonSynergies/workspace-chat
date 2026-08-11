import { io, type Socket } from "socket.io-client";
import { API_URL, getAccessToken } from "./auth";

// Mirrors backend/src/lib/socket.ts + modules/messages/{service,attachments}.ts.
// Payload shapes are kept structural/minimal here rather than importing the
// backend's Prisma types, so the frontend isn't coupled to the generated
// Prisma Client.
export type ServerMessage = {
  id: string;
  conversationId: string;
  authorId: string | null;
  channel: "INAPP" | "SMS";
  text: string;
  status: "SENT" | "DELIVERED" | "READ";
  replyToId: string | null;
  createdAt: string;
  author?: { id: string; name: string; initials: string; color: string } | null;
  attachments?: unknown[];
  reactions?: { id: string; messageId: string; userId: string; emoji: string }[];
  type?: "TEXT" | "CALL_RECORD";
  callKind?: "INAPP_AUDIO" | "INAPP_VIDEO" | "PHONE" | null;
  callDuration?: number | null;
  callStatus?: "COMPLETED" | "MISSED" | "FAILED" | null;
  callStartedAt?: string | null;
};

export type CallSignal =
  | { kind: "offer"; sdp: RTCSessionDescriptionInit }
  | { kind: "answer"; sdp: RTCSessionDescriptionInit }
  | { kind: "ice-candidate"; candidate: RTCIceCandidateInit };

export type ServerToClientEvents = {
  "message:new": (message: ServerMessage) => void;
  "message:updated": (message: ServerMessage) => void;
  "message:reaction": (payload: {
    reaction: { messageId: string; userId: string; emoji: string };
    removed: boolean;
  }) => void;
  "typing:start": (payload: { conversationId: string; userId: string }) => void;
  "typing:stop": (payload: { conversationId: string; userId: string }) => void;
  "presence:update": (payload: {
    workspaceId: string;
    userId: string;
    status: "online" | "away" | "offline";
    lastSeen: string;
  }) => void;
  "conversation:updated": (payload: {
    conversationId: string;
    unreadCount: number;
    lastMessage?: { text: string; createdAt: string };
  }) => void;
  "conversation:channel-changed": (payload: {
    conversationId: string;
    channel: "INAPP" | "SMS";
    changedAt: string;
  }) => void;
  "attachment:new": (attachment: { id: string; messageId: string; url: string }) => void;

  "call:incoming": (payload: {
    callId: string;
    callType: "audio" | "video";
    conversationId: string;
    fromUserId: string;
    from: { name: string; initials: string; color: string };
  }) => void;
  "call:accepted": (payload: { callId: string; by: string }) => void;
  "call:declined": (payload: { callId: string; by: string }) => void;
  "call:ended": (payload: { callId: string; by: string }) => void;
  "call:signal": (payload: { fromUserId: string; signal: CallSignal }) => void;
  "call:missed": (payload: { callId: string }) => void;
  "call:updated": (payload: { callId: string; status: string; duration?: number | null }) => void;
};

export type ClientToServerEvents = {
  "conversation:join": (conversationId: string) => void;
  "conversation:leave": (conversationId: string) => void;
  "message:send": (data: {
    conversationId: string;
    channel: "INAPP" | "SMS";
    text: string;
    replyToId?: string;
  }) => void;
  "message:read": (data: { conversationId: string }) => void;
  "typing:start": (data: { conversationId: string }) => void;
  "typing:stop": (data: { conversationId: string }) => void;
  "presence:heartbeat": (data?: { status?: "online" | "away" }) => void;

  "call:initiate": (
    data: { conversationId: string; callType: "audio" | "video"; targetUserIds: string[] },
    callback?: (result: { callId: string }) => void,
  ) => void;
  "call:accept": (data: { callId: string }) => void;
  "call:decline": (data: { callId: string }) => void;
  "call:end": (data: { callId: string }) => void;
  "call:signal": (data: { targetUserId: string; signal: CallSignal }) => void;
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
