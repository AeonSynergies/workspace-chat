import { useState } from "react";
import { X, FileText, ArrowLeft } from "lucide-react";
import { ToggleRow } from "@/components/ui/toggle-row";
import type { DetailPanelProps } from "@/types";

export function DetailPanel({ onClose, conv, channel, onBack }: DetailPanelProps) {
  const [tab, setTab] = useState<"members" | "files" | "settings">("members");
  // Rendered as mobile Screen 3 (task item 3) when onBack is passed - full
  // width, back arrow instead of a close X - otherwise the unchanged
  // desktop side aside.
  const mobileScreen = !!onBack;
  return (
    <aside
      className={
        mobileScreen
          ? "flex-1 flex flex-col min-h-0 bg-card"
          : "w-[224px] shrink-0 bg-card border-l flex flex-col min-h-0"
      }
    >
      <div className="flex items-center gap-2 border-b px-3 h-[50px]">
        {mobileScreen && (
          <button
            onClick={onBack}
            aria-label="Back"
            className="grid h-8 w-8 place-items-center rounded-md text-text-3 hover:bg-surface hover:text-text-1 -ml-1"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
        )}
        <span className="text-[13px] font-semibold flex-1">Details</span>
        {!mobileScreen && (
          <button
            onClick={onClose}
            className="grid h-7 w-7 place-items-center rounded-md text-text-3 hover:bg-surface hover:text-text-1"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <div className="grid grid-cols-3 border-b text-[11px] font-medium">
        {(["members", "files", "settings"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`relative py-2 capitalize transition ${tab === t ? "text-primary" : "text-text-3 hover:text-text-2"}`}
          >
            {t}
            {tab === t && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-pill bg-primary" />
            )}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {tab === "members" && (
          <>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-text-3 mb-1.5">
                In this conversation
              </div>
              {[
                { name: "Alex Kim", role: "Admin", color: "#1558D0", initials: "AK" },
                {
                  name: conv.name,
                  role: conv.external ? "External" : "Member",
                  color: conv.color,
                  initials: conv.initials,
                },
              ].map((m) => (
                <div key={m.name} className="flex items-center gap-2 py-1.5">
                  <div
                    className="grid h-7 w-7 place-items-center rounded-full text-white text-[10px] font-semibold shrink-0"
                    style={{ backgroundColor: m.color }}
                  >
                    {m.initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[12px] font-medium truncate">{m.name}</div>
                  </div>
                  {m.role === "Admin" && (
                    <span className="rounded-pill bg-primary-soft text-primary text-[9px] font-semibold px-1.5 py-0.5">
                      Admin
                    </span>
                  )}
                  {m.role === "External" && (
                    <span className="rounded-pill bg-[#FFF3E0] text-[#E65100] text-[9px] font-semibold px-1.5 py-0.5">
                      External
                    </span>
                  )}
                </div>
              ))}
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-text-3 mb-1.5">
                Channel
              </div>
              <div className="rounded-md border p-2.5 text-[11px] space-y-1">
                <div className="flex justify-between">
                  <span className="text-text-3">Default</span>
                  <span
                    className={`font-medium ${channel === "sms" ? "text-secondary" : "text-primary"}`}
                  >
                    {channel === "sms" ? "SMS" : "In-App"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-3">Per-msg override</span>
                  <span className="text-text-1 font-medium">Allowed</span>
                </div>
              </div>
            </div>
            {(channel === "sms" || conv.external) && (
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-text-3 mb-1.5">
                  SMS
                </div>
                <div className="rounded-md border border-secondary/30 bg-secondary-soft p-2.5 text-[11px] space-y-1">
                  <div className="flex justify-between">
                    <span className="text-text-2">Number</span>
                    <span className="font-medium text-text-1">+1 415 555 0188</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-2">Receipts</span>
                    <span className="font-medium text-secondary">On</span>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
        {tab === "files" && (
          <div className="space-y-1">
            {[
              { name: "onboarding-v3.fig", size: "2.4 MB", date: "Today" },
              { name: "contract-acme.pdf", size: "812 KB", date: "Yest" },
              { name: "route-map.png", size: "1.1 MB", date: "Mon" },
            ].map((f) => (
              <button
                key={f.name}
                className="w-full flex items-center gap-2 rounded-md border p-2 hover:border-primary transition text-left"
              >
                <div className="grid h-8 w-8 place-items-center rounded-md bg-primary-soft text-primary shrink-0">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[12px] font-medium truncate">{f.name}</div>
                  <div className="text-[10px] text-text-3">
                    {f.size} · {f.date}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
        {tab === "settings" && (
          <div className="space-y-2">
            <ToggleRow label="Mute conversation" />
            <ToggleRow label="SMS nudge" defaultOn />
            <div className="pt-2 border-t space-y-2">
              <button className="text-[12px] text-primary font-medium hover:underline">
                Send workspace invite
              </button>
              <button className="block text-[12px] text-error font-medium hover:underline">
                Delete conversation
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
