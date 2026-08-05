import { Search, Megaphone, Pencil, Plus } from "lucide-react";
import { PresenceDot } from "@/components/ui/presence-dot";
import type { SidebarProps, SectionMeta, TabKey, ConversationsByTab } from "@/types";

export const CONVERSATIONS: ConversationsByTab = {
  dms: [
    {
      label: "Recent",
      items: [
        {
          id: "1",
          name: "Maya Chen",
          preview: "Sounds good — let's sync after standup",
          time: "9:42",
          unread: 2,
          presence: "online",
          defaultChannel: "inapp",
          type: "person",
          initials: "MC",
          color: "#1558D0",
          subtitle: "Online · Designer · Workspace",
        },
        {
          id: "2",
          name: "Jordan Pierce",
          preview: "Driver confirmed pickup at 2pm",
          time: "9:18",
          presence: "away",
          defaultChannel: "sms",
          type: "person",
          initials: "JP",
          color: "#0F8A78",
          subtitle: "Away · Dispatcher · Dispatch",
          external: false,
        },
        {
          id: "3",
          name: "Priya Raman",
          preview: "Just sent the contract over",
          time: "8:50",
          presence: "online",
          defaultChannel: "inapp",
          type: "person",
          initials: "PR",
          color: "#7C3AED",
          subtitle: "Online · AE · CRM",
        },
        {
          id: "4",
          name: "Leo Martins",
          preview: "Thanks! Will reply tonight.",
          time: "Yest",
          presence: "offline",
          defaultChannel: "sms",
          type: "external",
          initials: "LM",
          color: "#D97706",
          subtitle: "External · Candidate · ATS",
          external: true,
        },
      ],
    },
    {
      label: "External",
      items: [
        {
          id: "5",
          name: "Sara Whitman",
          preview: "Got it, talk soon",
          time: "Mon",
          presence: "offline",
          defaultChannel: "sms",
          type: "external",
          initials: "SW",
          color: "#DC2626",
          subtitle: "External · Candidate",
          external: true,
        },
      ],
    },
  ],
  groups: [
    {
      label: "Channels",
      items: [
        {
          id: "g1",
          name: "Design Crit",
          preview: "Maya: pushed v3 of the flow",
          time: "9:30",
          unread: 5,
          defaultChannel: "inapp",
          type: "group",
          initials: "DC",
          color: "#1558D0",
          subtitle: "12 members · Design",
        },
        {
          id: "g2",
          name: "Dispatch Ops",
          preview: "Jordan: ETA updated",
          time: "9:01",
          defaultChannel: "inapp",
          type: "group",
          initials: "DO",
          color: "#0F8A78",
          subtitle: "8 members · Operations",
        },
        {
          id: "g3",
          name: "Hiring — Eng",
          preview: "Priya: scheduling round 2",
          time: "Yest",
          defaultChannel: "inapp",
          type: "group",
          initials: "HE",
          color: "#7C3AED",
          subtitle: "6 members · ATS",
        },
      ],
    },
  ],
  broadcast: [
    {
      label: "Announcements",
      items: [
        {
          id: "b1",
          name: "All Hands",
          preview: "Admin: Q4 update posted",
          time: "Tue",
          defaultChannel: "inapp",
          type: "broadcast",
          initials: "AH",
          color: "#1558D0",
          subtitle: "Admin only · 142 members",
        },
        {
          id: "b2",
          name: "Driver Blast",
          preview: "Route changes for tomorrow",
          time: "Mon",
          defaultChannel: "sms",
          type: "broadcast",
          initials: "DB",
          color: "#0F8A78",
          subtitle: "SMS blast · 38 drivers",
        },
      ],
    },
  ],
  people: [
    {
      label: "Workspace members",
      items: [
        {
          id: "c1",
          name: "Maya Chen",
          preview: "maya@workspace.com",
          time: "",
          presence: "online",
          defaultChannel: "inapp",
          type: "person",
          initials: "MC",
          color: "#1558D0",
          subtitle: "Designer",
        },
        {
          id: "c3",
          name: "Priya Raman",
          preview: "priya@workspace.com",
          time: "",
          presence: "online",
          defaultChannel: "inapp",
          type: "person",
          initials: "PR",
          color: "#7C3AED",
          subtitle: "Account Executive",
        },
        {
          id: "c4",
          name: "Jordan Pierce",
          preview: "jordan@workspace.com",
          time: "",
          presence: "away",
          defaultChannel: "inapp",
          type: "person",
          initials: "JP",
          color: "#0F8A78",
          subtitle: "Dispatcher",
        },
      ],
    },
  ],
};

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
        {CONVERSATIONS[activeTab].map((section) => (
          <div key={section.label} className="py-2">
            <div className="px-3 pb-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-text-3">
                {section.label}
              </span>
            </div>
            {section.items.map((c) => (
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
                  {c.presence && (
                    <PresenceDot
                      status={c.presence}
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
                  <div className="text-[11px] text-text-3 truncate">{c.preview}</div>
                </div>
                <div className="flex flex-col items-end gap-0.5 shrink-0">
                  {c.time && <span className="text-[10px] text-text-3">{c.time}</span>}
                  {c.unread && (
                    <span className="grid place-items-center min-w-[16px] h-4 px-1 rounded-pill bg-primary text-white text-[10px] font-semibold">
                      {c.unread}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
