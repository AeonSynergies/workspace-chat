import type { UIEvent } from "react";
import { Info } from "lucide-react";
import { ContextCard } from "@/components/chat/ContextCard";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import type { MessageThreadProps, DotProps, Msg } from "@/types";

const SCROLL_TOP_THRESHOLD_PX = 40;

export function MessageThread({
  isExternal,
  messages,
  loading,
  hasMore,
  onLoadOlder,
  typingCount,
  onRetry,
  onCallBack,
  onReact,
  onReply,
  onDelete,
}: MessageThreadProps) {
  const handleScroll = (e: UIEvent<HTMLDivElement>) => {
    if (!hasMore || loading) return;
    if (e.currentTarget.scrollTop <= SCROLL_TOP_THRESHOLD_PX) onLoadOlder();
  };

  // Mobile pull-to-load-older (task item 9) - reuses the exact same
  // onLoadOlder callback the scroll-triggered fetch above already calls
  // (from useMessages.loadOlderMessages), just adds a visible pull affordance
  // on top rather than a second copy of the fetch logic.
  const {
    pulling,
    refreshing,
    distance,
    handlers: pullHandlers,
  } = usePullToRefresh(() => {
    if (hasMore && !loading) onLoadOlder();
  });

  return (
    <div
      className="flex-1 overflow-y-auto bg-surface px-4 py-4 space-y-2"
      onScroll={handleScroll}
      {...pullHandlers}
    >
      {(pulling || refreshing) && (
        <div
          style={{ height: refreshing ? 28 : distance }}
          className="flex items-center justify-center text-[11px] text-text-3 overflow-hidden transition-[height] -mt-4 mb-2"
        >
          {refreshing ? "Loading older messages…" : "Release to load older messages"}
        </div>
      )}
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
        {loading && messages.length === 0 && (
          <div className="text-center text-[12px] text-text-3 py-4">Loading messages…</div>
        )}

        {messages.map((m: Msg, i: number) => {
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
          const prev = messages[i - 1];
          const showAuthor = m.from === "them" && (!prev || prev.from !== "them" || !!prev.divider);
          return (
            <MessageBubble
              key={m.id}
              msg={m}
              showAuthor={showAuthor}
              onRetry={onRetry}
              onCallBack={onCallBack}
              onReact={onReact}
              onReply={onReply}
              onDelete={onDelete}
            />
          );
        })}

        {typingCount > 0 && (
          <div className="flex items-center gap-2 pt-2 pl-2">
            <div className="flex items-center gap-1.5 rounded-pill bg-card border px-3 py-1.5">
              <Dot />
              <Dot delay={0.15} />
              <Dot delay={0.3} />
            </div>
            <span className="text-[11px] text-text-3">
              {typingCount === 1 ? "Someone is typing…" : `${typingCount} people are typing…`}
            </span>
          </div>
        )}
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
