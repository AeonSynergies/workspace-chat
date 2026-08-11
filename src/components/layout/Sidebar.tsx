import { useEffect, useState } from "react";
import { Search, Megaphone, Pencil, Plus, MessageSquareOff } from "lucide-react";
import { PresenceDot } from "@/components/ui/presence-dot";
import { EmptyState } from "@/components/ui/empty-state";
import { CONVERSATIONS } from "@/components/layout/Sidebar.constants";
import { usePresence } from "@/hooks/usePresence";
import { getSocket } from "@/lib/socket";
import type { SidebarProps, SectionMeta, TabKey } from "@/types";

const EMPTY_COPY: Record<TabKey, string> = {
  dms: "Start a direct message and it'll show up here.",
  groups: "Create a group to start collaborating with your team.",
  broadcast: "Create a broadcast channel to reach everyone at once.",
  people: "No people to show yet.",
};

type LiveOverlay = { unreadCount: number; preview?: string; time?: string };

const SECTION_META: Record<TabKey, SectionMeta> = {
  dms: {
    title: "Direct messages",
    action: Pencil,
    actionLabel: "Compose",
    searchPlaceholder: "Filter DMs",
  },
  groups: {
    title: "Groups",
    action: Plus,
    actionLabel: "New group",
    searchPlaceholder: "Filter groups",
  },
  broadcast: {
    title: "Broadcast channels",
    action: Plus,
    actionLabel: "New channel",
    searchPlaceholder: "Filter channels",
  },
  people: { title: "People", action: null, searchPlaceholder: "Search members" },
};

export function Sidebar({ activeTab, activeConvId, onSelect, onCompose }: SidebarProps) {
  const meta = SECTION_META[activeTab];
  const ActionIcon = meta.action;
  const { statusFor } = usePresence();
  const [live, setLive] = useState<Record<string, LiveOverlay>>({});

  // Live unread-count/preview overlay on top of the static sidebar data:
  // conversation:updated is per-member (see backend messages/service.ts),
  // so it only ever reflects the current viewer's own state.
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onConversationUpdated = (payload: {
      conversationId: string;
      unreadCount: number;
      lastMessage?: { text: string; createdAt: string };
    }) => {
      setLive((prev) => ({
        ...prev,
        [payload.conversationId]: {
          unreadCount: payload.unreadCount,
          preview: payload.lastMessage?.text,
          time: payload.lastMessage
            ? new Date(payload.lastMessage.createdAt).toLocaleTimeString([], {
                hour: "numeric",
                minute: "2-digit",
              })
            : undefined,
        },
      }));
    };
    socket.on("conversation:updated", onConversationUpdated);
    return () => {
      socket.off("conversation:updated", onConversationUpdated);
    };
  }, []);

  return (
    <>
      <div className="flex items-center justify-between px-3 h-11 border-b bg-card shrink-0">
        <span className="text-[13px] font-semibold truncate">{meta.title}</span>
        {ActionIcon && (
          <button
            onClick={activeTab === "dms" ? onCompose : undefined}
            title={meta.actionLabel}
            className="grid h-7 w-7 place-items-center rounded-md text-text-3 hover:bg-primary-soft hover:text-primary transition"
          >
            <ActionIcon className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="p-2 border-b bg-card">
        <div className="flex items-center gap-2 rounded-md bg-surface border px-2 py-1.5">
          <Search className="h-3.5 w-3.5 text-text-3" />
          <input
            placeholder={meta.searchPlaceholder}
            className="flex-1 bg-transparent text-[12px] outline-none placeholder:text-text-3 min-w-0"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {CONVERSATIONS[activeTab].every((section) => section.items.length === 0) && (
          <EmptyState
            icon={MessageSquareOff}
            title="Nothing here yet"
            description={EMPTY_COPY[activeTab]}
          />
        )}
        {CONVERSATIONS[activeTab].map((section) => (
          <div key={section.label} className="py-2">
            <div className="px-3 pb-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-text-3">
                {section.label}
              </span>
            </div>
            {section.items.map((c) => {
              const overlay = live[c.id];
              const unread = overlay ? overlay.unreadCount : c.unread;
              const preview = overlay?.preview ?? c.preview;
              const time = overlay?.time ?? c.time;
              const presence = statusFor(c.id) ?? c.presence;
              return (
                <button
                  key={c.id}
                  onClick={() => onSelect(c)}
                  className={`group w-full flex items-center gap-2 px-2 py-1.5 mx-1 rounded-md transition text-left ${
                    activeConvId === c.id ? "bg-primary-soft" : "hover:bg-border/60"
                  }`}
                >
                  <div className="relative shrink-0">
                    <div
                      className={`grid h-8 w-8 place-items-center text-white text-[11px] font-semibold ${
                        c.type === "person" || c.type === "external" ? "rounded-full" : "rounded-md"
                      }`}
                      style={{ backgroundColor: c.color }}
                    >
                      {c.type === "broadcast" ? <Megaphone className="h-4 w-4" /> : c.initials}
                    </div>
                    {presence && (
                      <PresenceDot
                        status={presence}
                        className="absolute -bottom-0.5 -right-0.5 ring-2 ring-surface"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[13px] font-medium text-text-1 truncate">{c.name}</span>
                      {c.defaultChannel === "sms" && (
                        <span className="rounded-pill bg-secondary-soft text-secondary text-[9px] font-semibold px-1.5 py-0.5">
                          SMS
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-text-3 truncate">{preview}</div>
                  </div>
                  <div className="flex flex-col items-end gap-0.5 shrink-0">
                    {time && <span className="text-[10px] text-text-3">{time}</span>}
                    {!!unread && (
                      <span className="grid place-items-center min-w-[16px] h-4 px-1 rounded-pill bg-primary text-white text-[10px] font-semibold">
                        {unread}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </>
  );
}
