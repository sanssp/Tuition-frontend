import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Sun, Moon } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { useLanguage } from "../context/LanguageContext";
import { LanguageSwitcher } from "../components/common/LanguageSwitcher";

export default function StudentSettings() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 pb-28 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate("/student/dashboard", { replace: true })}
            className="w-10 h-10 rounded-2xl bg-white dark:bg-[#121622] border border-zinc-200/80 dark:border-zinc-800 shadow-sm flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:text-red-500 active:scale-90 transition-all cursor-pointer flex-shrink-0"
            title={t("back")}
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
          </button>
          <div className="min-w-0">
            <h1 className="text-xl font-heading font-extrabold text-zinc-900 dark:text-white tracking-tight truncate">
              {t("settings")}
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
              {t("comingSoonHint")}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          className="w-10 h-10 rounded-2xl bg-white dark:bg-[#121622] border border-zinc-200/80 dark:border-zinc-800 shadow-sm flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:text-red-500 active:scale-90 transition-all cursor-pointer flex-shrink-0"
          title="Toggle Theme"
        >
          {theme === "dark" ? (
            <Sun className="w-4.5 h-4.5 text-amber-400 stroke-[2] drop-shadow-[0_0_6px_rgba(251,191,36,0.6)]" />
          ) : (
            <Moon className="w-4.5 h-4.5 text-zinc-700 stroke-[2]" />
          )}
        </button>
      </div>

      {/* Language Selector for Students & Parents */}
      <LanguageSwitcher variant="card" />
    </div>
  );
}
