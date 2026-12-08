import { cx } from "@/lib/format";
import { TrendingDown, TrendingUp } from "lucide-react";
import type { ReactNode } from "react";

export function StatCard({
  label,
  value,
  delta,
  deltaTone = "up",
  hint,
  icon,
  accent = "#3b82f6",
  className,
}: {
  label: string;
  value: ReactNode;
  delta?: string;
  deltaTone?: "up" | "down" | "flat";
  hint?: string;
  icon: ReactNode;
  accent?: string;
  className?: string;
}) {
  return (
    <div className={cx("card rise p-4", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#7c8aa0]">
          {label}
        </div>
        <div
          className="grid h-8 w-8 place-items-center rounded-lg"
          style={{ background: `${accent}12`, color: accent }}
        >
          {icon}
        </div>
      </div>
      <div className="mt-2.5 flex items-end gap-2">
        <div className="tabular text-[26px] font-semibold leading-8 tracking-[-0.03em] text-ink">
          {value}
        </div>
        {delta && (
          <span
            className={cx(
              "mb-1 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold",
              deltaTone === "up"
                ? "bg-[#ecfdf5] text-[#047857]"
                : deltaTone === "down"
                  ? "bg-[#fef2f2] text-[#b91c1c]"
                  : "bg-[#f8fafc] text-[#64748b]",
            )}
          >
            {deltaTone === "up" ? (
              <TrendingUp size={11} />
            ) : deltaTone === "down" ? (
              <TrendingDown size={11} />
            ) : null}
            {delta}
          </span>
        )}
      </div>
      {hint && <div className="mt-1 text-[11.5px] text-muted">{hint}</div>}
    </div>
  );
}
