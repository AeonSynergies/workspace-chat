import type { PresenceStatus } from "@/types";

export type PresenceState = Record<string, PresenceStatus>;

// Scaffolding for future real-time presence; presence today is still static
// mock data on conversation/member records, so this isn't called anywhere yet.
export function usePresence(): PresenceState {
  return {};
}
