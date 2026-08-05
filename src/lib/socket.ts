// Scaffolding for a future realtime transport; no connection is established yet.
export type SocketEventHandler = (payload: unknown) => void;

export function connectSocket(_url: string): {
  disconnect: () => void;
  on: (event: string, handler: SocketEventHandler) => void;
} {
  return {
    disconnect: () => {},
    on: () => {},
  };
}
