"use client";

import { VolumeChart, ChannelDonut } from "@/components/charts";
import { OrderTable } from "@/components/order-table";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Progress,
  Sparkline,
} from "@/components/ui";
import { channelSeries, volumeSeries } from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { STATUS_META } from "@/lib/ui";
import {
  Boxes,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Download,
  Package,
  Plus,
  ScanText,
  Scale,
  ShieldCheck,
  Sparkles,
  Target,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import type { ReactNode } from "react";

const AGENT_ICON = {
  scan: ScanText,
  boxes: Boxes,
  scale: Scale,
  shield: ShieldCheck,
} as const;

const AGENT_COLOR = {
  blue: "#3b82f6",
  violet: "#8b5cf6",
  emerald: "#10b981",
  amber: "#f59e0b",
} as const;

export default function OverviewPage() {
  const {
    orders,
    agents,
    pendingApprovals,
    lowStock,
    pushToast,
    getCustomer,
  } = useStore();

  const sorted = useMemo(
    () =>
      [...orders].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    [orders],
  );

  const clarifications = orders.filter((o) => o.status === "clarification").length;
  const held = orders.filter((o) => o.status === "held").length;
  const totalChannels = channelSeries.reduce((sum, c) => sum + c.value, 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Good morning, Admin"
        subtitle="Your intelligent order operations at a glance."
        badge={
          <Badge tone="blue">
            <Sparkles size={11} />
            Agents online
          </Badge>
        }
        actions={
          <>
            <Button
              onClick={() =>
                pushToast({
                  tone: "info",
                  title: "Export queued",
                  description: "A CSV of the last 30 days will arrive by email.",
                })
              }
            >
              <Download size={15} />
              Export
            </Button>
            <Link href="/intake">
              <Button variant="primary">
                <Plus size={15} />
                New order
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <StatCard
          label="Total orders"
          value="1,284"
          delta="+12.4%"
          hint="Lifetime · all channels"
          icon={<Package size={16} />}
          accent="#3b82f6"
        />
        <StatCard
          label="Orders processed"
          value="1,196"
          delta="+9.8%"
          hint="93.1% straight-through"
          icon={<CheckCircle2 size={16} />}
          accent="#10b981"
        />
        <StatCard
          label="Pending approvals"
          value={String(pendingApprovals)}
          delta={pendingApprovals > 0 ? "review" : "clear"}
          deltaTone={pendingApprovals > 0 ? "flat" : "up"}
          hint="Nothing commits without a human"
          icon={<Clock3 size={16} />}
          accent="#f59e0b"
        />
        <StatCard
          label="Inventory alerts"
          value={String(lowStock)}
          delta={lowStock > 0 ? "low" : "ok"}
          deltaTone={lowStock > 0 ? "down" : "up"}
          hint="SKUs below minimum stock"
          icon={<TriangleAlert size={16} />}
          accent="#ef4444"
        />
        <StatCard
          label="AI accuracy"
          value="97.8%"
          delta="+0.6pp"
          hint="Extraction + matching, 30 days"
          icon={<Target size={16} />}
          accent="#8b5cf6"
          className="col-span-2 md:col-span-1"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Order volume"
            subtitle="Processed vs. approved over the last 7 days"
            action={
              <div className="flex items-center gap-4 text-[11px] text-muted">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-primary" />
                  Processed
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-violet" />
                  Approved
                </span>
              </div>
            }
          />
          <CardBody className="pt-3">
            <VolumeChart data={volumeSeries} />
            <div className="mt-2 flex items-center justify-between border-t border-line pt-3 text-[11.5px] text-muted">
              <span>
                181 orders processed this week ·{" "}
                <span className="font-medium text-success">+14.2%</span> vs. previous
              </span>
              <span>Average 26/day</span>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Orders by format"
            subtitle="How requests arrive"
            icon={<Sparkles size={15} />}
          />
          <CardBody className="pt-1">
            <ChannelDonut data={channelSeries} total={totalChannels} />
            <div className="mt-2 space-y-2">
              {channelSeries.map((channel) => (
                <div
                  key={channel.name}
                  className="flex items-center justify-between text-[12px]"
                >
                  <span className="flex items-center gap-2 text-[#42526b]">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: channel.color }}
                    />
                    {channel.name}
                  </span>
                  <span className="tabular text-muted">
                    {channel.value} · {Math.round((channel.value / totalChannels) * 100)}%
                  </span>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Recent orders"
            subtitle="The latest work from the agent pipeline"
            action={
              <Link
                href="/orders"
                className="flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
              >
                View all <ChevronRight size={13} />
              </Link>
            }
          />
          <OrderTable orders={sorted} limit={7} />
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Agent activity"
              subtitle="Live specialists"
              action={
                <Link
                  href="/agents"
                  className="text-[12px] font-medium text-primary hover:underline"
                >
                  Console
                </Link>
              }
            />
            <CardBody className="space-y-3 pt-3">
              {agents.map((agent) => {
                const Icon = AGENT_ICON[agent.icon];
                const color = AGENT_COLOR[agent.accent];
                return (
                  <div key={agent.id} className="flex items-center gap-3">
                    <div
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
                      style={{ background: `${color}12`, color }}
                    >
                      <Icon size={15} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[12.5px] font-medium text-ink">
                          {agent.name}
                        </span>
                        <span className="shrink-0 text-[10.5px] text-muted">
                          {agent.lastRun}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-muted">
                          {agent.tasks.toLocaleString()} tasks · {agent.accuracy}%
                        </span>
                        <Sparkline data={agent.activity} color={color} height={18} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Needs attention" subtitle="Queues waiting on a human" />
            <CardBody className="divide-y divide-[#f0f2f7] p-0">
              <AttentionRow
                href="/approvals"
                icon={<Clock3 size={15} />}
                color="#f59e0b"
                label="Pending approvals"
                value={pendingApprovals}
              />
              <AttentionRow
                href="/inventory?filter=low"
                icon={<TriangleAlert size={15} />}
                color="#ef4444"
                label="Low stock SKUs"
                value={lowStock}
              />
              <AttentionRow
                href="/orders?status=clarification"
                icon={<Sparkles size={15} />}
                color="#8b5cf6"
                label="Clarifications open"
                value={clarifications}
              />
              <AttentionRow
                href="/orders?status=held"
                icon={<ShieldCheck size={15} />}
                color="#ef4444"
                label="Orders held by rules"
                value={held}
              />
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}

function AttentionRow({
  href,
  icon,
  color,
  label,
  value,
}: {
  href: string;
  icon: ReactNode;
  color: string;
  label: string;
  value: number;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-[#f8faff]"
    >
      <span
        className="grid h-7 w-7 place-items-center rounded-md"
        style={{ background: `${color}12`, color }}
      >
        {icon}
      </span>
      <span className="flex-1 text-[12.5px] text-[#42526b]">{label}</span>
      <span className="tabular text-[13px] font-semibold text-ink">{value}</span>
      <ChevronRight size={14} className="text-[#b6c0d0]" />
    </Link>
  );
}
