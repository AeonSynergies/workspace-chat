import { useEffect, useRef } from "react";
import { Phone, Smartphone, Maximize2, Minimize2 } from "lucide-react";
import { CallTimer } from "@/components/calls/CallTimer";
import { CallControls } from "@/components/calls/CallControls";
import { useIsMobile } from "@/hooks/use-mobile";
import type { ActiveCallOverlayProps } from "@/types";

function VideoTile({
  stream,
  muted,
  className,
}: {
  stream?: MediaStream;
  muted?: boolean;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = stream ?? null;
  }, [stream]);
  if (!stream) return null;
  return <video ref={videoRef} autoPlay playsInline muted={muted} className={className} />;
}

export function ActiveCallOverlay({
  call,
  onUpdate,
  onToggleMute,
  onToggleCamera,
  onToggleShare,
  onEnd,
}: ActiveCallOverlayProps) {
  const teal = call.kind === "phone";
  const accent = teal ? "#0F8A78" : "#1558D0";
  const labelTxt =
    call.kind === "phone"
      ? "Phone Call"
      : call.kind === "inapp-video"
        ? "In-App Video"
        : "In-App Call";
  const isMobile = useIsMobile();

  // Mobile (task item 8): always full screen, no minimize-to-bar - video
  // fills the screen and controls overlay at the bottom with a
  // semi-transparent background, ignoring call.minimized entirely (that
  // state is still set/read by the desktop branch below, unchanged).
  if (isMobile) {
    return (
      <div className="fixed inset-0 z-50 bg-black flex flex-col">
        <div className="flex-1 relative overflow-hidden">
          {call.kind === "inapp-video" ? (
            <>
              {call.remoteStream ? (
                <VideoTile
                  stream={call.remoteStream}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div
                    className="grid h-24 w-24 place-items-center rounded-full text-white text-2xl font-semibold"
                    style={{ backgroundColor: call.color }}
                  >
                    {call.initials}
                  </div>
                </div>
              )}
              <div className="absolute bottom-24 right-4 w-24 aspect-video rounded-md bg-text-2 border-2 border-white/40 overflow-hidden flex items-center justify-center text-white text-[10px]">
                {call.cameraOn && call.localStream ? (
                  <VideoTile
                    stream={call.localStream}
                    muted
                    className="h-full w-full object-cover"
                  />
                ) : (
                  "Camera off"
                )}
              </div>
            </>
          ) : call.group ? (
            <div className="absolute inset-0 grid grid-cols-2 gap-2 p-2">
              {call.group.members.map((m) => (
                <div
                  key={m.name}
                  className={`rounded-md bg-text-1 flex items-center justify-center relative ${m.speaking ? "ring-2 ring-primary" : ""}`}
                >
                  <div
                    className="grid h-14 w-14 place-items-center rounded-full text-white text-base font-semibold"
                    style={{ backgroundColor: m.color }}
                  >
                    {m.initials}
                  </div>
                  <div className="absolute bottom-1 left-1 rounded-pill bg-black/40 text-white text-[10px] px-1.5 py-0.5">
                    {m.name}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
              {call.kind === "inapp-audio" && call.remoteStream && (
                <VideoTile stream={call.remoteStream} />
              )}
              <div
                className="grid h-28 w-28 place-items-center rounded-full text-white text-3xl font-semibold"
                style={{ backgroundColor: call.color }}
              >
                {call.initials}
              </div>
              <div className="text-[18px] font-semibold text-white">{call.name}</div>
              <div className="text-[13px] text-white/70">{teal ? call.phone : call.subtitle}</div>
              <div className="inline-flex items-center gap-1.5 text-[12px] text-success font-medium">
                <span className="h-1.5 w-1.5 rounded-full bg-success" />
                Connected{teal ? " via Twilio Voice" : ""}
              </div>
            </div>
          )}
          <div className="absolute top-0 inset-x-0 flex items-center justify-between px-4 py-3 bg-gradient-to-b from-black/60 to-transparent">
            <div className="flex items-center gap-2 text-[13px] font-medium text-white">
              {teal ? <Phone className="h-4 w-4" /> : <Smartphone className="h-4 w-4" />}
              {labelTxt} · <CallTimer startedAt={call.startedAt} />
            </div>
          </div>
        </div>
        <div
          className="bg-black/70 backdrop-blur-sm px-4 pt-3"
          style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 12px)" }}
        >
          <CallControls
            call={call}
            onUpdate={onUpdate}
            onToggleMute={onToggleMute}
            onToggleCamera={onToggleCamera}
            onToggleShare={onToggleShare}
            onEnd={onEnd}
            variant="full"
          />
        </div>
      </div>
    );
  }

  if (call.minimized) {
    return (
      <div
        className="fixed bottom-4 right-4 z-50 w-80 rounded-xl bg-card shadow-xl border-2 overflow-hidden"
        style={{ borderColor: accent }}
      >
        <div className="flex items-center gap-2 px-3 py-2">
          <div
            className="grid h-8 w-8 place-items-center rounded-full text-white text-[11px] font-semibold shrink-0"
            style={{ backgroundColor: call.color }}
          >
            {call.initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[12px] font-semibold truncate">{call.name}</div>
            <div className="text-[10px] text-text-3 flex items-center gap-1">
              {teal ? <Phone className="h-2.5 w-2.5" /> : <Smartphone className="h-2.5 w-2.5" />}{" "}
              {labelTxt} · <CallTimer startedAt={call.startedAt} />
            </div>
          </div>
          <button
            onClick={() => onUpdate({ minimized: false })}
            className="grid h-7 w-7 place-items-center rounded-md text-text-3 hover:bg-surface"
            aria-label="Expand"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
        <CallControls
          call={call}
          onUpdate={onUpdate}
          onToggleMute={onToggleMute}
          onToggleCamera={onToggleCamera}
          onToggleShare={onToggleShare}
          onEnd={onEnd}
          variant="minimized"
        />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-6">
      <div
        className="w-full max-w-2xl rounded-2xl bg-card shadow-2xl border-2 overflow-hidden flex flex-col"
        style={{ borderColor: accent }}
      >
        <div
          className="flex items-center justify-between px-4 py-2 border-b"
          style={{ backgroundColor: accent, color: "white" }}
        >
          <div className="flex items-center gap-2 text-[12px] font-semibold">
            {teal ? <Phone className="h-3.5 w-3.5" /> : <Smartphone className="h-3.5 w-3.5" />}
            {labelTxt} · <CallTimer startedAt={call.startedAt} />
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => onUpdate({ minimized: true })}
              className="grid h-7 w-7 place-items-center rounded-md hover:bg-white/15"
              aria-label="Minimize"
            >
              <Minimize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex-1 flex">
          <div className="flex-1 p-6 flex flex-col items-center justify-center bg-surface min-h-[280px]">
            {call.kind === "inapp-video" ? (
              <div className="w-full aspect-video rounded-lg bg-text-1 relative overflow-hidden flex items-center justify-center">
                {call.remoteStream ? (
                  <VideoTile stream={call.remoteStream} className="h-full w-full object-cover" />
                ) : (
                  <div
                    className="grid h-24 w-24 place-items-center rounded-full text-white text-2xl font-semibold"
                    style={{ backgroundColor: call.color }}
                  >
                    {call.initials}
                  </div>
                )}
                <div className="absolute bottom-3 right-3 w-28 aspect-video rounded-md bg-text-2 border-2 border-white/40 overflow-hidden flex items-center justify-center text-white text-[10px]">
                  {call.cameraOn && call.localStream ? (
                    <VideoTile
                      stream={call.localStream}
                      muted
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    "Camera off"
                  )}
                </div>
                <div className="absolute top-3 left-3 rounded-pill bg-black/40 text-white text-[10px] px-2 py-0.5">
                  {call.name}
                </div>
              </div>
            ) : call.group ? (
              <div className="w-full grid grid-cols-2 gap-2">
                {call.group.members.map((m) => (
                  <div
                    key={m.name}
                    className={`aspect-video rounded-md bg-text-1 flex items-center justify-center relative ${m.speaking ? "ring-2 ring-primary" : ""}`}
                  >
                    <div
                      className="grid h-12 w-12 place-items-center rounded-full text-white text-sm font-semibold"
                      style={{ backgroundColor: m.color }}
                    >
                      {m.initials}
                    </div>
                    <div className="absolute bottom-1 left-1 rounded-pill bg-black/40 text-white text-[10px] px-1.5 py-0.5">
                      {m.name}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <>
                {call.kind === "inapp-audio" && call.remoteStream && (
                  <VideoTile stream={call.remoteStream} />
                )}
                <div
                  className="grid h-20 w-20 place-items-center rounded-full text-white text-xl font-semibold"
                  style={{ backgroundColor: call.color }}
                >
                  {call.initials}
                </div>
                <div className="mt-3 text-[15px] font-semibold">{call.name}</div>
                <div className="text-[12px] text-text-3">{teal ? call.phone : call.subtitle}</div>
                <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-success font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />
                  Connected{teal ? " via Twilio Voice" : ""}
                </div>
              </>
            )}
          </div>

          {call.notesOpen && (
            <div className="w-64 border-l p-3 flex flex-col gap-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-text-3">
                Call notes
              </div>
              <div className="text-[11px] text-text-2">{call.name} · Today</div>
              <textarea
                rows={8}
                placeholder="Type your notes here…"
                className="flex-1 rounded-md border bg-surface p-2 text-[12px] outline-none focus:border-primary resize-none"
              />
              <button className="rounded-md bg-primary text-white text-[12px] font-medium py-1.5 hover:bg-primary/90">
                Save to conversation
              </button>
            </div>
          )}
        </div>

        <CallControls
          call={call}
          onUpdate={onUpdate}
          onToggleMute={onToggleMute}
          onToggleCamera={onToggleCamera}
          onToggleShare={onToggleShare}
          onEnd={onEnd}
          variant="full"
        />
      </div>
    </div>
  );
}
