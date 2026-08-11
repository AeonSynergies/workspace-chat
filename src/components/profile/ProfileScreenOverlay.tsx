import { X } from "lucide-react";
import type { ProfileScreenOverlayProps } from "@/types";

// Shared full-screen overlay chrome for the four profile screens opened from
// ProfileMenu (My Profile, Personal Settings, Notification Preferences,
// Security & Privacy) — same backdrop/z-index/close-button convention as
// Header.tsx's SearchOverlay and chat/NewConversationModal, just sized for a
// full settings-style screen instead of a small centered dialog.
export function ProfileScreenOverlay({
  title,
  subtitle,
  onClose,
  children,
}: ProfileScreenOverlayProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-stretch justify-stretch p-0 md:items-center md:justify-center md:p-4"
      onClick={onClose}
    >
      <div
        className="w-full h-full md:h-auto md:w-[560px] md:max-w-[94vw] md:max-h-[88vh] rounded-none md:rounded-xl bg-card shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 h-14 border-b shrink-0">
          <div className="min-w-0">
            <div className="text-[15px] font-semibold truncate">{title}</div>
            {subtitle && <div className="text-[11px] text-text-3 truncate">{subtitle}</div>}
          </div>
          <button
            onClick={onClose}
            className="grid h-7 w-7 place-items-center rounded-md text-text-3 hover:bg-surface shrink-0"
            aria-label="Close"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}
