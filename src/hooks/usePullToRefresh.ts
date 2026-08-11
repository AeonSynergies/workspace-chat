import { useCallback, useRef, useState } from "react";
import type { PointerEvent } from "react";

const PULL_THRESHOLD_PX = 64;
const MAX_PULL_PX = 96;

// Plain-pointer-events pull-to-refresh/pull-to-load-older affordance (task
// item 9 - "no new library"). Gated to pointerType === "touch" so mouse
// drags on desktop never trigger it, regardless of viewport width - this is
// what keeps desktop behavior untouched here rather than a useIsMobile()
// check. Spread `handlers` onto an already-scrollable container (it only
// arms when that container's scrollTop is 0, i.e. already at the top).
export function usePullToRefresh(onRefresh: () => void | Promise<void>) {
  const [pulling, setPulling] = useState(false);
  const [distance, setDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef<number | null>(null);

  const onPointerDown = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== "touch" || refreshing) return;
      if (e.currentTarget.scrollTop > 0) return;
      startY.current = e.clientY;
      setPulling(true);
    },
    [refreshing],
  );

  const onPointerMove = useCallback((e: PointerEvent<HTMLDivElement>) => {
    if (startY.current == null) return;
    const delta = e.clientY - startY.current;
    if (delta <= 0) {
      setDistance(0);
      return;
    }
    setDistance(Math.min(delta, MAX_PULL_PX));
  }, []);

  const onPointerEnd = useCallback(() => {
    if (startY.current == null) return;
    const shouldRefresh = distance >= PULL_THRESHOLD_PX;
    startY.current = null;
    setPulling(false);
    setDistance(0);
    if (shouldRefresh) {
      setRefreshing(true);
      Promise.resolve(onRefresh()).finally(() => setRefreshing(false));
    }
  }, [distance, onRefresh]);

  return {
    pulling,
    refreshing,
    distance,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
    },
  };
}
