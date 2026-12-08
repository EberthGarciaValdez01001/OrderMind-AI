"use client";

import { useStore } from "@/lib/store";
import { CheckCircle2, Info, TriangleAlert, X, XCircle } from "lucide-react";
import type { ReactNode } from "react";

const TONE = {
  success: {
    icon: CheckCircle2,
    color: "#10b981",
    bg: "#ecfdf5",
    border: "#d1fae5",
  },
  error: { icon: XCircle, color: "#ef4444", bg: "#fef2f2", border: "#fecaca" },
  warning: {
    icon: TriangleAlert,
    color: "#f59e0b",
    bg: "#fffbeb",
    border: "#fde68a",
  },
  info: { icon: Info, color: "#3b82f6", bg: "#eff6ff", border: "#dbeafe" },
} as const;

export function Toaster() {
  const { toasts, dismissToast } = useStore();
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-[360px] max-w-[calc(100vw-2.5rem)] flex-col gap-2">
      {toasts.map((toast) => {
        const meta = TONE[toast.tone];
        const Icon = meta.icon;
        return (
          <div
            key={toast.id}
            className="rise pointer-events-auto flex items-start gap-3 rounded-xl border bg-white p-3.5 shadow-pop"
            style={{ borderColor: meta.border }}
          >
            <div
              className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg"
              style={{ background: meta.bg, color: meta.color }}
            >
              <Icon size={15} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-semibold text-ink">{toast.title}</div>
              {toast.description && (
                <div className="mt-0.5 text-[11.5px] leading-4 text-muted">
                  {toast.description}
                </div>
              )}
            </div>
            <button
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss"
              className="text-[#a3aec0] transition-colors hover:text-ink"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function Providers({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
