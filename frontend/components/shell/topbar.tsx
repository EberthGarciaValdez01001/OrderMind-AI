"use client";

import { longDate } from "@/lib/format";
import { useStore } from "@/lib/store";
import { PAGE_META } from "@/lib/ui";
import { Bell, ChevronRight, Menu, Search } from "lucide-react";
import { usePathname } from "next/navigation";

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const pathname = usePathname();
  const { pendingApprovals, pushToast } = useStore();

  const key = pathname.startsWith("/orders/") ? "/orders" : pathname;
  const meta = PAGE_META[key] ?? { title: "Workspace", subtitle: "" };
  const title = pathname.startsWith("/orders/") ? "Order detail" : meta.title;

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-white/85 px-4 backdrop-blur-md sm:px-6">
      <button
        onClick={onMenu}
        aria-label="Open navigation"
        className="grid h-9 w-9 place-items-center rounded-lg border border-line text-muted lg:hidden"
      >
        <Menu size={17} />
      </button>

      <div className="flex min-w-0 items-center gap-1.5 text-[12.5px]">
        <span className="hidden text-muted sm:inline">Workspace</span>
        <ChevronRight size={13} className="hidden text-[#b6c0d0] sm:inline" />
        <span className="truncate font-medium text-ink">{title}</span>
      </div>

      <div className="flex flex-1 items-center justify-end gap-2">
        <div className="hidden items-center gap-2 rounded-lg border border-line bg-[#f8fafc] px-2.5 py-1.5 text-[12px] text-muted md:flex">
          <Search size={14} />
          <span className="pr-10">Search orders, customers…</span>
          <kbd className="rounded border border-line bg-white px-1.5 py-0.5 text-[10px] text-[#8b97ab]">
            ⌘K
          </kbd>
        </div>

        <div className="hidden text-[12px] text-muted lg:block">
          {longDate(new Date().toISOString())}
        </div>

        <div className="hidden items-center gap-1.5 rounded-full border border-[#d1fae5] bg-[#ecfdf5] px-2.5 py-1 text-[11px] font-medium text-[#047857] sm:flex">
          <span className="live-dot h-1.5 w-1.5 rounded-full bg-success" />
          SIE live
        </div>

        <button
          aria-label="Notifications"
          onClick={() =>
            pushToast({
              tone: "info",
              title: `${pendingApprovals} orders need a decision`,
              description: "Open Approvals to review the agent's evidence.",
            })
          }
          className="relative grid h-9 w-9 place-items-center rounded-lg border border-line text-muted transition-colors hover:bg-[#f8fafc] hover:text-ink"
        >
          <Bell size={16} />
          {pendingApprovals > 0 && (
            <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-danger ring-2 ring-white" />
          )}
        </button>

        <div className="ml-0.5 grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[#1e293b] to-[#0f172a] text-[10.5px] font-semibold text-white ring-2 ring-[#e7eaf2]">
          AD
        </div>
      </div>
    </header>
  );
}
