import { useEffect, useState } from "react";
import { CONVERSATIONS } from "@/components/layout/Sidebar.constants";
import { getSocket } from "@/lib/socket";

// Aggregates unread counts across *every* conversation in every tab, for
// BottomNav's Chat-tab badge (task item 2). Sidebar.tsx already keeps a
// similar live overlay, but it's scoped to whatever single tab is currently
// open there - there's no server endpoint that returns a workspace-wide
// unread total, so this mirrors the same conversation:updated event Sidebar
// listens to and keeps a running total across all conversation ids instead,
// per the task's guidance to add a small client-side aggregator rather than
// a new backend call.
export function useUnreadCount(): number {
  const [overrides, setOverrides] = useState<Record<string, number>>({});

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onConversationUpdated = (payload: { conversationId: string; unreadCount: number }) => {
      setOverrides((prev) => ({ ...prev, [payload.conversationId]: payload.unreadCount }));
    };
    socket.on("conversation:updated", onConversationUpdated);
    return () => {
      socket.off("conversation:updated", onConversationUpdated);
    };
  }, []);

  let total = 0;
  for (const sections of Object.values(CONVERSATIONS)) {
    for (const section of sections) {
      for (const item of section.items) {
        total += overrides[item.id] ?? item.unread ?? 0;
      }
    }
  }
  return total;
}
