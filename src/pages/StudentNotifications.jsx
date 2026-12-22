import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Bell, IndianRupee, Megaphone, CheckCheck } from "lucide-react";
import { useData } from "../context/DataContext";
import { cn, formatRelativeTime } from "../lib/utils";
import api from "../lib/api";

export default function StudentNotifications() {
  const navigate = useNavigate();
  const { realNotifications, setRealNotifications } = useData();
  const unreadCount = (realNotifications || []).filter((n) => !n.isRead).length;

  const handleMarkAsRead = async (id) => {
    setRealNotifications((prev) =>
      (prev || []).map((n) => (n._id === id ? { ...n, isRead: true } : n))
    );
    try {
      await api.put(`/notifications/${id}/read`);
    } catch {
      // ignore read errors on student portal
    }
  };

  const handleMarkAllRead = async () => {
    const unread = (realNotifications || []).filter((n) => !n.isRead);
    if (unread.length === 0) return;
    setRealNotifications((prev) => (prev || []).map((n) => ({ ...n, isRead: true })));
    try {
      await Promise.allSettled(
        unread.map((n) => api.put(`/notifications/${n._id}/read`))
      );
    } catch {
      // ignore read errors
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-5 pb-28 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate("/student/dashboard", { replace: true })}
            className="w-9 h-9 rounded-full bg-white/90 dark:bg-[#141824]/90 border border-zinc-200/80 dark:border-white/[0.09] shadow-sm flex items-center justify-center text-zinc-700 dark:text-zinc-200 active:scale-90 transition-all cursor-pointer flex-shrink-0"
            title="Back"
          >
            <ArrowLeft className="w-4.5 h-4.5 stroke-[2.2]" />
          </button>
          <div className="min-w-0">
            <h1 className="text-xl font-heading font-extrabold text-zinc-900 dark:text-white tracking-tight truncate">
              Notifications
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
              {unreadCount > 0 ? `${unreadCount} unread updates` : "All caught up"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleMarkAllRead}
          disabled={unreadCount === 0}
          className={cn(
            "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all flex-shrink-0",
            unreadCount > 0
              ? "bg-red-500/10 text-red-600 dark:text-rose-400 border-red-500/25 active:scale-95 cursor-pointer"
              : "bg-zinc-100 dark:bg-white/[0.04] text-zinc-400 border-zinc-200/70 dark:border-white/[0.07] opacity-60 cursor-not-allowed"
          )}
        >
          <CheckCheck className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Mark all read</span>
        </button>
      </div>

      <div className="surface-card rounded-3xl overflow-hidden shadow-md">
        {!realNotifications || realNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-14 px-6">
            <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-3.5">
              <Bell className="w-6.5 h-6.5 text-red-500 dark:text-rose-400" />
            </div>
            <h3 className="text-base font-heading font-extrabold text-zinc-900 dark:text-white">
              No notifications yet
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xs">
              Class updates, homework alerts, and fee receipts will show up here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-200/80 dark:divide-white/[0.07]">
            {realNotifications.map((notification) => {
              const isFee = notification.type === "fee";
              return (
                <div
                  key={notification._id}
                  onClick={() => !notification.isRead && handleMarkAsRead(notification._id)}
                  className={cn(
                    "relative p-4 flex items-start gap-3 transition-colors cursor-pointer",
                    notification.isRead
                      ? "bg-transparent"
                      : "bg-red-50/60 dark:bg-red-500/[0.07]"
                  )}
                >
                  <div
                    className={cn(
                      "flex-shrink-0 w-10 h-10 rounded-2xl flex items-center justify-center border",
                      isFee
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                        : "bg-red-500/10 text-red-600 dark:text-rose-400 border-red-500/20"
                    )}
                  >
                    {isFee ? <IndianRupee className="w-4.5 h-4.5" /> : <Megaphone className="w-4.5 h-4.5" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={cn("text-sm text-zinc-900 dark:text-white truncate", !notification.isRead && "font-heading font-extrabold")}>
                        {notification.title}
                      </p>
                      <span className="text-[11px] text-zinc-400 whitespace-nowrap flex-shrink-0">
                        {formatRelativeTime(notification.createdAt || Date.now())}
                      </span>
                    </div>
                    {notification.body && (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                        {notification.body}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
