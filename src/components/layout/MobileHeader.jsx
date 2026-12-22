import React from "react";
import { useNavigate } from "react-router-dom";
import { Sun, Moon, Bell } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import { useData } from "../../context/DataContext";
import { LanguageSwitcher } from "../common/LanguageSwitcher";

export function MobileHeaderActions() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { realNotifications } = useData();

  const unreadCount = (realNotifications || []).filter((n) => !n.isRead).length;

  return (
    <div className="flex items-center gap-1.5 flex-shrink-0 ml-2">
      <LanguageSwitcher variant="dropdown" />

      <button
        type="button"
        onClick={toggleTheme}
        className="w-9 h-9 rounded-full bg-white/90 dark:bg-[#141824]/90 border border-zinc-200/80 dark:border-white/[0.09] shadow-sm flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:border-amber-400/40 active:scale-90 transition-all backdrop-blur-md cursor-pointer"
        title="Toggle Theme"
      >
        {theme === "dark" ? (
          <Sun className="w-4 h-4 text-amber-400 stroke-[2.2] drop-shadow-[0_0_6px_rgba(251,191,36,0.55)]" />
        ) : (
          <Moon className="w-4 h-4 text-zinc-700 stroke-[2.2]" />
        )}
      </button>

      <button
        type="button"
        onClick={() => navigate("/notifications")}
        className="relative w-9 h-9 rounded-full bg-white/90 dark:bg-[#141824]/90 border border-zinc-200/80 dark:border-white/[0.09] shadow-sm flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:border-red-500/35 active:scale-90 transition-all backdrop-blur-md cursor-pointer"
        title="Notifications"
      >
        <Bell className="w-4 h-4 stroke-[2.2]" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 inline-flex items-center justify-center min-w-[16px] h-[16px] px-1 text-[9px] font-extrabold text-white bg-red-600 rounded-full border-2 border-white dark:border-[#141824] shadow-sm">
            {unreadCount}
          </span>
        )}
      </button>
    </div>
  );
}
