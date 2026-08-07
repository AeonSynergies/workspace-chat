import { useState, useEffect, useRef, useCallback } from "react";
import { getSocket } from "@/lib/socket";
import { getSession } from "@/lib/auth";

const TYPING_STOP_DEBOUNCE_MS = 2000;

export type UseTypingResult = {
  typingUserIds: string[];
  notifyTyping: () => void;
};

export function useTyping(conversationId: string): UseTypingResult {
  const [typingUserIds, setTypingUserIds] = useState<string[]>([]);
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);
  const currentUserId = getSession()?.user.id ?? null;

  useEffect(() => {
    setTypingUserIds([]);
    const socket = getSocket();
    if (!socket) return;

    const onStart = (payload: { conversationId: string; userId: string }) => {
      if (payload.conversationId !== conversationId) return;
      if (currentUserId && payload.userId === currentUserId) return;
      setTypingUserIds((prev) =>
        prev.includes(payload.userId) ? prev : [...prev, payload.userId],
      );
    };
    const onStop = (payload: { conversationId: string; userId: string }) => {
      if (payload.conversationId !== conversationId) return;
      setTypingUserIds((prev) => prev.filter((id) => id !== payload.userId));
    };

    socket.on("typing:start", onStart);
    socket.on("typing:stop", onStop);
    return () => {
      socket.off("typing:start", onStart);
      socket.off("typing:stop", onStop);
    };
  }, [conversationId, currentUserId]);

  // Announce typing:stop immediately on unmount/conversation switch, rather
  // than leaving the debounce timer to fire it up to 2s late in a
  // conversation the user already navigated away from.
  useEffect(() => {
    return () => {
      if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
      if (isTypingRef.current) {
        getSocket()?.emit("typing:stop", { conversationId });
        isTypingRef.current = false;
      }
    };
  }, [conversationId]);

  const notifyTyping = useCallback(() => {
    const socket = getSocket();
    if (!socket) return;

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      socket.emit("typing:start", { conversationId });
    }

    if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    stopTimerRef.current = setTimeout(() => {
      isTypingRef.current = false;
      socket.emit("typing:stop", { conversationId });
    }, TYPING_STOP_DEBOUNCE_MS);
  }, [conversationId]);

  return { typingUserIds, notifyTyping };
}
