"use client";

import { PageHeader } from "@/components/page-header";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Progress,
} from "@/components/ui";
import { longDate, shortDate, timeOnly } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { LogEntry } from "@/lib/types";
import {
  BadgeCheck,
  Boxes,
  Download,
  FileInput,
  History,
  ScanText,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  Warehouse,
  X,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

const TYPE_META: Record<
  LogEntry["type"],
  { icon: typeof FileInput; color: string; label: string }
> = {
  intake: { icon: FileInput, color: "#3b82f6", label: "Intake" },
  extract: { icon: ScanText, color: "#8b5cf6", label: "Extract" },
  match: { icon: Boxes, color: "#8b5cf6", label: "Match" },
  inventory: { icon: Warehouse, color: "#10b981", label: "Inventory" },
  rules: { icon: Scale, color: "#f59e0b", label: "Rules" },
  approval: { icon: BadgeCheck, color: "#10b981", label: "Approval" },
  guard: { icon: ShieldCheck, color: "#ef4444", label: "Guard" },
  system: { icon: Settings, color: "#64748b", label: "System" },
};

const FILTERS: Array<{ id: LogEntry["type"] | "all"; label: string }> = [
  { id: "all", label: "All" },
  { id: "intake", label: "Intake" },
  { id: "match", label: "Matching" },
  { id: "rules", label: "Rules" },
  { id: "approval", label: "Approvals" },
  { id: "guard", label: "Guard" },
  { id: "inventory", label: "Inventory" },
  { id: "system", label: "System" },
];

export default function LogsPage() {
  const { logs, pushToast } = useStore();
  const [filter, setFilter] = useState<LogEntry["type"] | "all">("all");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(18);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return logs.filter((log) => {
      if (filter !== "all" && log.type !== filter) return false;
      if (!needle) return true;
      return (
        log.title.toLowerCase().includes(needle) ||
        log.detail.toLowerCase().includes(needle) ||
        log.actor.toLowerCase().includes(needle) ||
        (log.orderId ?? "").toLowerCase().includes(needle)
      );
    });
  }, [logs, filter, query]);

  const groups = useMemo(() => {
    const map = new Map<string, LogEntry[]>();
    filtered.slice(0, visible).forEach((log) => {
      const key = log.at.slice(0, 10);
      map.set(key, [...(map.get(key) ?? []), log]);
    });
    return Array.from(map.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [filtered, visible]);

  const blocked = logs.filter((log) => log.result === "blocked").length;
  const warnings = logs.filter((log) => log.result === "warning").length;
  const success = logs.filter((log) => log.result === "success").length;
  const total = logs.length;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Activity Logs"
        subtitle="Every read, match, rule and decision — immutable and timestamped."
        actions={
          <Button
            onClick={() =>
              pushToast({
                tone: "info",
                title: "Audit export queued",
                description: `${filtered.length} events will be exported as JSONL.`,
              })
            }
          >
            <Download size={15} />
            Export audit
          </Button>
        }
      />

      <div className="grid gap-4 xl:grid-cols-4">
        <div className="space-y-4 xl:col-span-3">
          <div className="card flex flex-wrap items-center gap-2 p-3">
            <div className="relative min-w-[220px] flex-1">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8]"
              />
              <input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setVisible(18);
                }}
                placeholder="Search events, orders or actors…"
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
            <div className="flex flex-wrap items-center gap-1.5">
              {FILTERS.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setFilter(item.id);
                    setVisible(18);
                  }}
                  className={
                    filter === item.id
                      ? "h-7 rounded-md border border-[#dbeafe] bg-primary-soft px-2.5 text-[11px] font-medium text-primary"
                      : "h-7 rounded-md border border-line bg-white px-2.5 text-[11px] font-medium text-[#42526b] hover:bg-[#f8fafc]"
                  }
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <Card>
            <CardHeader
              title="Audit timeline"
              subtitle={`${filtered.length} events · newest first`}
              icon={<History size={15} />}
            />
            {groups.length === 0 ? (
              <EmptyState
                icon={<History size={20} />}
                title="No events match"
                description="Try a different filter or search term."
              />
            ) : (
              <div className="px-4 py-3">
                {groups.map(([day, entries]) => (
                  <div key={day} className="mb-4 last:mb-0">
                    <div className="mb-2 flex items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#7c8aa0]">
                        {longDate(entries[0].at)}
                      </span>
                      <span className="h-px flex-1 bg-line" />
                      <span className="text-[10.5px] text-muted">
                        {entries.length} events
                      </span>
                    </div>
                    <div className="space-y-0">
                      {entries.map((log, index) => {
                        const meta = TYPE_META[log.type];
                        const Icon = meta.icon;
                        return (
                          <div key={log.id} className="relative flex gap-3 pb-4 last:pb-1">
                            {index < entries.length - 1 && (
                              <span className="absolute left-[14px] top-8 h-[calc(100%-20px)] w-px bg-[#eef1f7]" />
                            )}
                            <div
                              className="relative z-10 mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full ring-4 ring-white"
                              style={{ background: `${meta.color}14`, color: meta.color }}
                            >
                              <Icon size={13} />
                            </div>
                            <div className="min-w-0 flex-1 rounded-lg border border-transparent px-1 py-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[12.5px] font-medium text-ink">
                                  {log.title}
                                </span>
                                <Badge
                                  tone={
                                    log.result === "success"
                                      ? "green"
                                      : log.result === "warning"
                                        ? "amber"
                                        : "red"
                                  }
                                >
                                  {log.result}
                                </Badge>
                                {log.orderId && (
                                  <Link
                                    href={`/orders/${log.orderId}`}
                                    className="tabular text-[10.5px] font-medium text-primary hover:underline"
                                  >
                                    {log.orderId}
                                  </Link>
                                )}
                              </div>
                              <div className="mt-0.5 text-[11.5px] leading-4 text-muted">
                                {log.detail}
                              </div>
                              <div className="mt-0.5 text-[10.5px] text-[#a3aec0]">
                                {log.actor} · {shortDate(log.at)} · {timeOnly(log.at)}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {filtered.length > visible && (
              <div className="border-t border-line p-3">
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => setVisible((current) => current + 18)}
                >
                  Load {Math.min(18, filtered.length - visible)} more events
                </Button>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Event health" subtitle="All recorded events" icon={<BadgeCheck size={15} />} />
            <CardBody className="space-y-3">
              <div className="flex items-end justify-between">
                <div>
                  <div className="tabular text-[24px] font-semibold tracking-[-0.03em] text-ink">
                    {total}
                  </div>
                  <div className="text-[11px] text-muted">events in the audit log</div>
                </div>
                <span className="text-[10.5px] text-muted">retention 90d</span>
              </div>
              <Progress value={(success / total) * 100} color="#10b981" />
              <div className="space-y-2 pt-1">
                <Row color="#10b981" label="Successful" value={success} />
                <Row color="#f59e0b" label="Warnings" value={warnings} />
                <Row color="#ef4444" label="Blocked" value={blocked} />
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Why this matters" icon={<ShieldCheck size={15} />} />
            <CardBody className="space-y-2 text-[11.5px] leading-5 text-muted">
              <p>
                When an order is disputed, you can replay exactly what the customer sent,
                which model read it, which SKU was selected and which rule fired.
              </p>
              <p>
                Prices and totals are computed by deterministic backend code — never by the
                language model.
              </p>
              <div className="rounded-lg border border-[#d1fae5] bg-[#ecfdf5] p-2.5 text-[11px] text-[#047857]">
                Every outbound message is checked by Qwen3Guard before it leaves the
                workspace.
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Actors" subtitle="Who writes to the log" />
            <CardBody className="space-y-2">
              {["Intake Agent", "Matching Agent", "Decision Agent", "Guard Agent", "Admin", "Platform"].map(
                (actor) => (
                  <div key={actor} className="flex items-center justify-between text-[11.5px]">
                    <span className="text-[#42526b]">{actor}</span>
                    <span className="tabular text-muted">
                      {logs.filter((log) => log.actor === actor).length}
                    </span>
                  </div>
                ),
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <div className="flex items-center gap-2 text-[11.5px]">
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      <span className="text-[#42526b]">{label}</span>
      <span className="tabular ml-auto font-medium text-ink">{value}</span>
    </div>
  );
}
