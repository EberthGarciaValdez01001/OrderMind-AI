"use client";

import { cx as cn } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";
import { STATUS_META, type Tone } from "@/lib/ui";
import { X } from "lucide-react";
import {
  useEffect,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

/* ------------------------------------------------------------------ button */

type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger"
  | "success"
  | "soft";

export function Button({
  variant = "secondary",
  size = "md",
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: "sm" | "md";
}) {
  const variants: Record<ButtonVariant, string> = {
    primary:
      "bg-primary text-white border border-primary hover:bg-[#326fd8] shadow-[0_1px_2px_rgba(37,99,235,.25)]",
    secondary:
      "bg-white text-ink border border-line hover:bg-[#f8fafc] hover:border-[#d7ddea]",
    ghost: "bg-transparent text-muted border border-transparent hover:bg-[#f1f5f9] hover:text-ink",
    danger:
      "bg-danger text-white border border-danger hover:bg-[#dc2626] shadow-[0_1px_2px_rgba(239,68,68,.25)]",
    success:
      "bg-success text-white border border-success hover:bg-[#0ea472] shadow-[0_1px_2px_rgba(16,185,129,.25)]",
    soft: "bg-primary-soft text-primary border border-[#dbeafe] hover:bg-[#e0edff]",
  };
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-[9px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "h-8 px-3 text-xs" : "h-9 px-3.5 text-[13px]",
        variants[variant],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function IconButton({
  label,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cn(
        "grid h-8 w-8 place-items-center rounded-lg border border-transparent text-muted transition-colors hover:bg-[#f1f5f9] hover:text-ink",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/* -------------------------------------------------------------------- card */

export function Card({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={cn("card", className)}>{children}</div>;
}

export function CardHeader({
  title,
  subtitle,
  action,
  icon,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-4 border-b border-line px-5 py-4",
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        {icon && (
          <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <div className="text-[14px] font-semibold tracking-[-0.01em] text-ink">
            {title}
          </div>
          {subtitle && (
            <div className="mt-0.5 text-[12px] leading-5 text-muted">{subtitle}</div>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function CardBody({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={cn("p-5", className)}>{children}</div>;
}

/* ------------------------------------------------------------------- badge */

const TONE_CLASSES: Record<Tone, string> = {
  blue: "bg-[#eff6ff] text-[#2563eb] border-[#dbeafe]",
  green: "bg-[#ecfdf5] text-[#047857] border-[#d1fae5]",
  amber: "bg-[#fffbeb] text-[#b45309] border-[#fde68a]",
  red: "bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]",
  violet: "bg-[#f5f3ff] text-[#6d28d9] border-[#ede9fe]",
  slate: "bg-[#f8fafc] text-[#475569] border-[#e2e8f0]",
};

export function Badge({
  tone = "slate",
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium leading-5",
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({
  status,
  withDot = true,
  className,
}: {
  status: OrderStatus;
  withDot?: boolean;
  className?: string;
}) {
  const meta = STATUS_META[status];
  return (
    <Badge tone={meta.tone} className={className}>
      {withDot && (
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ background: meta.dot }}
        />
      )}
      {meta.label}
    </Badge>
  );
}

/* ---------------------------------------------------------------- progress */

export function Progress({
  value,
  className,
  color = "#3b82f6",
}: {
  value: number;
  className?: string;
  color?: string;
}) {
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-[#eef1f7]", className)}>
      <div
        className="h-full rounded-full transition-[width] duration-500"
        style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }}
      />
    </div>
  );
}

export function Confidence({
  value,
  showLabel = true,
}: {
  value: number;
  showLabel?: boolean;
}) {
  const pct = Math.round(value * 100);
  const color = pct >= 90 ? "#10b981" : pct >= 75 ? "#3b82f6" : pct >= 55 ? "#f59e0b" : "#ef4444";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-14 overflow-hidden rounded-full bg-[#eef1f7]">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
      </div>
      {showLabel && (
        <span className="tabular text-[11px] font-medium text-muted">{pct}%</span>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------- misc */

export function Avatar({
  name,
  size = 34,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  const palette = ["#3b82f6", "#8b5cf6", "#0ea5e9", "#f59e0b", "#10b981", "#ec4899"];
  const color = palette[name.length % palette.length];
  return (
    <div
      className={cn("grid shrink-0 place-items-center rounded-full font-semibold text-white", className)}
      style={{
        width: size,
        height: size,
        background: `linear-gradient(135deg, ${color}, ${color}bb)`,
        fontSize: size * 0.36,
      }}
    >
      {letters}
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 flex items-center justify-between text-[12px] font-medium text-[#42526b]">
        {label}
        {hint && <span className="font-normal text-muted">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-6 py-3">
      <div>
        <div className="text-[13px] font-medium text-ink">{label}</div>
        {description && <div className="mt-0.5 text-[12px] text-muted">{description}</div>}
      </div>
      <button
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full transition-colors",
          checked ? "bg-primary" : "bg-[#d8dfea]",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
            checked ? "left-[22px]" : "left-0.5",
          )}
        />
      </button>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} />;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 grid h-12 w-12 place-items-center rounded-xl border border-line bg-[#f8fafc] text-muted">
        {icon}
      </div>
      <div className="text-[14px] font-semibold text-ink">{title}</div>
      <div className="mt-1 max-w-sm text-[12.5px] leading-5 text-muted">{description}</div>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Sparkline({
  data,
  color = "#3b82f6",
  height = 34,
}: {
  data: number[];
  color?: string;
  height?: number;
}) {
  const max = Math.max(...data, 1);
  return (
    <div className="flex items-end gap-[3px]" style={{ height }}>
      {data.map((value, index) => (
        <div
          key={index}
          className="w-[5px] rounded-sm"
          style={{
            height: `${Math.max(12, (value / max) * 100)}%`,
            background: color,
            opacity: 0.28 + (index / data.length) * 0.72,
          }}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ dialog */

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "md" | "lg";
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div
        className="fade absolute inset-0 bg-[#0b1220]/45 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "rise relative z-10 w-full overflow-hidden rounded-2xl border border-line bg-white shadow-pop",
          size === "lg" ? "max-w-3xl" : "max-w-lg",
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <div className="text-[15px] font-semibold tracking-[-0.01em]">{title}</div>
            {description && (
              <div className="mt-0.5 text-[12px] leading-5 text-muted">{description}</div>
            )}
          </div>
          <IconButton label="Close" onClick={onClose}>
            <X size={16} />
          </IconButton>
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-2 border-t border-line bg-[#fbfcfe] px-5 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

/* -------------------------------------------------------------------- tabs */

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: Array<{ id: T; label: string; count?: number }>;
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="flex items-center gap-1 rounded-lg border border-line bg-[#f8fafc] p-1">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={cn(
            "flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium transition-colors",
            value === tab.id
              ? "bg-white text-ink shadow-[0_1px_2px_rgba(15,23,42,.08)]"
              : "text-muted hover:text-ink",
          )}
        >
          {tab.label}
          {typeof tab.count === "number" && (
            <span
              className={cn(
                "rounded-full px-1.5 text-[10.5px] tabular",
                value === tab.id ? "bg-primary-soft text-primary" : "bg-[#eef1f7] text-muted",
              )}
            >
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
