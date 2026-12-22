import React, { useState, useRef, useEffect } from "react";
import { Globe, Check } from "lucide-react";
import { useLanguage, LANGUAGES } from "../../context/LanguageContext";

export function LanguageSwitcher({ variant = "card", tone = "default" }) {
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (variant === "dropdown") {
    const activeLang = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];
    const buttonClasses =
      tone === "glass"
        ? "inline-flex items-center gap-1 h-9 px-2.5 rounded-full bg-white/15 hover:bg-white/25 dark:bg-white/[0.08] dark:hover:bg-white/[0.14] active:scale-95 text-white transition-all border border-white/20 dark:border-white/15 backdrop-blur-md cursor-pointer"
        : tone === "navbar"
          ? "inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-zinc-200/70 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.1] border border-black/5 dark:border-white/10 text-zinc-700 dark:text-zinc-200 active:scale-95 transition-all cursor-pointer"
          : "inline-flex items-center gap-1 h-9 px-2.5 rounded-full bg-white/90 dark:bg-[#141824]/90 hover:bg-zinc-50 dark:hover:bg-[#1b2030] border border-zinc-200/80 dark:border-white/[0.09] shadow-sm text-zinc-700 dark:text-zinc-100 hover:border-red-500/35 active:scale-95 transition-all backdrop-blur-md cursor-pointer";

    return (
      <div className="relative notranslate flex-shrink-0" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className={buttonClasses}
          title="Change Language"
          aria-haspopup="listbox"
          aria-expanded={open}
        >
          <Globe
            className={`w-3.5 h-3.5 flex-shrink-0 ${
              tone === "glass" ? "text-white" : "text-red-500 dark:text-rose-400"
            }`}
          />
          <span className="text-[11px] font-heading font-bold tracking-wide leading-none">
            {tone === "navbar" ? activeLang.nativeLabel : activeLang.short}
          </span>
        </button>

        {open && (
          <div
            role="listbox"
            className="absolute right-0 mt-2.5 w-48 p-2 rounded-2xl bg-white/98 dark:bg-[#121622]/98 backdrop-blur-2xl border border-zinc-200/90 dark:border-white/10 shadow-[0_18px_42px_rgba(0,0,0,0.22)] dark:shadow-[0_18px_42px_rgba(0,0,0,0.55)] z-[90] origin-top-right animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="px-2.5 pb-1.5 mb-1.5 border-b border-zinc-100 dark:border-white/[0.07] flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 flex items-center gap-1.5">
                <Globe className="w-3 h-3 text-red-500" />
                Language
              </span>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-red-500/10 text-red-500 dark:text-rose-400">
                {activeLang.short}
              </span>
            </div>
            <div className="space-y-1">
              {LANGUAGES.map((lang) => {
                const isActive = language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => {
                      setOpen(false);
                      setLanguage(lang.code);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition-all active:scale-[0.98] cursor-pointer ${
                      isActive
                        ? "bg-gradient-to-r from-red-500/15 to-rose-500/5 text-red-600 dark:text-white border border-red-500/30 shadow-sm shadow-red-500/10"
                        : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] border border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg text-[11px] font-extrabold flex items-center justify-center flex-shrink-0 ${
                          isActive
                            ? "bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-sm shadow-red-600/30"
                            : "bg-zinc-100 dark:bg-white/[0.06] text-zinc-500 dark:text-zinc-400"
                        }`}
                      >
                        {lang.short}
                      </span>
                      <div className="min-w-0">
                        <span className="block text-[13px] font-heading font-extrabold leading-tight">
                          {lang.nativeLabel}
                        </span>
                        <span className="block text-[10px] text-zinc-400 dark:text-zinc-500 leading-tight mt-0.5">
                          {lang.label}
                        </span>
                      </div>
                    </div>
                    {isActive && (
                      <Check className="w-4 h-4 text-red-500 dark:text-rose-400 stroke-[2.8] flex-shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-zinc-100 dark:bg-[#121622] border border-zinc-200/80 dark:border-zinc-800 notranslate">
        {LANGUAGES.map((lang) => {
          const isActive = language === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => setLanguage(lang.code)}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                isActive
                  ? "bg-gradient-to-r from-red-500 to-rose-600 text-white shadow-sm shadow-red-600/25"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
              }`}
              title={lang.label}
            >
              {lang.nativeLabel}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#101420] rounded-[28px] p-5 border border-zinc-200/90 dark:border-zinc-800/90 shadow-sm space-y-3.5">
      <div className="flex items-start gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center border border-red-500/20 shadow-sm flex-shrink-0">
          <Globe className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white leading-tight">
            {t("chooseLanguage")}
          </h3>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-snug">
            {t("languageSubtitle")}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5 notranslate">
        {LANGUAGES.map((lang) => {
          const isActive = language === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => setLanguage(lang.code)}
              className={`relative flex flex-col items-center justify-center py-3 px-2 rounded-2xl border transition-all active:scale-95 cursor-pointer ${
                isActive
                  ? "bg-red-500/10 border-red-500/50 text-red-600 dark:text-rose-400 shadow-sm shadow-red-500/10"
                  : "bg-zinc-50 dark:bg-[#151a26] border-zinc-200/80 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-red-500/30"
              }`}
            >
              {isActive && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center">
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </span>
              )}
              <span className="text-base font-heading font-extrabold leading-tight">
                {lang.nativeLabel}
              </span>
              <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400 mt-0.5">
                {lang.label}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-[10px] font-medium text-zinc-400 dark:text-zinc-500">
        {t("languageSaved")}
      </p>
    </div>
  );
}
