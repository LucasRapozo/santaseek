import { AlertTriangle, CheckCircle2, Info, Sparkles, X } from "lucide-react";

export type ToastVariant = "info" | "success" | "warning" | "hit";

export interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

const VARIANT_STYLES: Record<ToastVariant, string> = {
  info: "border-snow-50/20 bg-pine-900/95 text-snow-50",
  success: "border-emerald-400/40 bg-emerald-950/95 text-emerald-100",
  warning: "border-amber-400/40 bg-amber-950/95 text-amber-100",
  hit: "border-gold-400/60 bg-pine-900/95 text-gold-300 shadow-gold-400/15",
};

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 top-16 z-[70] flex flex-col gap-2 sm:inset-x-auto sm:right-4 sm:w-full sm:max-w-sm"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm shadow-xl transition-all md:backdrop-blur-md ${VARIANT_STYLES[toast.variant]}`}
        >
          <span className="mt-0.5 shrink-0">
            {toast.variant === "hit" && (
              <Sparkles className="h-4 w-4 text-gold-400" />
            )}
            {toast.variant === "success" && (
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            )}
            {toast.variant === "warning" && (
              <AlertTriangle className="h-4 w-4 text-amber-400" />
            )}
            {toast.variant === "info" && (
              <Info className="h-4 w-4 text-sky-300" />
            )}
          </span>
          <p className="flex-1 leading-snug font-medium">{toast.message}</p>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="rounded p-0.5 opacity-60 transition hover:bg-white/10 hover:opacity-100"
            aria-label="Close"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
