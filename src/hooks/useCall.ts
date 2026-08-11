import { useState, useEffect, useRef, useCallback } from "react";
import type { Call as TwilioCall } from "@twilio/voice-sdk";
import type { ActiveCall, IncomingCall, Conversation } from "@/types";
import { getSocket, type CallSignal } from "@/lib/socket";
import { trpc } from "@/lib/api";
import * as twilioVoice from "@/lib/twilio-voice";
import * as webrtc from "@/lib/webrtc";
import { toast } from "@/lib/toast";

function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export type CallStatusValue = "idle" | "calling" | "ringing" | "connected" | "ended";

// In-app call protocol: the caller creates its peer connection + local media
// at call:initiate time but does NOT send an SDP offer yet - it waits for
// call:accepted, which guarantees the callee has already run
// createPeerConnection() (in acceptCall, synchronously on the Accept click)
// before the offer arrives. That ordering avoids needing to buffer an
// early offer against a peer connection that doesn't exist yet.
export function useCall() {
  const [callPopoverOpen, setCallPopoverOpen] = useState(false);
  const [activeCall, setActiveCall] = useState<ActiveCall | null>(null);
  const [incomingCall, setIncomingCall] = useState<IncomingCall | null>(null);
  const [callStatus, setCallStatus] = useState<CallStatusValue>("idle");

  const incomingRef = useRef<IncomingCall | null>(null);
  incomingRef.current = incomingCall;
  const pendingTwilioCallRef = useRef<TwilioCall | null>(null);
  const originalVideoTrackRef = useRef<MediaStreamTrack | null>(null);

  const wireIceForwarding = useCallback((targetUserId: string) => {
    webrtc.onIceCandidate((candidate) => {
      getSocket()?.emit("call:signal", {
        targetUserId,
        signal: { kind: "ice-candidate", candidate: candidate.toJSON() },
      });
    });
  }, []);

  const wireRemoteTrack = useCallback(() => {
    webrtc.onTrack((stream) => {
      setActiveCall((c) => (c ? { ...c, remoteStream: stream } : c));
    });
  }, []);

  // Registers the Voice SDK Device once so an incoming phone call can ring
  // in at any time, not just while actively placing one. No-ops quietly if
  // Twilio Voice isn't configured (no live telephony infra in this sandbox).
  useEffect(() => {
    let cancelled = false;
    trpc.calls.getAccessToken
      .query()
      .then(({ token }) => {
        if (cancelled) return;
        twilioVoice.initDevice(token);
        twilioVoice.onIncoming((call) => {
          pendingTwilioCallRef.current = call;
          const from = (call.parameters as Record<string, string>).From ?? "Unknown caller";
          setIncomingCall({
            kind: "phone",
            name: from,
            subtitle: from,
            initials: "??",
            color: "#0F8A78",
          });
          call.on("cancel", () => {
            setIncomingCall((c) => (c?.kind === "phone" ? null : c));
            pendingTwilioCallRef.current = null;
          });
        });
      })
      .catch((err) => {
        console.warn("Twilio Voice device registration failed (not configured?):", err);
      });
    return () => {
      cancelled = true;
      twilioVoice.destroyDevice();
    };
  }, []);

  useEffect(() => {
    return twilioVoice.onTokenWillExpire(() => {
      trpc.calls.getAccessToken
        .query()
        .then(({ token }) => twilioVoice.refreshToken(token))
        .catch((err) => console.warn("Voice token refresh failed:", err));
    });
  }, []);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const onIncoming = (payload: {
      callId: string;
      callType: "audio" | "video";
      conversationId: string;
      fromUserId: string;
      from: { name: string; initials: string; color: string };
    }) => {
      setIncomingCall({
        kind: "inapp-audio",
        isVideo: payload.callType === "video",
        callId: payload.callId,
        fromUserId: payload.fromUserId,
        conversationId: payload.conversationId,
        name: payload.from.name,
        subtitle: payload.callType === "video" ? "Incoming video call" : "Incoming call",
        initials: payload.from.initials,
        color: payload.from.color,
      });
    };

    const onAccepted = (payload: { callId: string; by: string }) => {
      setCallStatus("connected");
      setActiveCall((c) => (c ? { ...c, remoteUserId: payload.by } : c));
      webrtc
        .createOffer()
        .then((offer) => {
          socket.emit("call:signal", {
            targetUserId: payload.by,
            signal: { kind: "offer", sdp: offer },
          });
        })
        .catch((err) => console.warn("createOffer failed:", err));
    };

    const onDeclined = () => {
      webrtc.closePeerConnection();
      setActiveCall(null);
      setCallStatus("idle");
    };

    const onEnded = () => {
      webrtc.closePeerConnection();
      setActiveCall(null);
      setCallStatus("idle");
    };

    const onSignal = (payload: { fromUserId: string; signal: CallSignal }) => {
      if (payload.signal.kind === "offer") {
        webrtc
          .createAnswer(payload.signal.sdp)
          .then((answer) => {
            socket.emit("call:signal", {
              targetUserId: payload.fromUserId,
              signal: { kind: "answer", sdp: answer },
            });
          })
          .catch((err) => console.warn("createAnswer failed:", err));
      } else if (payload.signal.kind === "answer") {
        webrtc
          .applyAnswer(payload.signal.sdp)
          .catch((err) => console.warn("applyAnswer failed:", err));
      } else {
        webrtc.addIceCandidate(payload.signal.candidate).catch((err) => {
          console.warn("addIceCandidate failed:", err);
        });
      }
    };

    const onMissed = (payload: { callId: string }) => {
      setIncomingCall((c) => (c?.callId === payload.callId ? null : c));
      setActiveCall((c) => {
        if (c?.callId !== payload.callId) return c;
        webrtc.closePeerConnection();
        return null;
      });
      setCallStatus((s) => (s === "idle" ? s : "idle"));
    };

    socket.on("call:incoming", onIncoming);
    socket.on("call:accepted", onAccepted);
    socket.on("call:declined", onDeclined);
    socket.on("call:ended", onEnded);
    socket.on("call:signal", onSignal);
    socket.on("call:missed", onMissed);

    return () => {
      socket.off("call:incoming", onIncoming);
      socket.off("call:accepted", onAccepted);
      socket.off("call:declined", onDeclined);
      socket.off("call:ended", onEnded);
      socket.off("call:signal", onSignal);
      socket.off("call:missed", onMissed);
    };
  }, []);

  // startInAppCall's targetUserIds/remoteUserId use conversation.id as a
  // best-effort stand-in for the other participant's real userId - the mock
  // sidebar data (Sidebar.constants.ts) has no member-id field yet. This
  // lights up correctly once the sidebar is backed by real conversation
  // membership; until then it's wired but won't reach a real user in this
  // sandbox, same caveat as usePresence's conv.id lookups from Phase 3.
  const startInAppCall = useCallback(
    (conversation: Conversation, callType: "audio" | "video") => {
      setCallPopoverOpen(false);
      const socket = getSocket();
      if (!socket) return;

      const targetUserId = conversation.id;
      setCallStatus("calling");

      socket.emit(
        "call:initiate",
        { conversationId: conversation.id, callType, targetUserIds: [targetUserId] },
        (result) => {
          if (!result) return;
          webrtc.createPeerConnection();
          wireIceForwarding(targetUserId);
          wireRemoteTrack();

          webrtc
            .getUserMedia(callType === "video", true)
            .then((localStream) => {
              setActiveCall({
                kind: callType === "video" ? "inapp-video" : "inapp-audio",
                callId: result.callId,
                remoteUserId: targetUserId,
                name: conversation.name,
                subtitle: conversation.subtitle,
                initials: conversation.initials,
                color: conversation.color,
                minimized: false,
                muted: false,
                cameraOn: callType === "video",
                sharing: false,
                notesOpen: false,
                startedAt: Date.now(),
                localStream,
              });
            })
            .catch((err) => console.warn("getUserMedia failed:", err));
        },
      );
    },
    [wireIceForwarding, wireRemoteTrack],
  );

  const startPhoneCall = useCallback((conversation: Conversation) => {
    setCallPopoverOpen(false);
    if (!conversation.phone) return;
    setCallStatus("calling");

    twilioVoice
      .makeCall(conversation.phone)
      .then((call) => {
        setActiveCall({
          kind: "phone",
          name: conversation.name,
          subtitle: conversation.subtitle,
          initials: conversation.initials,
          color: conversation.color,
          phone: conversation.phone,
          minimized: false,
          muted: false,
          cameraOn: false,
          sharing: false,
          notesOpen: false,
          startedAt: Date.now(),
        });
        setCallStatus("connected");
        const onDisconnect = () => {
          setActiveCall(null);
          setCallStatus("idle");
        };
        call.on("disconnect", onDisconnect);
        call.on("cancel", onDisconnect);
      })
      .catch((err) => {
        console.warn("startPhoneCall failed:", err);
        setCallStatus("idle");
      });
  }, []);

  const acceptCall = useCallback(
    (callId: string) => {
      const incoming = incomingRef.current;
      if (!incoming) return;
      setIncomingCall(null);

      if (incoming.kind === "phone") {
        const connection = pendingTwilioCallRef.current;
        if (connection) twilioVoice.acceptCall(connection);
        setActiveCall({
          kind: "phone",
          name: incoming.name,
          subtitle: incoming.subtitle,
          initials: incoming.initials,
          color: incoming.color,
          minimized: false,
          muted: false,
          cameraOn: false,
          sharing: false,
          notesOpen: false,
          startedAt: Date.now(),
        });
        setCallStatus("connected");
        return;
      }

      const socket = getSocket();
      if (!socket || !incoming.fromUserId) return;
      socket.emit("call:accept", { callId });
      setCallStatus("connected");

      webrtc.createPeerConnection();
      wireIceForwarding(incoming.fromUserId);
      wireRemoteTrack();

      webrtc
        .getUserMedia(!!incoming.isVideo, true)
        .then((localStream) => {
          setActiveCall({
            kind: incoming.isVideo ? "inapp-video" : "inapp-audio",
            callId,
            remoteUserId: incoming.fromUserId,
            name: incoming.name,
            subtitle: incoming.subtitle,
            initials: incoming.initials,
            color: incoming.color,
            minimized: false,
            muted: false,
            cameraOn: !!incoming.isVideo,
            sharing: false,
            notesOpen: false,
            startedAt: Date.now(),
            localStream,
          });
        })
        .catch((err) => console.warn("getUserMedia failed:", err));
    },
    [wireIceForwarding, wireRemoteTrack],
  );

  const declineCall = useCallback((callId: string) => {
    const incoming = incomingRef.current;
    setIncomingCall(null);

    if (incoming?.kind === "phone") {
      const connection = pendingTwilioCallRef.current;
      if (connection) twilioVoice.rejectCall(connection);
      pendingTwilioCallRef.current = null;
      return;
    }

    getSocket()?.emit("call:decline", { callId });
  }, []);

  const endCall = useCallback(() => {
    setActiveCall((current) => {
      if (current?.kind === "phone") {
        twilioVoice.hangup();
      } else if (current?.callId) {
        getSocket()?.emit("call:end", { callId: current.callId });
      }
      webrtc.closePeerConnection();
      if (current) toast.info(`Call ended · ${formatDuration(Date.now() - current.startedAt)}`);
      return null;
    });
    setCallStatus("idle");
  }, []);

  const updateActiveCall = useCallback((patch: Partial<ActiveCall>) => {
    setActiveCall((c) => (c ? { ...c, ...patch } : c));
  }, []);

  const toggleMute = useCallback(() => {
    setActiveCall((c) => {
      if (!c) return c;
      const nextMuted = !c.muted;
      if (c.kind === "phone") {
        twilioVoice.getActiveCall()?.mute(nextMuted);
      } else {
        webrtc
          .getLocalStream()
          ?.getAudioTracks()
          .forEach((track) => (track.enabled = !nextMuted));
      }
      return { ...c, muted: nextMuted };
    });
  }, []);

  const toggleCamera = useCallback(() => {
    setActiveCall((c) => {
      if (!c) return c;
      const nextOn = !c.cameraOn;
      webrtc
        .getLocalStream()
        ?.getVideoTracks()
        .forEach((track) => (track.enabled = nextOn));
      return { ...c, cameraOn: nextOn };
    });
  }, []);

  const stopScreenShare = useCallback(() => {
    const original = originalVideoTrackRef.current;
    if (original) webrtc.replaceVideoTrack(original);
    originalVideoTrackRef.current = null;
    setActiveCall((c) => (c ? { ...c, sharing: false } : c));
  }, []);

  const startScreenShare = useCallback(async () => {
    try {
      const displayStream = await webrtc.getDisplayMedia();
      const screenTrack = displayStream.getVideoTracks()[0];
      if (!screenTrack) return;
      originalVideoTrackRef.current = webrtc.getLocalStream()?.getVideoTracks()[0] ?? null;
      webrtc.replaceVideoTrack(screenTrack);
      screenTrack.onended = () => stopScreenShare();
      setActiveCall((c) => (c ? { ...c, sharing: true } : c));
    } catch (err) {
      console.warn("startScreenShare failed:", err);
    }
  }, [stopScreenShare]);

  return {
    callPopoverOpen,
    setCallPopoverOpen,
    activeCall,
    incomingCall,
    setIncomingCall,
    callStatus,
    startInAppCall,
    startPhoneCall,
    acceptCall,
    declineCall,
    endCall,
    updateActiveCall,
    toggleMute,
    toggleCamera,
    startScreenShare,
    stopScreenShare,
  };
}
