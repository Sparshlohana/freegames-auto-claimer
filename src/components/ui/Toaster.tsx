import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import { useToast, type ToastVariant } from "@/state/toast";

const icons: Record<ToastVariant, typeof Info> = {
  default: Info,
  success: CheckCircle2,
  error: XCircle,
  info: Info,
};

const accents: Record<ToastVariant, string> = {
  default: "text-muted",
  success: "text-success",
  error: "text-danger",
  info: "text-info",
};

export function Toaster() {
  const { toasts, dismiss } = useToast();

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex w-80 flex-col gap-2.5">
      {toasts.map((toast) => {
        const Icon = icons[toast.variant];
        return (
          <div
            key={toast.id}
            className="animate-fade-in pointer-events-auto flex items-start gap-3 rounded-xl border border-border bg-elevated/95 p-3.5 shadow-2xl backdrop-blur"
          >
            <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", accents[toast.variant])} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-fg">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-muted">{toast.description}</p>
              )}
            </div>
            <button
              onClick={() => dismiss(toast.id)}
              className="text-faint transition-colors hover:text-fg"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
