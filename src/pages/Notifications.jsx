import React from "react";
import { useData } from "../context/DataContext";
import { IndianRupee, Bell, Megaphone, CheckCheck } from "lucide-react";
import { cn, formatRelativeTime } from "../lib/utils";
import { useLanguage } from "../context/LanguageContext";
import api from "../lib/api";

export default function Notifications() {
  const { realNotifications, setRealNotifications } = useData();
  const { t } = useLanguage();
  const unreadCount = (realNotifications || []).filter((n) => !n.isRead).length;

  const handleMarkAsRead = async (id) => {
    setRealNotifications((prev) =>
      (prev || []).map((n) => (n._id === id ? { ...n, isRead: true } : n))
    );
    try {
      await api.put(`/notifications/${id}/read`);
    } catch (error) {
      console.error("Failed to mark as read", error);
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
    } catch (error) {
      console.error("Failed to mark all notifications as read", error);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto pb-28">
      <div className="flex items-center justify-between gap-3">
        <div className="hidden sm:block">
          <h1 className="text-3xl font-heading font-extrabold text-zinc-900 dark:text-white tracking-tight">
            {t("notifications")}
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {t("stayUpdated")}
          </p>
        </div>

        <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-2">
          <span className="sm:hidden text-xs font-bold text-zinc-500 dark:text-zinc-400">
            {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
          </span>
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={unreadCount === 0}
            className={cn(
              "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border transition-all cursor-pointer",
              unreadCount > 0
                ? "bg-red-500/10 text-red-600 dark:text-rose-400 border-red-500/25 hover:bg-red-500/15 active:scale-95"
                : "bg-zinc-100 dark:bg-white/[0.04] text-zinc-400 border-zinc-200/70 dark:border-white/[0.07] cursor-not-allowed opacity-70"
            )}
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>{t("markAllRead")}</span>
          </button>
        </div>
      </div>

      <div className="surface-card rounded-3xl overflow-hidden shadow-md">
        {!realNotifications || realNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-14 px-6">
            <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-3.5 shadow-inner">
              <Bell className="w-6.5 h-6.5 text-red-500 dark:text-rose-400" />
            </div>
            <h3 className="text-base font-heading font-extrabold text-zinc-900 dark:text-white">
              {t("noNotifications")}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xs">
              Fee alerts, class reminders, and announcements will appear here.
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
                    "relative p-4 sm:p-5 flex items-start gap-3.5 transition-colors cursor-pointer",
                    notification.isRead
                      ? "bg-transparent hover:bg-zinc-50/70 dark:hover:bg-white/[0.02]"
                      : "bg-red-50/60 dark:bg-red-500/[0.07] hover:bg-red-50 dark:hover:bg-red-500/[0.1]"
                  )}
                >
                  {!notification.isRead && (
                    <div className="absolute left-0 top-3 bottom-3 w-1 rounded-r-full bg-gradient-to-b from-red-500 to-rose-500 shadow-[0_0_8px_rgba(239,68,68,0.65)]" />
                  )}

                  <div
                    className={cn(
                      "flex-shrink-0 w-10 h-10 rounded-2xl flex items-center justify-center border shadow-sm",
                      isFee
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                        : "bg-red-500/10 text-red-600 dark:text-rose-400 border-red-500/20"
                    )}
                  >
                    {isFee ? (
                      <IndianRupee className="w-4.5 h-4.5 stroke-[2.2]" />
                    ) : (
                      <Megaphone className="w-4.5 h-4.5 stroke-[2.2]" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <p
                        className={cn(
                          "text-sm text-zinc-900 dark:text-zinc-100 leading-snug",
                          notification.isRead ? "font-medium" : "font-heading font-extrabold"
                        )}
                      >
                        {notification.title}
                      </p>
                      <span className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500 whitespace-nowrap flex-shrink-0 mt-0.5">
                        {formatRelativeTime(notification.createdAt || Date.now())}
                      </span>
                    </div>
                    {notification.body && (
                      <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                        {notification.body}
                      </p>
                    )}
                  </div>

                  {!notification.isRead && (
                    <span className="w-2 h-2 rounded-full bg-red-500 ring-4 ring-red-500/20 mt-2 flex-shrink-0" />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
