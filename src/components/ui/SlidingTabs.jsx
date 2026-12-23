import React from "react";

export function SlidingTabs({ options, value, onChange, className = "" }) {
  const activeIndex = Math.max(
    0,
    options.findIndex((opt) => opt.value === value)
  );
  const count = Math.max(1, options.length);

  return (
    <div
      className={`relative grid p-1 rounded-2xl bg-zinc-100 dark:bg-[#121622] border border-zinc-200/80 dark:border-white/[0.08] shadow-inner select-none ${className}`}
      style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
      role="tablist"
    >
      {/* Animated Sliding Pill Indicator */}
      <div
        aria-hidden="true"
        className="absolute top-1 bottom-1 rounded-xl bg-white dark:bg-[#1d2334] border border-zinc-200/70 dark:border-white/[0.1] shadow-sm transition-transform duration-300"
        style={{
          width: `calc((100% - 0.5rem) / ${count})`,
          left: "0.25rem",
          transform: `translateX(${activeIndex * 100}%)`,
          transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />

      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(opt.value)}
            className={`relative z-10 py-2 px-1.5 sm:px-3 rounded-xl text-[11px] sm:text-sm font-heading font-extrabold transition-colors duration-200 whitespace-nowrap truncate cursor-pointer ${
              isActive
                ? opt.activeClass || "text-red-600 dark:text-rose-400"
                : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
