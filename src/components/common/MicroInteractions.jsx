import React, { useEffect, useRef, useState } from "react";

/**
 * Lightweight app-wide micro-interactions:
 * 1. Top hairline scroll progress indicator (2px crimson-to-amber bar)
 * 2. Subtle GPU-composited tap ripple on buttons & clickable pills
 *
 * Mount once at the root of App.jsx. Zero layout shift & respects prefers-reduced-motion.
 */
export function MicroInteractions() {
  const [progress, setProgress] = useState(0);
  const [showBar, setShowBar] = useState(false);
  const rafRef = useRef(0);

  useEffect(() => {
    const updateScroll = () => {
      rafRef.current = 0;
      const scrollTop =
        window.scrollY || document.documentElement.scrollTop || 0;
      const docHeight =
        document.documentElement.scrollHeight -
        document.documentElement.clientHeight;
      if (docHeight <= 24) {
        setShowBar(false);
        setProgress(0);
        return;
      }
      const pct = Math.min(1, Math.max(0, scrollTop / docHeight));
      setShowBar(scrollTop > 12);
      setProgress(pct);
    };

    const onScroll = () => {
      if (!rafRef.current) {
        rafRef.current = window.requestAnimationFrame(updateScroll);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    updateScroll();

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    const prefersReduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (prefersReduced) return;

    const onPointerDown = (e) => {
      // Ignore right clicks or multi-touch drags
      if (e.button !== 0 && e.pointerType === "mouse") return;
      const target = e.target?.closest?.("button, [role='button']");
      if (!target || target.disabled) return;
      // Skip SwipeToConfirm drag thumbs/tracks so dragging stays super clean
      if (target.dataset?.noRipple || target.closest("[data-swipe-track]")) {
        return;
      }

      const dot = document.createElement("span");
      dot.className = "tap-ripple-dot";
      dot.style.left = `${e.clientX}px`;
      dot.style.top = `${e.clientY}px`;
      document.body.appendChild(dot);

      window.setTimeout(() => {
        dot.remove();
      }, 500);
    };

    document.addEventListener("pointerdown", onPointerDown, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="scroll-progress-bar"
      style={{
        transform: `scaleX(${progress})`,
        opacity: showBar ? 1 : 0,
      }}
    />
  );
}
