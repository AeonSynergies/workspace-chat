import { Info } from "lucide-react";
import { ContextCard } from "@/components/chat/ContextCard";
import { MessageBubble } from "@/components/chat/MessageBubble";
import type { MessageThreadProps, DotProps, Msg } from "@/types";

const THREAD: Msg[] = [
  {
    id: "m1",
    from: "them",
    author: "Maya Chen",
    text: "Hey! Did you get a chance to look at the new onboarding flow?",
    time: "9:12 AM",
    channel: "inapp",
  },
  {
    id: "m2",
    from: "them",
    text: "I left a few comments in Figma but happy to walk through it live.",
    time: "9:12 AM",
    channel: "inapp",
  },
  {
    id: "m3",
    from: "me",
    text: "Yes — looks great overall. The empty state is so much cleaner now.",
    time: "9:14 AM",
    channel: "inapp",
    status: "read",
    reactions: [
      { emoji: "🔥", count: 2 },
      { emoji: "👏", count: 1 },
    ],
  },
  {
    id: "m4",
    from: "me",
    text: "One nit: the channel toggle could use a tooltip explaining the SMS option.",
    time: "9:14 AM",
    channel: "inapp",
    status: "read",
    replies: { count: 3, names: "Priya, Jordan +1" },
  },
  {
    id: "div1",
    from: "them",
    text: "",
    time: "",
    channel: "sms",
    divider: { channel: "sms", time: "10:15 AM" },
  },
  {
    id: "m5",
    from: "them",
    author: "Maya Chen",
    text: "Stepping out — texting from my phone. Did the driver confirm pickup?",
    time: "10:15 AM",
    channel: "sms",
  },
  {
    id: "m6",
    from: "me",
    text: "Yep, confirmed for 2pm. I'll loop Jordan in.",
    time: "10:17 AM",
    channel: "sms",
    status: "delivered",
  },
];

export function MessageThread({ isExternal }: MessageThreadProps) {
  return (
    <div className="flex-1 overflow-y-auto bg-surface px-4 py-4 space-y-2">
      <ContextCard />

      {isExternal && (
        <div className="rounded-md border bg-[#FFF8E6] border-[#F3D996] px-3 py-2 flex items-start gap-2 max-w-2xl mx-auto">
          <Info className="h-4 w-4 text-warning shrink-0 mt-0.5" />
          <div className="flex-1 text-[12px] text-text-2">
            External contact — SMS only.{" "}
            <button className="font-medium text-primary hover:underline">
              Send workspace invite
            </button>
          </div>
        </div>
      )}

      <div className="max-w-2xl mx-auto space-y-1">
        {THREAD.map((m, i) => {
          if (m.divider) {
            const teal = m.divider.channel === "sms";
            return (
              <div key={m.id} className="flex items-center justify-center py-3">
                <div
                  className={`rounded-pill px-3 py-1 text-[11px] font-medium ${teal ? "bg-secondary-soft text-secondary" : "bg-primary-soft text-primary"}`}
                >
                  — Switched to {teal ? "SMS" : "In-App"} · {m.divider.time} —
                </div>
              </div>
            );
          }
          const prev = THREAD[i - 1];
          const showAuthor = m.from === "them" && (!prev || prev.from !== "them" || !!prev.divider);
          return <MessageBubble key={m.id} msg={m} showAuthor={showAuthor} />;
        })}

        <div className="flex items-center gap-2 pt-2 pl-2">
          <div className="grid h-6 w-6 place-items-center rounded-full bg-[#1558D0] text-white text-[10px] font-semibold">
            MC
          </div>
          <div className="flex items-center gap-1.5 rounded-pill bg-card border px-3 py-1.5">
            <Dot />
            <Dot delay={0.15} />
            <Dot delay={0.3} />
          </div>
          <span className="text-[11px] text-text-3">Maya is typing…</span>
        </div>
      </div>
    </div>
  );
}

function Dot({ delay = 0 }: DotProps) {
  return (
    <span
      className="h-1.5 w-1.5 rounded-full bg-text-3 animate-bounce"
      style={{ animationDelay: `${delay}s`, animationDuration: "0.9s" }}
    />
  );
}
