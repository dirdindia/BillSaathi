import { useEffect, useState, useRef } from "react";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  HelpCircle,
  X,
  Sparkles,
  ShieldCheck,
  AlertOctagon,
  Pause,
} from "lucide-react";

/**
 * Individual Toast Notification with Mouse Hover Pause & Resume
 */
function ToastItem({ toast, onClose }) {
  const [isPaused, setIsPaused] = useState(false);
  const remainingTimeRef = useRef(toast.duration || 4500);
  const startTimeRef = useRef(Date.now());
  const timerIdRef = useRef(null);

  // Start or resume countdown timer
  const startTimer = (duration) => {
    if (duration <= 0) return;
    startTimeRef.current = Date.now();
    timerIdRef.current = setTimeout(() => {
      onClose(toast.id);
    }, duration);
  };

  useEffect(() => {
    startTimer(remainingTimeRef.current);
    return () => {
      if (timerIdRef.current) {
        clearTimeout(timerIdRef.current);
      }
    };
  }, []);

  // When mouse enters toast: STOP / PAUSE timer & progress bar
  const handleMouseEnter = () => {
    if (timerIdRef.current) {
      clearTimeout(timerIdRef.current);
      timerIdRef.current = null;
    }
    const elapsed = Date.now() - startTimeRef.current;
    remainingTimeRef.current = Math.max(0, remainingTimeRef.current - elapsed);
    setIsPaused(true);
  };

  // When mouse leaves toast: RESUME timer & progress bar
  const handleMouseLeave = () => {
    setIsPaused(false);
    if (remainingTimeRef.current > 0) {
      startTimer(remainingTimeRef.current);
    } else {
      onClose(toast.id);
    }
  };

  const isSuccess = toast.type === "success";
  const isError = toast.type === "error";
  const isWarning = toast.type === "warning";

  // Dynamic colors and icons
  let borderColor = "border-emerald-500/40 dark:border-emerald-500/30";
  let iconBg =
    "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
  let titleColor = "text-emerald-950 dark:text-emerald-200";
  let progressColor = "bg-emerald-500";
  let IconComponent = CheckCircle2;

  if (isError) {
    borderColor = "border-rose-500/40 dark:border-rose-500/30";
    iconBg =
      "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20";
    titleColor = "text-rose-950 dark:text-rose-200";
    progressColor = "bg-rose-500";
    IconComponent = XCircle;
  } else if (isWarning) {
    borderColor = "border-amber-500/40 dark:border-amber-500/30";
    iconBg =
      "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20";
    titleColor = "text-amber-950 dark:text-amber-200";
    progressColor = "bg-amber-500";
    IconComponent = AlertTriangle;
  }

  return (
    <div
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`pointer-events-auto relative overflow-hidden rounded-2xl border ${borderColor} bg-white/95 p-4 sm:p-4.5 shadow-2xl backdrop-blur-2xl dark:bg-slate-900/95 transition-all duration-300 animate-pop group hover:scale-[1.01]`}
    >
      <div className="flex items-start gap-3.5">
        {/* Type Icon */}
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${iconBg} shadow-sm transition-transform group-hover:scale-105`}
        >
          <IconComponent className="h-5 w-5" />
        </div>

        {/* Content */}
        <div className="flex-1 pr-2 pt-0.5">
          <div className="flex items-center gap-1.5">
            <h4
              className={`font-heading text-sm font-bold tracking-tight ${titleColor}`}
            >
              {toast.title}
            </h4>

            {isSuccess && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-1.5 py-0.2 text-[9px] font-black uppercase text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                Verified
              </span>
            )}

            {/* Visual paused indicator when hovering */}
            {isPaused && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 px-1.5 py-0.2 text-[9px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300 animate-fade-in">
                <Pause className="h-2.5 w-2.5 fill-current" /> Paused
              </span>
            )}
          </div>

          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {toast.message}
          </p>
        </div>

        {/* Dismiss Button */}
        <button
          onClick={() => onClose(toast.id)}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition"
          aria-label="Dismiss alert"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Auto-Dismiss Progress Bar Line (Pauses on hover via CSS animationPlayState) */}
      {toast.duration > 0 && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-100 dark:bg-white/5">
          <div
            className={`h-full ${progressColor}`}
            style={{
              animation: `shrinkWidth ${toast.duration}ms linear forwards`,
              animationPlayState: isPaused ? "paused" : "running",
            }}
          />
        </div>
      )}
    </div>
  );
}

export default function CustomAlert({
  toasts = [],
  onCloseToast,
  confirmState = { isOpen: false },
  onConfirmAction,
}) {
  // Listen for ESC key to dismiss confirm modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && confirmState?.isOpen) {
        onConfirmAction(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [confirmState, onConfirmAction]);

  return (
    <>
      {/* =========================================================================
          1. FLOATING TOASTS NOTIFICATIONS (TOP-RIGHT / TOP-CENTER)
      ========================================================================= */}
      <div className="fixed top-5 right-4 sm:right-6 z-[9999] flex flex-col gap-3 max-w-sm sm:max-w-md w-full pointer-events-none">
        {toasts.map((toast) => (
          <ToastItem
            key={toast.id}
            toast={toast}
            onClose={onCloseToast}
          />
        ))}
      </div>

      {/* =========================================================================
          2. INTERACTIVE CONFIRMATION MODAL (CONFIRM DIALOG)
      ========================================================================= */}
      {confirmState?.isOpen && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 backdrop-blur-md bg-black/60 animate-pop">
          {/* Backdrop Click Closes / Cancels */}
          <div
            className="absolute inset-0"
            onClick={() => onConfirmAction(false)}
          />

          <div className="relative w-full max-w-md rounded-3xl border border-slate-200/90 bg-white p-7 shadow-2xl dark:border-white/15 dark:bg-slate-900 z-10 text-center">
            {/* Top Close Button */}
            <button
              onClick={() => onConfirmAction(false)}
              className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 transition"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Icon Banner */}
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 shadow-lg shadow-amber-500/10 mb-4">
              {confirmState.type === "danger" ? (
                <AlertOctagon className="h-7 w-7 text-rose-500" />
              ) : confirmState.type === "warning" ? (
                <AlertTriangle className="h-7 w-7 text-amber-500" />
              ) : (
                <HelpCircle className="h-7 w-7 text-brand-500" />
              )}
            </div>

            {/* Title & Message */}
            <h3 className="font-heading text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              {confirmState.title || "Confirm Action"}
            </h3>
            <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-sm mx-auto">
              {confirmState.message || "Are you sure you want to proceed?"}
            </p>

            {/* Action Buttons */}
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onConfirmAction(false)}
                className="btn-outline flex-1 !py-3 text-xs font-bold justify-center"
              >
                {confirmState.cancelText || "Cancel"}
              </button>

              <button
                type="button"
                onClick={() => onConfirmAction(true)}
                className={`flex-1 !py-3 text-xs font-bold justify-center shadow-lg transition-transform hover:scale-105 ${
                  confirmState.type === "danger"
                    ? "btn bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/30"
                    : "btn-primary"
                }`}
              >
                {confirmState.confirmText || "Yes, Continue"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global CSS keyframe for progress bar */}
      <style>{`
        @keyframes shrinkWidth {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>
    </>
  );
}
