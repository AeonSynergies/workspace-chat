import { useCallback, useState } from "react";

// Stack-based mobile navigation used in place of nested TanStack Router
// routes (see routes/index.tsx's top-of-file comment on why): WorkspaceApp
// is a single flat "/" route with all state living in one component, so a
// tiny in-memory back stack per section (chat/people/files) is the natural
// fit rather than introducing real nested routes for this phase. Each
// section that needs a real multi-screen back stack (currently just chat's
// list -> conversation -> detail flow, task item 3) gets its own
// useMobileNav<T> instance; sections with only a two-level list/detail flow
// (people, files - task item 7) reuse their existing `selected` state
// instead since a depth-1 stack doesn't need this machinery.
export function useMobileNav<T>(initial: T) {
  const [stack, setStack] = useState<T[]>([initial]);

  const push = useCallback((screen: T) => {
    setStack((prev) => [...prev, screen]);
  }, []);

  const pop = useCallback(() => {
    setStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, []);

  const replace = useCallback((screen: T) => {
    setStack((prev) => [...prev.slice(0, -1), screen]);
  }, []);

  // Collapses back to a single-entry stack — used when switching into a
  // section fresh (e.g. BottomNav tapping into "chat" from another tab)
  // rather than preserving whatever depth was left over from last time.
  const reset = useCallback((screen: T) => {
    setStack([screen]);
  }, []);

  return {
    current: stack[stack.length - 1],
    canGoBack: stack.length > 1,
    push,
    pop,
    replace,
    reset,
  };
}
