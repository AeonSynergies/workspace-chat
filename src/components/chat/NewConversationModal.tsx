import { useState } from "react";
import { X, Smartphone, MessageSquare, AtSign as AtIcon } from "lucide-react";
import { PresenceDot } from "@/components/ui/presence-dot";
import { MEMBERS, CONTACTS } from "@/components/people/PeopleList.constants";
import type { NewConversationModalProps, Channel } from "@/types";

export function NewConversationModal({ onClose }: NewConversationModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [channel, setChannel] = useState<Channel | "ask">("inapp");
  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-stretch justify-stretch p-0 md:items-center md:justify-center"
      onClick={onClose}
    >
      <div
        className="w-full h-full md:h-auto md:w-[480px] md:max-w-[92vw] rounded-none md:rounded-xl bg-card shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 h-12 border-b shrink-0">
          <span className="text-[14px] font-semibold">New message</span>
          <button
            onClick={onClose}
            className="grid h-7 w-7 place-items-center rounded-md text-text-3 hover:bg-surface"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        {step === 1 && (
          <div className="p-4 flex-1 overflow-y-auto">
            <div className="flex items-center gap-2 rounded-md border px-3 py-2 mb-3">
              <span className="text-[12px] text-text-3 shrink-0">To:</span>
              <input
                autoFocus
                placeholder="Search people or contacts…"
                className="flex-1 bg-transparent outline-none text-[13px] placeholder:text-text-3 min-w-0"
              />
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-text-3 px-1 mb-1">
              Suggestions
            </div>
            {MEMBERS.slice(0, 3).map((m) => (
              <button
                key={m.name}
                className="w-full flex items-center gap-2.5 px-2 py-2 rounded-md hover:bg-surface text-left"
              >
                <div className="relative">
                  <div
                    className="grid h-8 w-8 place-items-center rounded-full text-white text-[11px] font-semibold"
                    style={{ backgroundColor: m.color }}
                  >
                    {m.initials}
                  </div>
                  <PresenceDot
                    status={m.status}
                    className="absolute -bottom-0.5 -right-0.5 ring-2 ring-card"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-medium truncate">{m.name}</div>
                  <div className="text-[11px] text-text-3 truncate">{m.role}</div>
                </div>
              </button>
            ))}
            <div className="border-t my-2" />
            <div className="text-[10px] font-semibold uppercase tracking-wider text-text-3 px-1 mb-1">
              Contacts (SMS only)
            </div>
            {CONTACTS.slice(0, 2).map((c) => (
              <button
                key={c.name}
                className="w-full flex items-center gap-2.5 px-2 py-2 rounded-md hover:bg-surface text-left"
              >
                <div
                  className="grid h-8 w-8 place-items-center rounded-full text-white text-[11px] font-semibold shrink-0"
                  style={{ backgroundColor: c.color }}
                >
                  {c.initials}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-medium truncate">{c.name}</div>
                  <div className="text-[11px] text-text-3 truncate font-mono">{c.phone}</div>
                </div>
              </button>
            ))}
            <div className="flex justify-end pt-3 mt-2 border-t">
              <button
                onClick={() => setStep(2)}
                className="rounded-md bg-primary text-white text-[12px] font-medium px-3 py-1.5 hover:bg-primary/90"
              >
                Next →
              </button>
            </div>
          </div>
        )}
        {step === 2 && (
          <div className="p-4 flex-1 overflow-y-auto">
            <div className="text-[13px] font-medium mb-3">
              Default channel for this conversation
            </div>
            {[
              { id: "inapp", icon: Smartphone, label: "In-App messaging" },
              { id: "sms", icon: MessageSquare, label: "SMS" },
              { id: "ask", icon: AtIcon, label: "Ask each time" },
            ].map((o) => (
              <button
                key={o.id}
                onClick={() => setChannel(o.id as typeof channel)}
                className={`w-full flex items-center gap-3 rounded-md border px-3 py-2.5 mb-2 text-left transition ${channel === o.id ? "border-primary bg-primary-soft" : "hover:bg-surface"}`}
              >
                <span
                  className={`h-4 w-4 rounded-full border-2 ${channel === o.id ? "border-primary" : "border-text-3"} grid place-items-center`}
                >
                  {channel === o.id && <span className="h-2 w-2 rounded-full bg-primary" />}
                </span>
                <o.icon className="h-4 w-4 text-text-2" />
                <span className="text-[13px] font-medium">{o.label}</span>
              </button>
            ))}
            <p className="text-[11px] text-text-3 mt-2">
              Defaults to In-App. You'll see a reminder to choose before each message.
            </p>
            <div className="flex justify-between pt-3 mt-3 border-t">
              <button
                onClick={() => setStep(1)}
                className="text-[12px] text-text-2 hover:text-text-1"
              >
                ← Back
              </button>
              <button
                onClick={onClose}
                className="rounded-md bg-primary text-white text-[12px] font-medium px-3 py-1.5 hover:bg-primary/90"
              >
                Start chat →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
