"use client";

import { OrderTable } from "@/components/order-table";
import { PageHeader } from "@/components/page-header";
import { Button, Card, CardHeader, EmptyState, Skeleton } from "@/components/ui";
import { useStore } from "@/lib/store";
import { money } from "@/lib/format";
import type { Channel, OrderStatus } from "@/lib/types";
import { STATUS_META } from "@/lib/ui";
import { Download, PackageOpen, Search, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";

type Filter = OrderStatus | "all";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "pending_approval", label: "Pending" },
  { id: "approved", label: "Approved" },
  { id: "registered", label: "Registered" },
  { id: "partial", label: "Partial" },
  { id: "held", label: "Held" },
  { id: "clarification", label: "Clarify" },
  { id: "rejected", label: "Rejected" },
];

function OrdersInner() {
  const params = useSearchParams();
  const { orders, getCustomer, pushToast } = useStore();

  const initial = (params.get("status") as Filter) ?? "all";
  const [filter, setFilter] = useState<Filter>(
    FILTERS.some((f) => f.id === initial) ? initial : "all",
  );
  const [query, setQuery] = useState("");
  const [channel, setChannel] = useState<Channel | "all">("all");

  const sorted = useMemo(
    () =>
      [...orders].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    [orders],
  );

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: orders.length };
    orders.forEach((order) => {
      map[order.status] = (map[order.status] ?? 0) + 1;
    });
    return map;
  }, [orders]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return sorted.filter((order) => {
      if (filter !== "all" && order.status !== filter) return false;
      if (channel !== "all" && order.channel !== channel) return false;
      if (!needle) return true;
      const customer = getCustomer(order.customerId);
      return (
        order.id.toLowerCase().includes(needle) ||
        customer?.name.toLowerCase().includes(needle) ||
        customer?.contact.toLowerCase().includes(needle) ||
        order.items.some((item) => item.name.toLowerCase().includes(needle))
      );
    });
  }, [sorted, filter, channel, query, getCustomer]);

  const hasFilters = query !== "" || channel !== "all" || filter !== "all";

  return (
    <div className="space-y-4">
      <PageHeader
        title="Orders"
        subtitle="Every order the agents have touched, with its evidence and status."
        actions={
          <>
            <Button
              onClick={() =>
                pushToast({
                  tone: "info",
                  title: "Export queued",
                  description: `${filtered.length} orders will be exported as CSV.`,
                })
              }
            >
              <Download size={15} />
              Export
            </Button>
            <Link href="/intake">
              <Button variant="primary">New order</Button>
            </Link>
          </>
        }
      />

      <div className="card flex flex-wrap items-center gap-2 p-3">
        <div className="relative min-w-[240px] flex-1">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8]"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by order, customer or product…"
            className="field pl-9"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-ink"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <SlidersHorizontal size={14} className="text-[#94a3b8]" />
          <select
            value={channel}
            onChange={(event) => setChannel(event.target.value as Channel | "all")}
            className="field w-[150px]"
          >
            <option value="all">All formats</option>
            <option value="text">Text</option>
            <option value="audio">Voice</option>
            <option value="image">Image</option>
            <option value="pdf">PDF</option>
          </select>
        </div>

        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setQuery("");
              setChannel("all");
              setFilter("all");
            }}
          >
            Clear
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {FILTERS.map((item) => {
          const active = filter === item.id;
          const count = counts[item.id] ?? 0;
          return (
            <button
              key={item.id}
              onClick={() => setFilter(item.id)}
              className={
                active
                  ? "flex h-8 items-center gap-1.5 rounded-lg border border-[#dbeafe] bg-primary-soft px-3 text-[12px] font-medium text-primary"
                  : "flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-[12px] font-medium text-[#42526b] transition-colors hover:bg-[#f8fafc]"
              }
            >
              {item.label}
              <span
                className={
                  active
                    ? "tabular rounded-full bg-white/70 px-1.5 text-[10.5px]"
                    : "tabular rounded-full bg-[#f1f5f9] px-1.5 text-[10.5px] text-muted"
                }
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <Card>
        <CardHeader
          title={`${filtered.length} order${filtered.length === 1 ? "" : "s"}`}
          subtitle={
            filter === "all"
              ? "All statuses · newest first"
              : `${STATUS_META[filter].label} · ${STATUS_META[filter].description}`
          }
          action={
            <span className="text-[11.5px] text-muted">
              {money(filtered.reduce((sum, o) => sum + o.total, 0))} in view
            </span>
          }
        />
        {filtered.length === 0 ? (
          <EmptyState
            icon={<PackageOpen size={20} />}
            title="No orders match these filters"
            description="Try a different status, format or search term. New orders appear here the moment an agent finishes processing them."
            action={
              <Button
                variant="soft"
                onClick={() => {
                  setFilter("all");
                  setChannel("all");
                  setQuery("");
                }}
              >
                Reset filters
              </Button>
            }
          />
        ) : (
          <OrderTable orders={filtered} />
        )}
      </Card>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <OrdersInner />
    </Suspense>
  );
}
