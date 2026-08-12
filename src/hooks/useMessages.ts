import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { CONVERSATIONS } from "@/components/layout/Sidebar.constants";
import type { Channel, Conversation, Msg } from "@/types";
import { trpc, sendSMSMessage } from "@/lib/api";
import { getSocket, type ServerMessage } from "@/lib/socket";
import { getSession } from "@/lib/auth";
import { toastError } from "@/lib/trpc-errors";
import { toast } from "@/lib/toast";

const PAGE_SIZE = 50;

function toBackendChannel(c: Channel): "INAPP" | "SMS" {
  return c === "sms" ? "SMS" : "INAPP";
}

function fromBackendChannel(c: "INAPP" | "SMS"): Channel {
  return c === "SMS" ? "sms" : "inapp";
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function toMsg(m: ServerMessage, currentUserId: string | null): Msg {
  const counts = new Map<string, number>();
  for (const r of m.reactions ?? []) counts.set(r.emoji, (counts.get(r.emoji) ?? 0) + 1);

  return {
    id: m.id,
    from: currentUserId && m.authorId === currentUserId ? "me" : "them",
    author: m.author?.name,
    text: m.text,
    time: formatTime(m.createdAt),
    channel: fromBackendChannel(m.channel),
    status: m.status === "READ" ? "read" : m.status === "DELIVERED" ? "delivered" : "sent",
    reactions: counts.size ? Array.from(counts, ([emoji, count]) => ({ emoji, count })) : undefined,
    type: m.type === "CALL_RECORD" ? "call_record" : "text",
    callKind: m.callKind ?? undefined,
    callDuration: m.callDuration ?? undefined,
    callStatus: m.callStatus ?? undefined,
    callStartedAt: m.callStartedAt ?? undefined,
  };
}

export function useMessages() {
  const [activeConvId, setActiveConvId] = useState("1");
  const [convChannel, setConvChannelState] = useState<Channel>("inapp");
  const [composerChannel, setComposerChannel] = useState<Channel>("inapp");
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const oldestCursorRef = useRef<string | undefined>(undefined);
  const currentUserId = getSession()?.user.id ?? null;

  const activeConv = useMemo<Conversation>(() => {
    for (const tab of Object.values(CONVERSATIONS))
      for (const sect of tab) {
        const f = sect.items.find((c) => c.id === activeConvId);
        if (f) return f;
      }
    return CONVERSATIONS.dms[0].items[0];
  }, [activeConvId]);

  const isExternal = !!activeConv.external;
  const effectiveConvChannel: Channel = isExternal ? "sms" : convChannel;

  // Initial fetch (latest page) whenever the active conversation changes.
  // Errors are swallowed here rather than surfaced: this UI has no login
  // screen and no seed data yet, so a real backend will 401 or 404 on the
  // mock sidebar's conversation ids until those exist — an empty thread is
  // the right degraded state, not a crash.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setMessages([]);
    setHasMore(true);
    oldestCursorRef.current = undefined;

    trpc.messages.list
      .query({ conversationId: activeConvId, limit: PAGE_SIZE })
      .then((rows) => {
        if (cancelled) return;
        const typed = rows as unknown as ServerMessage[];
        setMessages(typed.map((m) => toMsg(m, currentUserId)));
        oldestCursorRef.current = typed[0]?.id;
        setHasMore(typed.length === PAGE_SIZE);
      })
      .catch((err) => {
        console.warn("messages.list failed:", err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeConvId, currentUserId]);

  // Join the conversation's room and wire live listeners for it.
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    socket.emit("conversation:join", activeConvId);

    const onNew = (m: ServerMessage) => {
      if (m.conversationId !== activeConvId) return;
      setMessages((prev) =>
        prev.some((existing) => existing.id === m.id) ? prev : [...prev, toMsg(m, currentUserId)],
      );
    };

    const onUpdated = (m: ServerMessage) => {
      if (m.conversationId !== activeConvId) return;
      setMessages((prev) =>
        prev.map((existing) => (existing.id === m.id ? toMsg(m, currentUserId) : existing)),
      );
    };

    const onReaction = (payload: {
      reaction: { messageId: string; userId: string; emoji: string };
      removed: boolean;
    }) => {
      setMessages((prev) =>
        prev.map((existing) => {
          if (existing.id !== payload.reaction.messageId) return existing;
          const reactions = existing.reactions ? [...existing.reactions] : [];
          const idx = reactions.findIndex((r) => r.emoji === payload.reaction.emoji);
          if (payload.removed) {
            if (idx >= 0) {
              const nextCount = reactions[idx].count - 1;
              if (nextCount <= 0) reactions.splice(idx, 1);
              else reactions[idx] = { ...reactions[idx], count: nextCount };
            }
          } else if (idx >= 0) {
            reactions[idx] = { ...reactions[idx], count: reactions[idx].count + 1 };
          } else {
            reactions.push({ emoji: payload.reaction.emoji, count: 1 });
          }
          return { ...existing, reactions: reactions.length ? reactions : undefined };
        }),
      );
    };

    const onChannelChanged = (payload: {
      conversationId: string;
      channel: "INAPP" | "SMS";
      changedAt: string;
    }) => {
      if (payload.conversationId !== activeConvId) return;
      const channel = fromBackendChannel(payload.channel);
      setConvChannelState(channel);
      setMessages((prev) => [
        ...prev,
        {
          id: `divider-${payload.changedAt}`,
          from: "them",
          text: "",
          time: "",
          channel,
          divider: { channel, time: formatTime(payload.changedAt) },
        },
      ]);
    };

    socket.on("message:new", onNew);
    socket.on("message:updated", onUpdated);
    socket.on("message:reaction", onReaction);
    socket.on("conversation:channel-changed", onChannelChanged);

    return () => {
      socket.off("message:new", onNew);
      socket.off("message:updated", onUpdated);
      socket.off("message:reaction", onReaction);
      socket.off("conversation:channel-changed", onChannelChanged);
      socket.emit("conversation:leave", activeConvId);
    };
  }, [activeConvId, currentUserId]);

  // Mark as read whenever this conversation's messages are on screen and the
  // tab is actually visible (not backgrounded).
  useEffect(() => {
    if (messages.length === 0) return;
    if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
    getSocket()?.emit("message:read", { conversationId: activeConvId });
  }, [activeConvId, messages.length]);

  const loadOlderMessages = useCallback(async () => {
    if (loading || !hasMore || !oldestCursorRef.current) return;
    setLoading(true);
    try {
      const rows = await trpc.messages.list.query({
        conversationId: activeConvId,
        limit: PAGE_SIZE,
        cursor: oldestCursorRef.current,
      });
      const typed = rows as unknown as ServerMessage[];
      setMessages((prev) => [...typed.map((m) => toMsg(m, currentUserId)), ...prev]);
      oldestCursorRef.current = typed[0]?.id ?? oldestCursorRef.current;
      setHasMore(typed.length === PAGE_SIZE);
    } catch (err) {
      console.warn("messages.list (older) failed:", err);
    } finally {
      setLoading(false);
    }
  }, [activeConvId, currentUserId, loading, hasMore]);

  const reconcileTemp = useCallback((tempId: string, savedMsg: Msg) => {
    setMessages((prev) => {
      const withoutTemp = prev.filter((m) => m.id !== tempId);
      return withoutTemp.some((m) => m.id === savedMsg.id)
        ? withoutTemp
        : [...withoutTemp, savedMsg];
    });
  }, []);

  const sendMessage = useCallback(
    (text: string, mediaFile?: File) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const tempId = `temp-${crypto.randomUUID()}`;
      const optimistic: Msg = {
        id: tempId,
        from: "me",
        text: trimmed,
        time: formatTime(new Date().toISOString()),
        channel: composerChannel,
        status: "sent",
      };
      setMessages((prev) => [...prev, optimistic]);

      if (composerChannel === "sms") {
        sendSMSMessage(activeConvId, trimmed, mediaFile)
          .then(({ message, dispatchError }) => {
            const savedMsg = toMsg(message as unknown as ServerMessage, currentUserId);
            reconcileTemp(tempId, dispatchError ? { ...savedMsg, status: "failed" } : savedMsg);
            if (dispatchError) {
              console.warn("sms.send failed:", dispatchError);
              toast.error(`SMS failed to send: ${dispatchError}`);
            }
          })
          .catch((err) => {
            console.warn("SMS message creation failed:", err);
            setMessages((prev) => prev.filter((m) => m.id !== tempId));
            toastError(err, "Couldn't send that message");
          });
        return;
      }

      trpc.messages.send
        .mutate({
          conversationId: activeConvId,
          channel: toBackendChannel(composerChannel),
          text: trimmed,
        })
        .then((saved) => {
          reconcileTemp(tempId, toMsg(saved as unknown as ServerMessage, currentUserId));
        })
        .catch((err) => {
          console.warn("messages.send failed:", err);
          setMessages((prev) => prev.filter((m) => m.id !== tempId));
          toastError(err, "Couldn't send that message");
        });
    },
    [activeConvId, composerChannel, currentUserId, reconcileTemp],
  );

  // Re-dispatches an already-persisted (but failed) SMS by messageId — the
  // Retry button in MessageBubble for a "failed" message.
  const retrySMS = useCallback(
    (messageId: string) => {
      const target = messages.find((m) => m.id === messageId);
      if (!target) return;
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, status: "sent" } : m)));
      trpc.sms.send
        .mutate({ conversationId: activeConvId, messageId, body: target.text })
        .catch((err) => {
          console.warn("sms retry failed:", err);
          setMessages((prev) =>
            prev.map((m) => (m.id === messageId ? { ...m, status: "failed" } : m)),
          );
          toastError(err, "Retry failed — still couldn't send that message");
        });
    },
    [activeConvId, messages],
  );

  const reactToMessage = useCallback((messageId: string, emoji: string, remove = false) => {
    trpc.messages.react.mutate({ messageId, emoji, remove }).catch((err) => {
      console.warn("messages.react failed:", err);
    });
  }, []);

  // No messages.delete mutation exists on the backend yet (see
  // messages/router.ts) - documented simplification for this frontend-only
  // phase (task item 9's long-press "Delete" action): removes the bubble
  // from local state only, so it comes back on refresh until a real delete
  // endpoint exists.
  const deleteMessageLocally = useCallback((messageId: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== messageId));
  }, []);

  // Wraps the plain state setter with the tRPC persistence call (task 9):
  // optimistic UI update happens immediately via setConvChannelState, and the
  // mutation broadcasts conversation:channel-changed so other participants'
  // onChannelChanged listener above shows the divider live.
  const setConvChannel = useCallback(
    (c: Channel) => {
      setConvChannelState(c);
      trpc.conversations.updateChannel
        .mutate({ conversationId: activeConvId, channel: toBackendChannel(c) })
        .catch((err) => {
          console.warn("conversations.updateChannel failed:", err);
        });
    },
    [activeConvId],
  );

  const selectConversation = (c: Conversation) => {
    setActiveConvId(c.id);
    setConvChannelState(c.defaultChannel);
    setComposerChannel(c.defaultChannel);
  };

  return {
    activeConvId,
    activeConv,
    isExternal,
    convChannel,
    setConvChannel,
    composerChannel,
    setComposerChannel,
    effectiveConvChannel,
    draft,
    setDraft,
    selectConversation,
    messages,
    loading,
    hasMore,
    loadOlderMessages,
    sendMessage,
    reactToMessage,
    deleteMessageLocally,
    retrySMS,
  };
}
