import { CheckCheck, Hash } from "lucide-react";
import type { MessageBubbleProps } from "@/types";

export function MessageBubble({ msg, showAuthor }: MessageBubbleProps) {
  const isMe = msg.from === "me";
  const isSms = msg.channel === "sms";
  const bubbleClass = isMe
    ? isSms
      ? "bg-secondary text-white rounded-br-[4px]"
      : "bg-primary text-white rounded-br-[4px]"
    : isSms
      ? "bg-card border border-secondary/30 rounded-bl-[4px]"
      : "bg-card border rounded-bl-[4px]";

  return (
    <div className={`flex gap-2 ${isMe ? "flex-row-reverse" : ""}`}>
      <div className="w-[26px] shrink-0">
        {showAuthor ? (
          <div className="grid h-[26px] w-[26px] place-items-center rounded-full bg-[#1558D0] text-white text-[10px] font-semibold">
            MC
          </div>
        ) : null}
      </div>
      <div className={`flex flex-col gap-0.5 max-w-[75%] ${isMe ? "items-end" : "items-start"}`}>
        {showAuthor && msg.author && (
          <div className="text-[10px] text-text-3 px-1">{msg.author}</div>
        )}
        <div className={`rounded-xl px-3.5 py-2 text-[13px] leading-snug ${bubbleClass}`}>
          {msg.text}
        </div>
        <div className={`flex items-center gap-1.5 px-1 ${isMe ? "flex-row-reverse" : ""}`}>
          <span className="text-[10px] text-text-3">{msg.time}</span>
          <span
            className={`rounded-pill text-[9px] font-medium px-1.5 py-0.5 ${isSms ? "bg-secondary-soft text-secondary" : "bg-primary-soft text-primary"}`}
          >
            {isSms ? "SMS" : "In-App"}
          </span>
          {isMe && msg.status && (
            <span
              className={`flex items-center gap-0.5 text-[10px] ${msg.status === "read" ? "text-secondary" : "text-text-3"}`}
            >
              <CheckCheck className="h-3 w-3" />
              {msg.status[0].toUpperCase() + msg.status.slice(1)}
            </span>
          )}
        </div>
        {msg.reactions && (
          <div className="flex gap-1 px-1 pt-0.5">
            {msg.reactions.map((r, i) => (
              <span
                key={i}
                className="rounded-pill bg-card border text-[11px] px-1.5 py-0.5 flex items-center gap-1"
              >
                {r.emoji} <span className="text-text-2 font-medium">{r.count}</span>
              </span>
            ))}
          </div>
        )}
        {msg.replies && (
          <button className="mt-1 rounded-md bg-card border px-2.5 py-1 text-[11px] text-text-2 hover:border-primary hover:text-primary transition flex items-center gap-1.5">
            <Hash className="h-3 w-3" />
            <span className="font-medium">{msg.replies.count} replies</span>
            <span className="text-text-3">· {msg.replies.names}</span>
          </button>
        )}
      </div>
    </div>
  );
}
