import { useEffect } from "react";
import { Smartphone, Phone } from "lucide-react";
import type { CallTypePopoverProps } from "@/types";

export function CallTypePopover({ conv, onInAppCall, onPhoneCall, onClose }: CallTypePopoverProps) {
  const isGroup = conv.type === "group" || conv.type === "broadcast";
  const isExternal = !!conv.external;
  const hasPhone = !!conv.phone;
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest("[data-call-pop]")) onClose();
    };
    setTimeout(() => window.addEventListener("click", h), 0);
    return () => window.removeEventListener("click", h);
  }, [onClose]);

  return (
    <div
      data-call-pop
      className="absolute right-0 top-full mt-1 w-64 rounded-lg bg-card border shadow-lg z-50 overflow-hidden"
    >
      <div className="px-3 py-2 border-b">
        <div className="text-[12px] font-semibold">
          {isGroup ? "Start group call" : "Call " + conv.name}
        </div>
        {isGroup && <div className="text-[11px] text-text-3">{conv.subtitle}</div>}
      </div>
      <button
        disabled={isExternal}
        onClick={() => !isExternal && onInAppCall("audio")}
        className="w-full flex items-start gap-3 px-3 py-2.5 text-left hover:bg-primary-soft disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <div className="grid h-8 w-8 place-items-center rounded-md bg-primary-soft text-primary shrink-0">
          <Smartphone className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <div className="text-[13px] font-medium text-text-1">In-App call</div>
          <div className="text-[11px] text-text-3">
            {isExternal
              ? "Not on Workspace yet"
              : isGroup
                ? "Calls all members"
                : "Free · Uses internet"}
          </div>
        </div>
      </button>
      {!isGroup && (
        <button
          disabled={!hasPhone}
          onClick={() => hasPhone && onPhoneCall()}
          className="w-full flex items-start gap-3 px-3 py-2.5 text-left hover:bg-secondary-soft border-t disabled:opacity-50"
        >
          <div className="grid h-8 w-8 place-items-center rounded-md bg-secondary-soft text-secondary shrink-0">
            <Phone className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-text-1">Phone call</div>
            <div className="text-[11px] text-text-3">
              {hasPhone ? `${conv.phone} · Uses phone network` : "No number on file"}
            </div>
          </div>
        </button>
      )}
      {isGroup && (
        <div className="px-3 py-2 border-t text-[11px] text-text-3">
          Phone call not available for groups
        </div>
      )}
    </div>
  );
}
