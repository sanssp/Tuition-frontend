import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function toLocalDateStr(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatRelativeTime(dateInput) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return "";
  const diffMs = Date.now() - d.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return "Yesterday";
  if (diffDay < 7) return `${diffDay}d ago`;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

const BATCH_ACCENTS = [
  { dot: "bg-red-500", text: "text-red-500 dark:text-rose-400", bg: "bg-red-500/10", border: "border-red-500/25" },
  { dot: "bg-blue-500", text: "text-blue-500 dark:text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/25" },
  { dot: "bg-emerald-500", text: "text-emerald-500 dark:text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/25" },
  { dot: "bg-amber-500", text: "text-amber-500 dark:text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/25" },
  { dot: "bg-purple-500", text: "text-purple-500 dark:text-purple-400", bg: "bg-purple-500/10", border: "border-purple-500/25" },
  { dot: "bg-cyan-500", text: "text-cyan-500 dark:text-cyan-400", bg: "bg-cyan-500/10", border: "border-cyan-500/25" },
];

export function getBatchAccent(name = "") {
  const str = String(name || "General");
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return BATCH_ACCENTS[hash % BATCH_ACCENTS.length];
}
