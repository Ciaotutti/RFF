import { useRef, useState, useCallback, useEffect } from "react";
import { Loader2 } from "lucide-react";

const PULL_THRESHOLD = 80;
const MAX_PULL = 120;
const RESISTANCE = 0.4;

interface PullToRefreshProps {
  onRefresh: () => Promise<void>;
  children: React.ReactNode;
}

function findScrollableAncestor(el: HTMLElement | null): HTMLElement | null {
  let current = el;
  while (current && current !== document.documentElement) {
    const style = window.getComputedStyle(current);
    const overflowY = style.overflowY;
    if (
      (overflowY === "auto" || overflowY === "scroll") &&
      current.scrollHeight > current.clientHeight
    ) {
      return current;
    }
    current = current.parentElement;
  }
  return null;
}

function isScrolledToTop(target: HTMLElement): boolean {
  const scrollable = findScrollableAncestor(target);
  if (scrollable) {
    return scrollable.scrollTop <= 0;
  }
  return window.scrollY <= 0;
}

export default function PullToRefresh({ onRefresh, children }: PullToRefreshProps) {
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const touchStartY = useRef(0);
  const touchTargetRef = useRef<HTMLElement | null>(null);
  const isPulling = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleTouchStart = useCallback((e: TouchEvent) => {
    if (isRefreshing) return;
    const target = e.target as HTMLElement;
    if (!isScrolledToTop(target)) return;
    touchStartY.current = e.touches[0].clientY;
    touchTargetRef.current = target;
    isPulling.current = true;
  }, [isRefreshing]);

  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (!isPulling.current || isRefreshing) return;

    const target = touchTargetRef.current;
    if (!target || !isScrolledToTop(target)) {
      isPulling.current = false;
      setPullDistance(0);
      return;
    }

    const currentY = e.touches[0].clientY;
    const diff = currentY - touchStartY.current;

    if (diff < 0) {
      isPulling.current = false;
      setPullDistance(0);
      return;
    }

    const distance = Math.min(diff * RESISTANCE, MAX_PULL);
    setPullDistance(distance);

    if (distance > 0) {
      e.preventDefault();
    }
  }, [isRefreshing]);

  const handleTouchEnd = useCallback(async () => {
    if (!isPulling.current || isRefreshing) return;
    isPulling.current = false;
    touchTargetRef.current = null;

    if (pullDistance >= PULL_THRESHOLD) {
      setIsRefreshing(true);
      setPullDistance(PULL_THRESHOLD);

      try {
        await onRefresh();
      } finally {
        setIsRefreshing(false);
        setPullDistance(0);
      }
    } else {
      setPullDistance(0);
    }
  }, [pullDistance, isRefreshing, onRefresh]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleTouchCancel = () => {
      isPulling.current = false;
      touchTargetRef.current = null;
      setPullDistance(0);
    };

    container.addEventListener("touchstart", handleTouchStart, { passive: true });
    container.addEventListener("touchmove", handleTouchMove, { passive: false });
    container.addEventListener("touchend", handleTouchEnd, { passive: true });
    container.addEventListener("touchcancel", handleTouchCancel, { passive: true });

    return () => {
      container.removeEventListener("touchstart", handleTouchStart);
      container.removeEventListener("touchmove", handleTouchMove);
      container.removeEventListener("touchend", handleTouchEnd);
      container.removeEventListener("touchcancel", handleTouchCancel);
    };
  }, [handleTouchStart, handleTouchMove, handleTouchEnd]);

  const isTriggered = pullDistance >= PULL_THRESHOLD;

  return (
    <div ref={containerRef} data-testid="pull-to-refresh-container">
      <div
        className="flex items-center justify-center overflow-hidden transition-[height] duration-200 ease-out"
        style={{
          height: pullDistance > 0 || isRefreshing ? `${Math.max(pullDistance, isRefreshing ? PULL_THRESHOLD : 0)}px` : "0px",
          transition: isPulling.current ? "none" : undefined,
        }}
        data-testid="pull-to-refresh-indicator"
      >
        <div
          className={`transition-transform duration-200 ${isTriggered || isRefreshing ? "text-primary" : "text-muted-foreground"}`}
          style={{
            transform: `rotate(${isRefreshing ? 0 : Math.min((pullDistance / PULL_THRESHOLD) * 180, 180)}deg)`,
          }}
        >
          <Loader2
            className={`h-6 w-6 ${isRefreshing ? "animate-spin" : ""}`}
          />
        </div>
      </div>
      {children}
    </div>
  );
}
