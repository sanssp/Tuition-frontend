import React, { useState, useEffect } from "react";
import { BellRing, X } from "lucide-react";
import { getNotificationPermission, requestForToken } from "../../firebase";
import { useFeedback } from "../../context/FeedbackContext";
import api from "../../lib/api";

const DISMISS_KEY = "setupclass_notif_prompt_dismissed";

export function NotificationPermissionPrompt({ role = "tutor" }) {
  const { toast } = useFeedback();
  const [visible, setVisible] = useState(false);
  const [isEnabling, setIsEnabling] = useState(false);

  useEffect(() => {
    const permission = getNotificationPermission();
    let dismissed = false;
    try {
      dismissed = sessionStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      // ignore storage errors
    }

    if (permission === "default" && !dismissed) {
      const timer = setTimeout(() => setVisible(true), 1200);
      return () => clearTimeout(timer);
    }
  }, []);

  if (!visible) return null;

  const handleDismiss = () => {
    setVisible(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
  };

  const handleEnable = async () => {
    setIsEnabling(true);
    try {
      const token = await requestForToken({ askPermission: true });
      const perm = getNotificationPermission();
      if (perm === "granted") {
        if (token) {
          await api.post("/notifications/token", { token, role }).catch(() => null);
        }
        toast.success("Notifications enabled!");
        setVisible(false);
      } else if (perm === "denied") {
        toast.warning("Notifications blocked. Enable them in browser/app settings.");
        handleDismiss();
      } else {
        handleDismiss();
      }
    } catch {
      toast.error("Could not enable notifications right now.");
    } finally {
      setIsEnabling(false);
    }
  };

  return (
    <div
      className="fixed left-4 right-4 sm:left-auto sm:right-6 sm:w-96 z-[95] animate-in fade-in slide-in-from-bottom-4 duration-250"
      style={{ bottom: "calc(5.25rem + env(safe-area-inset-bottom, 0px))" }}
    >
      <div className="p-4 rounded-3xl bg-white/98 dark:bg-[#141824]/98 backdrop-blur-2xl border border-red-500/30 shadow-[0_18px_45px_rgba(0,0,0,0.32)] flex items-start gap-3">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-red-500 to-rose-600 text-white flex items-center justify-center flex-shrink-0 shadow-md shadow-red-600/30">
          <BellRing className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white leading-tight">
              Turn on Class Alerts
            </h4>
            <button
              type="button"
              onClick={handleDismiss}
              className="p-1 -mt-1 -mr-1 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-white"
              aria-label="Dismiss notification prompt"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-snug">
            Get 15-minute class reminders and fee updates right on your phone.
          </p>
          <div className="flex items-center gap-2 mt-3">
            <button
              type="button"
              onClick={handleEnable}
              disabled={isEnabling}
              className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-bold shadow-md shadow-red-600/25 active:scale-95 transition-all disabled:opacity-60 cursor-pointer"
            >
              {isEnabling ? "Enabling..." : "Enable Alerts"}
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer"
            >
              Not now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
