import { useState } from "react";
import type { ActiveCall, IncomingCall, CallKind, Conversation } from "@/types";

export function useCall() {
  const [callPopoverOpen, setCallPopoverOpen] = useState(false);
  const [activeCall, setActiveCall] = useState<ActiveCall | null>(null);
  const [incomingCall, setIncomingCall] = useState<IncomingCall | null>(null);

  const startCall = (kind: CallKind, conv: Conversation) => {
    setCallPopoverOpen(false);
    setActiveCall({
      kind,
      name: conv.name,
      subtitle: conv.subtitle,
      initials: conv.initials,
      color: conv.color,
      phone: "+1 555 234 5678",
      minimized: false,
      muted: false,
      cameraOn: kind === "inapp-video",
      sharing: false,
      notesOpen: false,
      startedAt: Date.now(),
      group:
        conv.type === "group"
          ? {
              members: [
                { name: "Mike T.", initials: "MT", color: "#1558D0", speaking: true },
                { name: "Dan K.", initials: "DK", color: "#0F8A78" },
                { name: "You", initials: "AK", color: "#7C3AED" },
              ],
            }
          : undefined,
    });
  };

  const acceptIncoming = () => {
    const c = incomingCall;
    if (!c) return;
    setIncomingCall(null);
    setActiveCall({
      kind: c.kind === "phone" ? "phone" : "inapp-audio",
      name: c.name,
      subtitle: c.subtitle,
      initials: c.initials,
      color: c.color,
      phone: "+1 555 234 5678",
      minimized: false,
      muted: false,
      cameraOn: false,
      sharing: false,
      notesOpen: false,
      startedAt: Date.now(),
    });
  };

  const declineIncoming = () => setIncomingCall(null);
  const endCall = () => setActiveCall(null);
  const updateActiveCall = (patch: Partial<ActiveCall>) =>
    setActiveCall((c) => (c ? { ...c, ...patch } : c));

  return {
    callPopoverOpen,
    setCallPopoverOpen,
    activeCall,
    incomingCall,
    setIncomingCall,
    startCall,
    acceptIncoming,
    declineIncoming,
    endCall,
    updateActiveCall,
  };
}
