import { Check, CheckCheck, Hash, X, Smartphone, Phone, PhoneMissed } from "lucide-react";
import type { MessageBubbleProps } from "@/types";

function formatCallDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs} sec${secs === 1 ? "" : "s"}`;
  return `${mins} min${mins === 1 ? "" : "s"} ${secs} sec${secs === 1 ? "" : "s"}`;
}

function CallRecordCard({ msg, onCallBack }: MessageBubbleProps) {
  const isMissed = msg.callStatus === "MISSED";
  const isPhone = msg.callKind === "PHONE";
  const accent = isMissed ? "error" : isPhone ? "secondary" : "primary";
  const Icon = isPhone || isMissed ? Phone : Smartphone;
  const label = isMissed
    ? `Missed ${isPhone ? "phone" : "in-app"} call`
    : `${isPhone ? "Phone" : "In-App"} call${msg.callDuration ? ` · ${formatCallDuration(msg.callDuration)}` : ""}`;
  const statusLine = isMissed ? msg.time : `Ended · ${msg.time}`;

  return (
    <div className="flex justify-center py-1">
      <div
        className={`w-full max-w-xs rounded-lg border-2 bg-card px-3.5 py-2.5 ${
          accent === "error"
            ? "border-error"
            : accent === "secondary"
              ? "border-secondary"
              : "border-primary"
        }`}
      >
        <div className="flex items-center gap-2">
          <div
            className={`grid h-7 w-7 place-items-center rounded-full shrink-0 ${
              accent === "error"
                ? "bg-error/10 text-error"
                : accent === "secondary"
                  ? "bg-secondary-soft text-secondary"
                  : "bg-primary-soft text-primary"
            }`}
          >
            {isMissed ? <PhoneMissed className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
          </div>
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-text-1">{label}</div>
            <div className="text-[11px] text-text-3">{statusLine}</div>
          </div>
        </div>
        {(onCallBack || isMissed) && msg.callKind && (
          <div className="mt-2 flex gap-2">
            {onCallBack && (
              <button
                onClick={() => onCallBack(msg.callKind!)}
                className="rounded-md bg-primary text-white text-[11px] font-medium px-2.5 py-1 hover:bg-primary/90"
              >
                Call back
              </button>
            )}
            {isMissed && (
              <button className="rounded-md border text-[11px] font-medium px-2.5 py-1 text-text-2 hover:bg-surface">
                Send message
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function MessageBubble({ msg, showAuthor, onRetry, onCallBack }: MessageBubbleProps) {
  if (msg.type === "call_record") {
    return <CallRecordCard msg={msg} showAuthor={showAuthor} onCallBack={onCallBack} />;
  }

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
          {isMe && msg.status && msg.status !== "failed" && (
            <span
              className={`flex items-center gap-0.5 text-[10px] ${msg.status === "read" ? "text-secondary" : "text-text-3"}`}
            >
              {msg.status === "sent" ? (
                <Check className="h-3 w-3" />
              ) : (
                <CheckCheck className="h-3 w-3" />
              )}
              {msg.status[0].toUpperCase() + msg.status.slice(1)}
            </span>
          )}
          {isMe && msg.status === "failed" && (
            <span className="flex items-center gap-1 text-[10px] text-error">
              <X className="h-3 w-3" />
              Failed
              {onRetry && (
                <button
                  onClick={() => onRetry(msg.id)}
                  className="font-medium underline hover:no-underline"
                >
                  Retry
                </button>
              )}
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
