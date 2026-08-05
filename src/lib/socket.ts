import { io, type Socket } from "socket.io-client";
import { getAccessToken } from "./auth";
import { API_URL } from "./api";

let socket: Socket | null = null;

export function connectSocket(): Socket {
  if (socket?.connected) return socket;
  socket = io(API_URL, {
    auth: { token: getAccessToken() },
    autoConnect: true,
  });
  return socket;
}

export function getSocket(): Socket | null {
  return socket;
}

export function disconnectSocket(): void {
  socket?.disconnect();
  socket = null;
}
