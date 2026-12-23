import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, MessageCircle, QrCode, Copy, Check, ExternalLink } from "lucide-react";
import { MessageLanguagePicker } from "./MessageLanguagePicker";
import { getSavedMessageLang } from "../../lib/messageTemplates";
import { buildUpiQrUrl } from "../../lib/upi";

export function WhatsAppShareSheet({
  isOpen,
  onClose,
  title = "Send on WhatsApp",
  subtitle = "",
  phone = "",
  upiId = "",
  upiLink = "",
  buildMessage,
  initialLang,
}) {
  const [lang, setLang] = useState(() => initialLang || getSavedMessageLang());
  const [text, setText] = useState("");
  const [copiedUpi, setCopiedUpi] = useState(false);
  const qrUrl = upiLink ? buildUpiQrUrl(upiLink, 260) : "";

  useEffect(() => {
    if (!isOpen) return;
    const currentLang = getSavedMessageLang();
    setLang(currentLang);
    if (typeof buildMessage === "function") {
      setText(buildMessage(currentLang));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const handleLangChange = (nextLang) => {
    setLang(nextLang);
    if (typeof buildMessage === "function") {
      setText(buildMessage(nextLang));
    }
  };

  if (!isOpen) return null;

  const digits = String(phone || "").replace(/\D/g, "");
  const waPhone = digits.length === 10 ? `91${digits}` : digits;
  const waUrl = waPhone
    ? `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;

  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150"
        onClick={onClose}
      />
      <div className="relative w-full sm:max-w-md bg-white/88 dark:bg-[#121622]/85 backdrop-blur-2xl rounded-t-3xl sm:rounded-2xl border-t sm:border border-white/70 dark:border-white/[0.14] shadow-[0_-12px_40px_rgba(0,0,0,0.22)] p-5 pb-[calc(4rem+env(safe-area-inset-bottom,0px))] sm:pb-5 space-y-4 sheet-spring">
        <div className="sm:hidden flex justify-center -mt-2 pb-1">
          <div className="w-10 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              WhatsApp Preview
            </span>
            <h3 className="text-lg font-heading font-extrabold text-zinc-900 dark:text-white leading-tight truncate mt-0.5">
              {title}
            </h3>
            {(subtitle || phone) && (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                {subtitle}
                {subtitle && phone ? " • " : ""}
                {phone ? <span className="font-mono font-semibold">{phone}</span> : null}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-white flex items-center justify-center flex-shrink-0 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Language / Script Picker */}
        <div className="space-y-2">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
            Choose Message Style
          </span>
          <MessageLanguagePicker value={lang} onChange={handleLangChange} />
        </div>

        {/* Live Editable Message Preview */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Message Preview (Editable)
            </span>
            <span className="text-[10px] font-semibold text-zinc-400">
              {text.length} chars
            </span>
          </div>
          <textarea
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full rounded-2xl bg-zinc-50 dark:bg-[#0c0f18] border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 leading-relaxed focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 resize-none"
          />
        </div>

        {/* Optional Scannable UPI QR Card */}
        {qrUrl && (
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-emerald-500/[0.06] dark:bg-emerald-500/10 border border-emerald-500/25">
            <img
              src={qrUrl}
              alt="UPI Payment QR"
              className="w-16 h-16 rounded-xl bg-white p-1 border border-zinc-200/80 flex-shrink-0"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                <QrCode className="w-3.5 h-3.5" />
                <span>UPI Scanner Ready</span>
              </div>
              <p className="text-xs font-mono font-bold text-zinc-900 dark:text-white truncate">
                {upiId}
              </p>
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(upiId).catch(() => {});
                    setCopiedUpi(true);
                    setTimeout(() => setCopiedUpi(false), 1800);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-[10px] font-bold text-zinc-700 dark:text-zinc-200 hover:border-emerald-500/40 cursor-pointer"
                >
                  {copiedUpi ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  {copiedUpi ? "Copied" : "Copy UPI"}
                </button>
                <a
                  href={qrUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600/12 border border-emerald-500/25 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600/20"
                >
                  <ExternalLink className="w-3 h-3" />
                  Open QR
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-[52px] px-5 rounded-2xl bg-zinc-100 dark:bg-white/[0.06] border border-zinc-200/80 dark:border-white/[0.09] text-zinc-700 dark:text-zinc-300 font-bold text-sm hover:bg-zinc-200 dark:hover:bg-white/[0.1] active:scale-95 transition-all cursor-pointer shrink-0"
          >
            Cancel
          </button>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              setTimeout(() => {
                if (typeof onClose === "function") onClose();
              }, 250);
            }}
            className="h-[52px] flex-1 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-heading font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 active:scale-[0.98] transition-all"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span className="truncate">Send on WhatsApp →</span>
          </a>
        </div>
      </div>
    </div>,
    document.body
  );
}
