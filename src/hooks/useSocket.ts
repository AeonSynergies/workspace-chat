export type SocketConnectionState = "disconnected" | "connecting" | "connected";

// Scaffolding for a future realtime transport; not connected or called anywhere yet.
export function useSocket(): { status: SocketConnectionState } {
  return { status: "disconnected" };
}
