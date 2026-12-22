import React, { useEffect, useRef, useState } from "react";
import { ChevronRight, Check } from "lucide-react";

const VARIANT_STYLES = {
  emerald: {
    track:
      "bg-emerald-600/15 dark:bg-emerald-500/15 border-emerald-500/35",
    fill: "from-emerald-600 to-teal-500",
    label: "text-emerald-700 dark:text-emerald-300",
    thumb:
      "from-emerald-500 to-emerald-600 shadow-emerald-600/35",
  },
  red: {
    track: "bg-red-600/12 dark:bg-red-500/15 border-red-500/35",
    fill: "from-red-600 to-rose-500",
    label: "text-red-700 dark:text-red-200",
    thumb: "from-red-500 to-rose-600 shadow-red-600/35",
  },
};

export function SwipeToConfirm({
  label = "Slide to Confirm",
  loadingLabel = "Saving...",
  confirmedLabel = "Confirmed!",
  variant = "emerald",
  formId,
  disabled = false,
  isLoading = false,
  onConfirm,
}) {
  const styles = VARIANT_STYLES[variant] || VARIANT_STYLES.emerald;
  const trackRef = useRef(null);
  const startXRef = useRef(0);
  const prevLoadingRef = useRef(isLoading);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    if (prevLoadingRef.current && !isLoading && confirmed) {
      setConfirmed(false);
      setDragX(0);
    }
    prevLoadingRef.current = isLoading;
  }, [isLoading, confirmed]);

  const THUMB_SIZE = 44;
  const PADDING = 4;

  const getMaxDrag = () => {
    if (!trackRef.current) return 200;
    return Math.max(40, trackRef.current.clientWidth - THUMB_SIZE - PADDING * 2);
  };

  const reset = () => {
    setDragX(0);
    setConfirmed(false);
  };

  const triggerConfirm = () => {
    const targetForm = formId
      ? document.getElementById(formId)
      : trackRef.current?.closest("form");

    if (typeof onConfirm === "function") {
      setConfirmed(true);
      const res = onConfirm();
      if (res === false) {
        reset();
      }
      return;
    }

    if (targetForm) {
      if (!targetForm.checkValidity()) {
        reset();
        targetForm.reportValidity();
        return;
      }
      setConfirmed(true);
      if (typeof targetForm.requestSubmit === "function") {
        targetForm.requestSubmit();
      } else {
        targetForm.dispatchEvent(
          new Event("submit", { cancelable: true, bubbles: true }),
        );
      }
    }
  };

  const handleStart = (clientX) => {
    if (disabled || isLoading || confirmed) return;
    setIsDragging(true);
    startXRef.current = clientX - dragX;
  };

  const handleMove = (clientX) => {
    if (!isDragging || disabled || isLoading || confirmed) return;
    const max = getMaxDrag();
    const next = Math.max(0, Math.min(max, clientX - startXRef.current));
    setDragX(next);
  };

  const handleEnd = () => {
    if (!isDragging) return;
    setIsDragging(false);
    const max = getMaxDrag();
    if (dragX >= max * 0.72) {
      setDragX(max);
      triggerConfirm();
    } else {
      setDragX(0);
    }
  };

  const progress = trackRef.current
    ? Math.min(1, dragX / Math.max(1, getMaxDrag()))
    : 0;

  return (
    <div
      ref={trackRef}
      onMouseMove={(e) => handleMove(e.clientX)}
      onMouseUp={handleEnd}
      onMouseLeave={handleEnd}
      onTouchMove={(e) => handleMove(e.touches[0].clientX)}
      onTouchEnd={handleEnd}
      className={`relative h-[52px] flex-1 rounded-2xl border overflow-hidden select-none touch-none flex items-center justify-center ${styles.track} ${
        disabled || isLoading ? "opacity-55 pointer-events-none" : ""
      }`}
    >
      {/* Dynamic Progress Fill */}
      <div
        className={`absolute inset-y-0 left-0 bg-gradient-to-r pointer-events-none ${styles.fill}`}
        style={{
          width: `${dragX + THUMB_SIZE + PADDING * 2}px`,
          opacity: 0.16 + progress * 0.84,
          transition: isDragging
            ? "none"
            : "width 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease",
        }}
      />

      {/* Label */}
      <span
        className={`relative z-10 text-xs sm:text-sm font-heading font-extrabold tracking-tight pointer-events-none pl-10 pr-3 truncate ${styles.label}`}
        style={{
          opacity: confirmed ? 1 : Math.max(0.25, 1 - progress * 1.25),
        }}
      >
        {isLoading ? loadingLabel : confirmed ? confirmedLabel : label}
      </span>

      {/* Draggable Thumb */}
      <button
        type="button"
        disabled={disabled || isLoading}
        onMouseDown={(e) => handleStart(e.clientX)}
        onTouchStart={(e) => handleStart(e.touches[0].clientX)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (disabled || isLoading || confirmed) return;
            setDragX(getMaxDrag());
            triggerConfirm();
          }
        }}
        onClick={(e) => {
          e.preventDefault();
        }}
        aria-label={`${label} (drag right or press Enter)`}
        style={{
          transform: `translateX(${dragX}px)`,
          transition: isDragging
            ? "none"
            : "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className={`absolute left-1 top-1 w-11 h-11 rounded-xl bg-gradient-to-br text-white shadow-lg flex items-center justify-center cursor-grab active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-red-500 z-20 ${styles.thumb}`}
      >
        {confirmed || isLoading ? (
          <Check className="w-5 h-5 stroke-[2.8]" />
        ) : (
          <ChevronRight className="w-5 h-5 stroke-[2.8]" />
        )}
      </button>
    </div>
  );
}
