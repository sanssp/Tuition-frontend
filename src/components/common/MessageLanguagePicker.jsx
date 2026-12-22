import React from "react";
import { MESSAGE_LANGS, saveMessageLang } from "../../lib/messageTemplates";

export function MessageLanguagePicker({ value, onChange, compact = false }) {
  const handleSelect = (code) => {
    saveMessageLang(code);
    if (typeof onChange === "function") onChange(code);
  };

  return (
    <div className="notranslate flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
      {MESSAGE_LANGS.map((lang) => {
        const isActive = value === lang.code;
        return (
          <button
            key={lang.code}
            type="button"
            title={lang.desc}
            onClick={() => handleSelect(lang.code)}
            className={`flex-shrink-0 rounded-full border font-bold transition-all active:scale-95 cursor-pointer ${
              compact ? "px-2.5 py-1 text-[10px]" : "px-3 py-1.5 text-[11px]"
            } ${
              isActive
                ? "bg-red-600 text-white border-red-600 shadow-sm shadow-red-600/25"
                : "bg-zinc-100 dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-300 border-zinc-200/80 dark:border-white/[0.09] hover:border-red-500/40"
            }`}
          >
            {lang.label}
          </button>
        );
      })}
    </div>
  );
}
