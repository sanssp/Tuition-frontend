import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from "react";
import { CheckCircle2, AlertTriangle, XCircle, Info, X, Trash2 } from "lucide-react";

const FeedbackContext = createContext(null);

export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const confirmResolverRef = useRef(null);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = "info", duration = 3200) => {
      if (!message) return;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => dismissToast(id), duration);
      }
    },
    [dismissToast]
  );

  const toast = useRef({
    success: (msg, dur) => showToast(msg, "success", dur),
    error: (msg, dur) => showToast(msg, "error", dur),
    warning: (msg, dur) => showToast(msg, "warning", dur),
    info: (msg, dur) => showToast(msg, "info", dur),
  });
  // Keep closure fresh if showToast ever changes
  toast.current = {
    success: (msg, dur) => showToast(msg, "success", dur),
    error: (msg, dur) => showToast(msg, "error", dur),
    warning: (msg, dur) => showToast(msg, "warning", dur),
    info: (msg, dur) => showToast(msg, "info", dur),
  };

  const confirm = useCallback(
    ({
      title = "Are you sure?",
      message = "This action cannot be undone.",
      confirmText = "Confirm",
      cancelText = "Cancel",
      variant = "danger",
    } = {}) => {
      return new Promise((resolve) => {
        confirmResolverRef.current = resolve;
        setConfirmState({ title, message, confirmText, cancelText, variant });
      });
    },
    []
  );

  const handleConfirmClose = useCallback((result) => {
    setConfirmState(null);
    if (confirmResolverRef.current) {
      confirmResolverRef.current(result);
      confirmResolverRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!confirmState) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") handleConfirmClose(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [confirmState, handleConfirmClose]);

  const toastStyles = {
    success: {
      icon: CheckCircle2,
      iconClass: "text-emerald-500 bg-emerald-500/15 border-emerald-500/25",
      borderClass: "border-emerald-500/30",
    },
    error: {
      icon: XCircle,
      iconClass: "text-rose-500 bg-rose-500/15 border-rose-500/25",
      borderClass: "border-rose-500/30",
    },
    warning: {
      icon: AlertTriangle,
      iconClass: "text-amber-500 bg-amber-500/15 border-amber-500/25",
      borderClass: "border-amber-500/30",
    },
    info: {
      icon: Info,
      iconClass: "text-blue-500 bg-blue-500/15 border-blue-500/25",
      borderClass: "border-blue-500/30",
    },
  };

  return (
    <FeedbackContext.Provider value={{ toast: toast.current, confirm }}>
      {children}

      {/* Global Floating Toast Stack */}
      {toasts.length > 0 && (
        <div
          className="fixed top-4 left-4 right-4 sm:left-auto sm:right-6 sm:w-96 z-[200] flex flex-col gap-2 pointer-events-none"
          style={{ marginTop: "env(safe-area-inset-top, 0px)" }}
        >
          {toasts.map((item) => {
            const style = toastStyles[item.type] || toastStyles.info;
            const Icon = style.icon;
            return (
              <div
                key={item.id}
                onClick={() => dismissToast(item.id)}
                className={`pointer-events-auto flex items-center gap-3 px-3.5 py-3 rounded-2xl bg-white/95 dark:bg-[#151924]/95 backdrop-blur-xl border ${style.borderClass} shadow-2xl shadow-black/25 cursor-pointer animate-in fade-in slide-in-from-top-3 duration-200`}
              >
                <div
                  className={`w-8 h-8 rounded-xl border flex items-center justify-center flex-shrink-0 ${style.iconClass}`}
                >
                  <Icon className="w-4 h-4 stroke-[2.3]" />
                </div>
                <p className="flex-1 text-xs sm:text-sm font-bold text-zinc-900 dark:text-white leading-snug">
                  {item.message}
                </p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    dismissToast(item.id);
                  }}
                  className="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-white"
                  aria-label="Dismiss"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Global Confirmation Bottom Sheet (Mobile) / Modal (Desktop) */}
      {confirmState && (
        <div className="fixed inset-0 z-[210] flex items-end sm:items-center justify-center">
          <div
            className="absolute inset-0 bg-black/65 backdrop-blur-sm animate-in fade-in duration-150"
            onClick={() => handleConfirmClose(false)}
          />
          <div
            className="relative w-full sm:max-w-sm bg-white dark:bg-[#121622] rounded-t-3xl sm:rounded-2xl border-t sm:border border-zinc-200 dark:border-zinc-800 shadow-2xl p-5 space-y-4 animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200"
            style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))" }}
          >
            <div className="sm:hidden flex justify-center -mt-2 pb-1">
              <div className="w-10 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700" />
            </div>

            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 border ${
                  confirmState.variant === "danger"
                    ? "bg-red-500/15 text-red-500 border-red-500/25"
                    : "bg-amber-500/15 text-amber-500 border-amber-500/25"
                }`}
              >
                {confirmState.variant === "danger" ? (
                  <Trash2 className="w-5 h-5" />
                ) : (
                  <AlertTriangle className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-heading font-extrabold text-zinc-900 dark:text-white leading-tight">
                  {confirmState.title}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                  {confirmState.message}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => handleConfirmClose(false)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-xs sm:text-sm font-bold active:scale-[0.98] transition-all cursor-pointer"
              >
                {confirmState.cancelText}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmClose(true)}
                className={`flex-1 py-2.5 px-4 rounded-xl text-white text-xs sm:text-sm font-bold shadow-lg active:scale-[0.98] transition-all cursor-pointer ${
                  confirmState.variant === "danger"
                    ? "bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 shadow-red-600/25"
                    : "bg-gradient-to-r from-amber-500 to-orange-500 shadow-amber-500/25"
                }`}
              >
                {confirmState.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </FeedbackContext.Provider>
  );
}

export function useFeedback() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) {
    throw new Error("useFeedback must be used within a FeedbackProvider");
  }
  return ctx;
}
