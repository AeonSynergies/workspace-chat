import { Search, Megaphone, Pencil, Plus } from "lucide-react";
import { PresenceDot } from "@/components/ui/presence-dot";
import { CONVERSATIONS } from "@/components/layout/Sidebar.constants";
import type { SidebarProps, SectionMeta, TabKey } from "@/types";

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
