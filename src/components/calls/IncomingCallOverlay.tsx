import { useEffect } from "react";
import { PhoneIncoming, PhoneOff, PhoneCall, MessageCircle } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import type { IncomingCallOverlayProps } from "@/types";

const AUTO_DECLINE_MS = 30_000;

export function IncomingCallOverlay({
  call,
  onAccept,
  onDecline,
  onQuickReply,
}: IncomingCallOverlayProps) {
  const teal = call.kind === "phone";
  const isMobile = useIsMobile();

  useEffect(() => {
    const timer = setTimeout(onDecline, AUTO_DECLINE_MS);
    return () => clearTimeout(timer);
    // Only re-arm if this becomes a genuinely different call; onDecline is
    // stable enough in practice (see useCall.declineCall's empty dep array).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [call.callId]);

  // Mobile (task item 8): full-screen overlay with large, thumb-friendly
  // accept/decline buttons instead of the desktop's small corner card.
  if (isMobile) {
    return (
      <div
        className="fixed inset-0 z-50 flex flex-col items-center justify-between p-8 text-white"
        style={{ backgroundColor: teal ? "#0F8A78" : "#1558D0" }}
      >
        <div className="pt-10 flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-wide opacity-80">
          <PhoneIncoming className="h-4 w-4" />
          Incoming {teal ? "Phone" : "In-App"} call
        </div>
        <div className="flex flex-col items-center gap-3">
          <div className="grid h-24 w-24 place-items-center rounded-full bg-white/15 text-3xl font-semibold">
            {call.initials}
          </div>
          <div className="text-[20px] font-semibold">{call.name}</div>
          <div className="text-[13px] text-white/80">{call.subtitle}</div>
        </div>
        <div className="w-full flex flex-col items-center gap-5 pb-6">
          <button
            onClick={onQuickReply}
            className="flex items-center gap-1.5 text-[13px] text-white/80 hover:text-white"
          >
            <MessageCircle className="h-4 w-4" /> Quick reply instead
          </button>
          <div className="flex items-center justify-center gap-10">
            <button
              onClick={onDecline}
              aria-label="Decline"
              className="grid h-16 w-16 place-items-center rounded-full bg-error text-white shadow-lg hover:bg-error/90"
            >
              <PhoneOff className="h-6 w-6" />
            </button>
            <button
              onClick={onAccept}
              aria-label="Accept"
              className="grid h-16 w-16 place-items-center rounded-full bg-success text-white shadow-lg hover:bg-success/90"
            >
              <PhoneCall className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed top-16 right-4 z-50 w-72 rounded-xl bg-card shadow-xl border-2 overflow-hidden animate-in slide-in-from-top-2"
      style={{ borderColor: teal ? "#0F8A78" : "#1558D0" }}
    >
      <div
        className="px-3 py-1.5 text-[11px] font-semibold text-white flex items-center gap-1.5"
        style={{ backgroundColor: teal ? "#0F8A78" : "#1558D0" }}
      >
        <PhoneIncoming className="h-3.5 w-3.5" />
        Incoming {teal ? "Phone" : "In-App"} call
      </div>
      <div className="p-4 flex flex-col items-center">
        <div
          className="grid h-14 w-14 place-items-center rounded-full text-white text-base font-semibold"
          style={{ backgroundColor: call.color }}
        >
          {call.initials}
        </div>
        <div className="mt-2 text-[14px] font-semibold">{call.name}</div>
        <div className="text-[11px] text-text-3">{call.subtitle}</div>
        <div className="mt-3 flex items-center gap-3">
          <button
            onClick={onDecline}
            className="grid h-10 w-10 place-items-center rounded-full bg-error text-white hover:bg-error/90"
            aria-label="Decline"
          >
            <PhoneOff className="h-4 w-4" />
          </button>
          <button
            onClick={onAccept}
            className="grid h-10 w-10 place-items-center rounded-full bg-success text-white hover:bg-success/90"
            aria-label="Accept"
          >
            <PhoneCall className="h-4 w-4" />
          </button>
        </div>
        <button
          onClick={onQuickReply}
          className="mt-3 text-[11px] text-text-3 hover:text-primary flex items-center gap-1"
        >
          <MessageCircle className="h-3 w-3" /> Quick reply instead
        </button>
      </div>
    </div>
  );
}
