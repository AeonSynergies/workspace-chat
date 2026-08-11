import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import {
  Check,
  CheckCheck,
  Hash,
  X,
  Smartphone,
  Phone,
  PhoneMissed,
  Reply,
  Copy,
  Trash2,
} from "lucide-react";
import type { MessageBubbleProps, MessageActionsMenuProps } from "@/types";

const LONG_PRESS_MS = 500;
const SWIPE_REPLY_THRESHOLD_PX = 64;
const SWIPE_REPLY_MAX_PX = 90;
const QUICK_REACTIONS = ["👍", "❤️", "😂", "🎉", "👏"];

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

export function MessageBubble({
  msg,
  showAuthor,
  onRetry,
  onCallBack,
  onReact,
  onReply,
  onDelete,
}: MessageBubbleProps) {
  // Touch interactions (task item 9), plain pointer events only. Both
  // gestures below check pointerType === "touch", so mouse users on
  // desktop never trigger either one regardless of viewport width - no
  // reaction picker/message-actions menu existed on desktop before this
  // (no hover-triggered equivalent to adapt), so this stays a mobile-only
  // addition rather than also wiring a new desktop hover interaction.
  const [actionsOpen, setActionsOpen] = useState(false);
  const [dragX, setDragX] = useState(0);
  const gesture = useRef<{
    startX: number;
    startY: number;
    longPressTimer: ReturnType<typeof setTimeout> | null;
    swiping: boolean;
  }>({ startX: 0, startY: 0, longPressTimer: null, swiping: false });

  const clearLongPress = () => {
    if (gesture.current.longPressTimer) {
      clearTimeout(gesture.current.longPressTimer);
      gesture.current.longPressTimer = null;
    }
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "touch") return;
    gesture.current.startX = e.clientX;
    gesture.current.startY = e.clientY;
    gesture.current.swiping = false;
    gesture.current.longPressTimer = setTimeout(() => {
      setActionsOpen(true);
      gesture.current.longPressTimer = null;
    }, LONG_PRESS_MS);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "touch") return;
    const dx = e.clientX - gesture.current.startX;
    const dy = e.clientY - gesture.current.startY;
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) clearLongPress();
    if (Math.abs(dx) > Math.abs(dy) && dx > 0) {
      gesture.current.swiping = true;
      setDragX(Math.min(dx, SWIPE_REPLY_MAX_PX));
    }
  };

  const onPointerEnd = () => {
    clearLongPress();
    if (gesture.current.swiping && dragX >= SWIPE_REPLY_THRESHOLD_PX) onReply?.(msg);
    gesture.current.swiping = false;
    setDragX(0);
  };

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
    <div
      className={`relative flex gap-2 ${isMe ? "flex-row-reverse" : ""}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      style={
        dragX
          ? { transform: `translateX(${dragX}px)` }
          : { transform: "translateX(0)", transition: "transform 150ms ease" }
      }
    >
      {dragX > 8 && (
        <Reply
          className={`absolute top-1/2 -translate-y-1/2 h-4 w-4 text-primary transition-opacity ${dragX >= SWIPE_REPLY_THRESHOLD_PX ? "opacity-100" : "opacity-40"}`}
          style={{ left: -24 }}
        />
      )}
      <div className="w-[26px] shrink-0">
        {showAuthor ? (
          <div className="grid h-[26px] w-[26px] place-items-center rounded-full bg-[#1558D0] text-white text-[10px] font-semibold">
            MC
          </div>
        ) : null}
      </div>
      <div
        className={`flex flex-col gap-0.5 max-w-[85%] md:max-w-[62%] ${isMe ? "items-end" : "items-start"}`}
      >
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
      {actionsOpen && (
        <MessageActionsMenu
          msg={msg}
          onClose={() => setActionsOpen(false)}
          onReact={onReact}
          onReply={onReply}
          onDelete={onDelete}
        />
      )}
    </div>
  );
}

// Long-press action sheet (task item 9) - quick reactions plus reply/copy/
// delete. No hover-triggered equivalent exists on desktop to adapt, so this
// is a mobile-only addition (see MessageBubble's onPointerDown above).
function MessageActionsMenu({ msg, onClose, onReact, onReply, onDelete }: MessageActionsMenuProps) {
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest("[data-msg-actions]")) onClose();
    };
    setTimeout(() => window.addEventListener("click", h), 0);
    return () => window.removeEventListener("click", h);
  }, [onClose]);

  return (
    <div
      data-msg-actions
      className="fixed inset-0 z-50 bg-black/30 flex items-end justify-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-t-xl bg-card p-3 space-y-1"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 12px)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-center gap-1 pb-2 mb-1 border-b">
          {QUICK_REACTIONS.map((emoji) => (
            <button
              key={emoji}
              onClick={() => {
                onReact?.(msg.id, emoji);
                onClose();
              }}
              className="grid h-11 w-11 place-items-center rounded-full text-xl hover:bg-surface"
            >
              {emoji}
            </button>
          ))}
        </div>
        <button
          onClick={() => {
            onReply?.(msg);
            onClose();
          }}
          className="w-full flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] hover:bg-surface"
        >
          <Reply className="h-4 w-4 text-text-3" /> Reply
        </button>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(msg.text);
            onClose();
          }}
          className="w-full flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] hover:bg-surface"
        >
          <Copy className="h-4 w-4 text-text-3" /> Copy
        </button>
        {onDelete && (
          <button
            onClick={() => {
              onDelete(msg.id);
              onClose();
            }}
            className="w-full flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] text-error hover:bg-error/10"
          >
            <Trash2 className="h-4 w-4" /> Delete
          </button>
        )}
      </div>
    </div>
  );
}
