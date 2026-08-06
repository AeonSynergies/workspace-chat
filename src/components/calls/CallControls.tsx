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
import type { CallControlsProps, CallCtrlProps } from "@/types";

export function CallControls({ call, onUpdate, onEnd, variant }: CallControlsProps) {
  if (variant === "minimized") {
    return (
      <div className="flex items-center gap-2 border-t px-3 py-2">
        <CallCtrl
          icon={call.muted ? MicOff : Mic}
          active={call.muted}
          onClick={() => onUpdate({ muted: !call.muted })}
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
    <div className="border-t bg-card px-4 py-3 flex items-center justify-center gap-2">
      <CallCtrl
        icon={call.muted ? MicOff : Mic}
        label={call.muted ? "Unmute" : "Mute"}
        active={call.muted}
        onClick={() => onUpdate({ muted: !call.muted })}
      />
      {call.kind === "inapp-video" && (
        <CallCtrl
          icon={call.cameraOn ? Video : VideoOff}
          label="Cam"
          active={!call.cameraOn}
          onClick={() => onUpdate({ cameraOn: !call.cameraOn })}
        />
      )}
      {call.kind !== "phone" && (
        <CallCtrl
          icon={ScreenShare}
          label="Share"
          active={call.sharing}
          onClick={() => onUpdate({ sharing: !call.sharing })}
        />
      )}
      {call.kind === "phone" && (
        <>
          <CallCtrl icon={Grid3x3} label="Keypad" />
          <CallCtrl
            icon={StickyNote}
            label="Notes"
            active={call.notesOpen}
            onClick={() => onUpdate({ notesOpen: !call.notesOpen })}
          />
        </>
      )}
      {call.kind !== "phone" && call.group && <CallCtrl icon={Users} label="People" />}
      <CallCtrl icon={MoreVertical} label="More" />
      <div className="w-2" />
      <button
        onClick={onEnd}
        className="inline-flex items-center gap-1.5 rounded-full bg-error text-white text-[12px] font-medium px-4 h-10 hover:bg-error/90"
      >
        <PhoneOff className="h-3.5 w-3.5" /> End call
      </button>
    </div>
  );
}

function CallCtrl({ icon: Icon, label, active, onClick, small }: CallCtrlProps) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center justify-center gap-0.5 rounded-lg transition ${small ? "h-8 w-8" : "h-10 min-w-[56px] px-2"} ${active ? "bg-primary text-white" : "bg-surface text-text-1 hover:bg-border/60"}`}
      title={label}
    >
      <Icon className={small ? "h-3.5 w-3.5" : "h-4 w-4"} />
      {!small && label && <span className="text-[9px] font-medium">{label}</span>}
    </button>
  );
}
