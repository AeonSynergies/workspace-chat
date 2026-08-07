import { useEffect, useRef, useState, useCallback } from "react";
import type { PresenceStatus } from "@/types";
import { getSocket } from "@/lib/socket";

const HEARTBEAT_INTERVAL_MS = 30_000;

export type PresenceRecord = { status: PresenceStatus; lastSeen: string };
export type PresenceState = Record<string, PresenceRecord>;

export type UsePresenceResult = {
  presence: PresenceState;
  // Best-effort lookup: keyed by userId, the same id the backend's
  // presence:update payload carries. The mock sidebar/header data in this
  // phase doesn't carry real userIds on its Conversation records yet, so
  // callers should fall back to their existing static `presence` field when
  // this returns undefined — it lights up once a real member id is passed.
  statusFor: (userId: string) => PresenceStatus | undefined;
};

export function usePresence(): UsePresenceResult {
  const [presence, setPresence] = useState<PresenceState>({});
  const presenceRef = useRef(presence);
  presenceRef.current = presence;

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const currentStatus = (): "online" | "away" =>
      document.visibilityState === "hidden" ? "away" : "online";

    // Heartbeats keep firing (with whichever status is current) while the
    // tab is hidden too, so the Redis TTL doesn't lapse and flip the user
    // fully offline just for being tabbed away rather than disconnected.
    const heartbeat = () => socket.emit("presence:heartbeat", { status: currentStatus() });
    heartbeat();
    const interval = setInterval(heartbeat, HEARTBEAT_INTERVAL_MS);

    // Fire immediately on the hidden<->visible transition too, instead of
    // waiting up to 30s for the next scheduled heartbeat to reflect it.
    const onVisibilityChange = () => heartbeat();
    document.addEventListener("visibilitychange", onVisibilityChange);

    const onPresenceUpdate = (payload: {
      workspaceId: string;
      userId: string;
      status: PresenceStatus;
      lastSeen: string;
    }) => {
      setPresence((prev) => ({
        ...prev,
        [payload.userId]: { status: payload.status, lastSeen: payload.lastSeen },
      }));
    };
    socket.on("presence:update", onPresenceUpdate);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      socket.off("presence:update", onPresenceUpdate);
    };
  }, []);

  const statusFor = useCallback((userId: string) => presenceRef.current[userId]?.status, []);

  return { presence, statusFor };
}
