import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  ScreenShare,
  Grid3x3,
  StickyNote,
  Users,
  MoreVertical,
  PhoneOff,
} from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import type { CallControlsProps, CallCtrlProps } from "@/types";

export function CallControls({
  call,
  onUpdate,
  onToggleMute,
  onToggleCamera,
  onToggleShare,
  onEnd,
  variant,
}: CallControlsProps) {
  // ActiveCallOverlay's mobile branch always passes variant="full" (no
  // minimize-to-bar on mobile - task item 8), so this only ever affects
  // that branch; the "minimized" variant below is desktop-only regardless.
  const isMobile = useIsMobile();

  if (variant === "minimized") {
    return (
      <div className="flex items-center gap-2 border-t px-3 py-2">
        <CallCtrl
          icon={call.muted ? MicOff : Mic}
          active={call.muted}
          onClick={onToggleMute}
          small
        />
        <div className="flex-1" />
        <button
          onClick={onEnd}
          className="grid h-8 w-8 place-items-center rounded-full bg-error text-white hover:bg-error/90"
          aria-label="End call"
        >
          <PhoneOff className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div
      className={`flex items-center justify-center gap-2 ${isMobile ? "px-2 py-2" : "border-t bg-card px-4 py-3"}`}
    >
      <CallCtrl
        icon={call.muted ? MicOff : Mic}
        label={call.muted ? "Unmute" : "Mute"}
        active={call.muted}
        onClick={onToggleMute}
        large={isMobile}
      />
      {call.kind === "inapp-video" && (
        <CallCtrl
          icon={call.cameraOn ? Video : VideoOff}
          label="Cam"
          active={!call.cameraOn}
          onClick={onToggleCamera}
          large={isMobile}
        />
      )}
      {call.kind !== "phone" && (
        <CallCtrl
          icon={ScreenShare}
          label="Share"
          active={call.sharing}
          onClick={onToggleShare}
          large={isMobile}
        />
      )}
      {call.kind === "phone" && (
        <>
          <CallCtrl icon={Grid3x3} label="Keypad" large={isMobile} />
          <CallCtrl
            icon={StickyNote}
            label="Notes"
            active={call.notesOpen}
            onClick={() => onUpdate({ notesOpen: !call.notesOpen })}
            large={isMobile}
          />
        </>
      )}
      {call.kind !== "phone" && call.group && (
        <CallCtrl icon={Users} label="People" large={isMobile} />
      )}
      <CallCtrl icon={MoreVertical} label="More" large={isMobile} />
      <div className="w-2" />
      <button
        onClick={onEnd}
        className={`inline-flex items-center gap-1.5 rounded-full bg-error text-white font-medium hover:bg-error/90 ${isMobile ? "h-14 px-6 text-[13px]" : "h-10 px-4 text-[12px]"}`}
      >
        <PhoneOff className={isMobile ? "h-4 w-4" : "h-3.5 w-3.5"} /> End call
      </button>
    </div>
  );
}

function CallCtrl({ icon: Icon, label, active, onClick, small, large }: CallCtrlProps) {
  const sizeClass = small ? "h-8 w-8" : large ? "h-14 min-w-[56px] px-2" : "h-10 min-w-[56px] px-2";
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center justify-center gap-0.5 rounded-lg transition ${sizeClass} ${active ? "bg-primary text-white" : "bg-surface text-text-1 hover:bg-border/60"}`}
      title={label}
    >
      <Icon className={small ? "h-3.5 w-3.5" : large ? "h-5 w-5" : "h-4 w-4"} />
      {!small && label && <span className="text-[9px] font-medium">{label}</span>}
    </button>
  );
}
