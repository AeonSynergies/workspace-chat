import type { MobileTabBarProps } from "@/types";

// Generic horizontally-scrollable tab bar (task items 3 & 7) for whichever
// TabMeta<T> list a mobile full-screen list uses at its top - built for
// chat's CHAT_SUB_TABS (which otherwise only exists as Rail's vertical
// icon list, hidden on mobile). PeopleScreen/FilesScreen already have their
// own inline tab rows for their sub-tabs; those just gained overflow-x-auto
// rather than being swapped for this component, to keep their diff small.
export function MobileTabBar<T extends string>({ tabs, active, onChange }: MobileTabBarProps<T>) {
  return (
    <div className="flex items-center gap-1 overflow-x-auto border-b bg-card px-2 py-1.5 shrink-0">
      {tabs.map((t) => {
        const isActive = active === t.key;
        const Icon = t.icon;
        return (
          <button
            key={t.key}
            onClick={() => onChange(t.key)}
            className={`shrink-0 flex items-center gap-1.5 whitespace-nowrap rounded-pill px-3 py-1.5 text-[12px] font-medium transition ${
              isActive ? "bg-primary text-white" : "text-text-2 hover:bg-surface"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {t.label}
            {!!t.badge && (
              <span
                className={`grid h-4 min-w-[16px] place-items-center rounded-pill px-1 text-[9px] font-semibold ${
                  isActive ? "bg-white/25 text-white" : "bg-primary text-white"
                }`}
              >
                {t.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
