import { useRef, useState, useEffect } from "react";
import { Check, UserCog, BellRing, Sliders, ShieldCheck, LogOut } from "lucide-react";
import type { ProfileMenuProps, ProfileMenuItemProps } from "@/types";

export function ProfileMenu({ open, onOpenChange, onOpenScreen }: ProfileMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [presence, setPresence] = useState<"online" | "away" | "dnd" | "offline">("online");

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onOpenChange(false);
    };
    window.addEventListener("mousedown", handler);
    return () => window.removeEventListener("mousedown", handler);
  }, [open, onOpenChange]);

  const presenceMeta = {
    online: { color: "bg-success", label: "Online" },
    away: { color: "bg-warning", label: "Away" },
    dnd: { color: "bg-error", label: "Do Not Disturb" },
    offline: { color: "bg-text-3", label: "Appear offline" },
  } as const;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => onOpenChange(!open)}
        className="relative ml-1 grid h-7 w-7 place-items-center rounded-full bg-secondary text-white text-xs font-semibold ring-2 ring-white/20 hover:ring-white/40 transition"
      >
        AK
        <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-success ring-2 ring-navy" />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-72 rounded-lg bg-card text-text-1 shadow-xl border z-50 overflow-hidden">
          <div className="p-3 flex items-start gap-3 border-b">
            <div className="grid h-11 w-11 place-items-center rounded-full bg-secondary text-white text-sm font-semibold shrink-0">
              AK
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[15px] font-semibold truncate">Alex Kim</span>
                <span className="rounded-pill bg-primary-soft text-primary text-[9px] font-semibold px-1.5 py-0.5">
                  Admin
                </span>
              </div>
              <div className="text-[12px] text-text-3 truncate">Acme HQ</div>
              <div className="text-[11px] text-text-3">Member ID: WS-00421</div>
            </div>
          </div>

          <div className="px-3 py-2 border-b">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-text-3 mb-1.5">
              Presence
            </div>
            <div className="space-y-0.5">
              {(Object.keys(presenceMeta) as Array<keyof typeof presenceMeta>).map((p) => (
                <button
                  key={p}
                  onClick={() => setPresence(p)}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-[12px] transition ${
                    presence === p ? "bg-primary-soft text-primary font-medium" : "hover:bg-surface"
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${presenceMeta[p].color}`} />
                  {presenceMeta[p].label}
                  {presence === p && <Check className="h-3.5 w-3.5 ml-auto" />}
                </button>
              ))}
            </div>
          </div>

          <div className="py-1 border-b">
            <ProfileMenuItem
              icon={UserCog}
              label="My Profile"
              onClick={() => {
                onOpenChange(false);
                onOpenScreen("profile");
              }}
            />
            <ProfileMenuItem
              icon={BellRing}
              label="Notification preferences"
              onClick={() => {
                onOpenChange(false);
                onOpenScreen("notifications");
              }}
            />
            <ProfileMenuItem
              icon={Sliders}
              label="Personal settings"
              onClick={() => {
                onOpenChange(false);
                onOpenScreen("personal");
              }}
            />
            <ProfileMenuItem
              icon={ShieldCheck}
              label="Security & privacy"
              onClick={() => {
                onOpenChange(false);
                onOpenScreen("security");
              }}
            />
          </div>

          <button className="w-full flex items-center gap-2 px-3 py-2.5 text-[13px] text-error font-medium hover:bg-surface">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

function ProfileMenuItem({ icon: Icon, label, onClick }: ProfileMenuItemProps) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-text-1 hover:bg-surface"
    >
      <Icon className="h-4 w-4 text-text-3" />
      {label}
    </button>
  );
}
