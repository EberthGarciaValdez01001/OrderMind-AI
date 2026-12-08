"use client";

import { cx } from "@/lib/format";
import { useStore } from "@/lib/store";
import { NAV } from "@/lib/ui";
import {
  BadgeCheck,
  Boxes,
  ChevronRight,
  Cpu,
  History,
  LayoutDashboard,
  Package,
  Settings,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONS = {
  layout: LayoutDashboard,
  package: Package,
  sparkles: Sparkles,
  boxes: Boxes,
  users: Users,
  check: BadgeCheck,
  cpu: Cpu,
  history: History,
  settings: Settings,
} as const;

export function Sidebar({
  open,
  onClose,
}: {
  open?: boolean;
  onClose?: () => void;
}) {
  const pathname = usePathname();
  const { pendingApprovals } = useStore();

  const sections = Array.from(new Set(NAV.map((item) => item.section)));

  return (
    <aside
      data-open={open ? "true" : "false"}
      className="sidebar-mobile flex h-full w-[264px] shrink-0 flex-col border-r border-white/[0.06] bg-sidebar lg:sticky lg:top-0 lg:h-screen"
    >
      <div className="flex h-16 items-center gap-2.5 px-5">
        <div className="grid h-9 w-9 place-items-center rounded-[10px] bg-gradient-to-br from-primary to-violet text-[15px] font-bold text-white shadow-[0_4px_14px_-2px_rgba(59,130,246,.55)]">
          O
        </div>
        <div className="min-w-0">
          <div className="truncate text-[14px] font-semibold tracking-[-0.01em] text-white">
            OrderMind AI
          </div>
          <div className="truncate text-[9.5px] font-medium uppercase tracking-[0.14em] text-[#64748b]">
            B2B order intelligence
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label="Close navigation"
          className="ml-auto grid h-8 w-8 place-items-center rounded-lg text-[#94a3b8] hover:bg-white/5 lg:hidden"
        >
          <X size={16} />
        </button>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-3">
        {sections.map((section) => (
          <div key={section}>
            <div className="px-2.5 pb-2 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#4b5b73]">
              {section}
            </div>
            <div className="space-y-0.5">
              {NAV.filter((item) => item.section === section).map((item) => {
                const Icon = ICONS[item.icon as keyof typeof ICONS];
                const active =
                  pathname === item.href ||
                  (item.href !== "/overview" && pathname.startsWith(item.href));
                const badge =
                  "badgeKey" in item && item.badgeKey === "approvals" && pendingApprovals > 0
                    ? pendingApprovals
                    : null;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    data-active={active}
                    className="nav-item"
                  >
                    <Icon size={17} strokeWidth={1.9} />
                    <span className="flex-1">{item.label}</span>
                    {badge && (
                      <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-primary px-1 text-[10px] font-semibold text-white">
                        {badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="px-3 pb-3">
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
          <div className="flex items-center gap-2">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-success" />
            <span className="text-[11.5px] font-medium text-[#d7e3f4]">
              SIE connected
            </span>
            <span className="ml-auto rounded-full border border-success/25 bg-success/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#6ee7b7]">
              Live
            </span>
          </div>
          <div className="mt-2 text-[10.5px] leading-4 text-[#64748b]">
            4 agents operational · 97.8% accuracy
          </div>
          <Link
            href="/agents"
            className="mt-2 flex items-center gap-1 text-[10.5px] font-medium text-[#93c5fd] hover:text-white"
          >
            View agents <ChevronRight size={11} />
          </Link>
        </div>

        <div className="mt-3 flex items-center gap-2.5 rounded-xl px-2 py-2 hover:bg-white/[0.04]">
          <div className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[#334155] to-[#1e293b] text-[11px] font-semibold text-white ring-1 ring-white/10">
            AD
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12px] font-medium text-[#e2e8f0]">
              Admin
            </div>
            <div className="truncate text-[10px] text-[#64748b]">
              admin@ordermind.ai
            </div>
          </div>
          <Link
            href="/settings"
            aria-label="Settings"
            className="grid h-7 w-7 place-items-center rounded-md text-[#64748b] hover:bg-white/5 hover:text-white"
          >
            <Settings size={14} />
          </Link>
        </div>
      </div>

      <div className={cx("h-1", open ? "bg-primary/20" : "bg-transparent")} />
    </aside>
  );
}
