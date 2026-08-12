import { MessageCircle, Users, Files as FilesIcon, ArrowLeftRight } from "lucide-react";
import type { ComponentType } from "react";
import type { BottomNavProps, BottomNavTab } from "@/types";

// The spec's ti-message-circle/ti-users/ti-files/ti-arrows-exchange (Tabler
// Icons CSS classes) aren't part of this app's icon set (lucide-react) -
// mapped to the same lucide equivalents Rail.tsx already uses for these
// same four concepts.
const TABS: { key: BottomNavTab; label: string; icon: ComponentType<{ className?: string }> }[] = [
  { key: "chat", label: "Chat", icon: MessageCircle },
  { key: "people", label: "People", icon: Users },
  { key: "files", label: "Files", icon: FilesIcon },
  { key: "account", label: "Account", icon: ArrowLeftRight },
];

// Mobile-only (task item 2) replacement for the left Rail, which hides
// itself below md via its own `hidden md:flex`. "Account" opens the My
// Profile overlay (WorkspaceApp's existing profileScreen state) rather than
// Rail's small workspace-account-switcher popover - that popover is
// absolutely positioned relative to Rail itself, which doesn't exist on
// mobile, and "view my account" is the more useful mobile-nav destination
// of the two anyway.
export function BottomNav({ active, unreadCount, onSelect }: BottomNavProps) {
  return (
    <nav
      className="md:hidden fixed inset-x-0 bottom-0 z-40 h-14 bg-navy text-navy-foreground flex items-stretch"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {TABS.map((t) => {
        const isActive = active === t.key;
        const Icon = t.icon;
        return (
          <button
            key={t.key}
            onClick={() => onSelect(t.key)}
            className="flex-1 flex flex-col items-center justify-center gap-0.5"
            aria-label={t.label}
          >
            <span
              className={`relative grid h-8 w-8 place-items-center rounded-full transition ${
                isActive ? "bg-primary text-white" : "text-white/55"
              }`}
            >
              <Icon className="h-5 w-5" />
              {t.key === "chat" && unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 grid min-w-[16px] h-4 place-items-center rounded-pill bg-error px-1 text-[9px] font-semibold text-white ring-2 ring-navy">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </span>
            <span
              className={`text-[10px] font-medium ${isActive ? "text-white" : "text-white/55"}`}
            >
              {t.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
