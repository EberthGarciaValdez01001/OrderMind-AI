"use client";

import { PageHeader } from "@/components/page-header";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Confidence,
  Dialog,
  EmptyState,
  Progress,
  StatusBadge,
} from "@/components/ui";
import { money, shortDate, timeOnly } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Order } from "@/lib/types";
import { CHANNEL_META, STATUS_META } from "@/lib/ui";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock3,
  FileText,
  ImageIcon,
  ListChecks,
  MessageCircleQuestion,
  MessageSquare,
  Mic,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const CHANNEL_ICON = {
  text: MessageSquare,
  audio: Mic,
  image: ImageIcon,
  pdf: FileText,
} as const;

export default function ApprovalsPage() {
  const {
    orders,
    products,
    getCustomer,
    approveOrder,
    rejectOrder,
    requestClarification,
  } = useStore();

  const queue = useMemo(
    () =>
      orders.filter((order) =>
        ["pending_approval", "partial", "held"].includes(order.status),
      ),
    [orders],
  );

  const [selectedId, setSelectedId] = useState<string | null>(queue[0]?.id ?? null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [clarifyOpen, setClarifyOpen] = useState(false);

  useEffect(() => {
    if (!selectedId || !queue.some((order) => order.id === selectedId)) {
      setSelectedId(queue[0]?.id ?? null);
    }
  }, [queue, selectedId]);

  const selected = queue.find((order) => order.id === selectedId) ?? queue[0] ?? null;
  const customer = selected ? getCustomer(selected.customerId) : null;
  const queueValue = queue.reduce((sum, order) => sum + order.total, 0);
  const oldest = queue.length
    ? queue.reduce((min, order) =>
        new Date(order.createdAt).getTime() < new Date(min.createdAt).getTime()
          ? order
          : min,
      )
    : null;

  const resolved = orders
    .filter((order) => ["approved", "registered", "rejected"].includes(order.status))
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5);

  const alert = selected ? alertClasses(selected.status) : null;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Approvals"
        subtitle="Review what the agents prepared. Nothing commits until you approve it."
        badge={<Badge tone="blue">{queue.length} in queue</Badge>}
      />

      <div className="card flex flex-wrap items-center gap-x-6 gap-y-2 border-[#dbeafe] bg-[#f5f9ff] px-4 py-3">
        <div className="flex items-center gap-2 text-[12.5px] font-medium text-[#1e40af]">
          <ShieldCheck size={16} />
          Human-in-the-loop is mandatory
        </div>
        <div className="text-[12px] text-[#3b5b8c]">
          Every order that commits money or stock waits for a person. The agent can
          recommend, never confirm.
        </div>
        <div className="ml-auto flex items-center gap-4 text-[11.5px] text-[#3b5b8c]">
          <span className="flex items-center gap-1.5">
            <Wallet size={13} /> {money(queueValue)} pending
          </span>
          {oldest && (
            <span className="flex items-center gap-1.5">
              <Clock3 size={13} /> oldest {timeOnly(oldest.createdAt)}
            </span>
          )}
        </div>
      </div>

      {queue.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CheckCircle2 size={20} />}
            title="All caught up"
            description="Every order that needed a human decision has been resolved. New approvals appear here automatically."
          />
        </Card>
      ) : (
        <div className="grid items-start gap-4 xl:grid-cols-5">
          <Card className="xl:col-span-2">
            <CardHeader
              title="Approval queue"
              subtitle="Sorted by arrival · pending, partial and held"
              icon={<ListChecks size={15} />}
            />
            <div className="divide-y divide-[#f0f2f7]">
              {queue.map((order) => {
                const orderCustomer = getCustomer(order.customerId);
                const Icon = CHANNEL_ICON[order.channel];
                const meta = STATUS_META[order.status];
                const active = order.id === selected?.id;
                return (
                  <button
                    key={order.id}
                    onClick={() => setSelectedId(order.id)}
                    className={
                      active
                        ? "flex w-full items-start gap-3 border-l-2 border-l-primary bg-[#f5f9ff] px-4 py-3 text-left"
                        : "flex w-full items-start gap-3 border-l-2 border-l-transparent px-4 py-3 text-left transition-colors hover:bg-[#f8fafc]"
                    }
                  >
                    <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line bg-white text-[#64748b]">
                      <Icon size={14} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="tabular text-[12.5px] font-semibold text-ink">
                          {order.id}
                        </span>
                        <span className="ml-auto text-[11px] font-medium text-ink">
                          {money(order.total)}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-[11.5px] text-[#42526b]">
                        {orderCustomer?.name}
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <Badge
                          tone={
                            order.status === "held"
                              ? "red"
                              : order.status === "partial"
                                ? "violet"
                                : "blue"
                          }
                        >
                          {meta.label}
                        </Badge>
                        <span className="text-[10.5px] text-muted">
                          {shortDate(order.createdAt)} · {timeOnly(order.createdAt)}
                        </span>
                        <span className="ml-auto text-[10.5px] text-muted">
                          {Math.round(order.confidence * 100)}%
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {selected && customer && (
            <div className="space-y-4 xl:col-span-3">
              <Card>
                <CardHeader
                  title={
                    <span className="flex items-center gap-2">
                      <span className="tabular">{selected.id}</span>
                      <StatusBadge status={selected.status} />
                    </span>
                  }
                  subtitle={`${customer.name} · ${customer.contact} · ${customer.city}`}
                  action={
                    <Badge tone="slate">
                      {Math.round(selected.confidence * 100)}% confidence
                    </Badge>
                  }
                />
                <CardBody className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Summary label="Order total" value={money(selected.total)} />
                    <Summary
                      label="Credit available"
                      value={money(Math.max(0, customer.creditLimit - customer.outstanding))}
                    />
                    <Summary
                      label="Items"
                      value={`${selected.items.length} lines`}
                    />
                  </div>

                  <div className="rounded-lg border border-line">
                    <div className="border-b border-line bg-[#f8fafc] px-3 py-2 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#7c8aa0]">
                      Products requested
                    </div>
                    <div className="divide-y divide-[#f0f2f7]">
                      {selected.items.map((item, index) => {
                        const product = products.find((p) => p.sku === item.sku);
                        const short = product ? product.stock < item.qty : false;
                        return (
                          <div
                            key={`${item.requested}-${index}`}
                            className="flex items-center gap-3 px-3 py-2.5"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="text-[12.5px] font-medium text-ink">
                                {item.name}
                              </div>
                              <div className="text-[11px] text-muted">
                                {item.sku ? `${item.sku} · ${money(item.unitPrice)} each` : "No SKU selected"}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="tabular text-[12.5px] font-medium">
                                {item.qty} {product?.unit.toLowerCase() ?? ""}
                              </div>
                              <div
                                className={
                                  short
                                    ? "text-[10.5px] font-medium text-danger"
                                    : "text-[10.5px] text-success"
                                }
                              >
                                {product
                                  ? short
                                    ? `only ${product.stock} in stock`
                                    : `${product.stock} in stock`
                                  : "needs review"}
                              </div>
                            </div>
                            <Confidence value={item.confidence} showLabel={false} />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className={`rounded-lg border p-3 ${alert?.box}`}>
                    <div className="flex items-start gap-2">
                      <AlertTriangle size={15} className={`mt-0.5 ${alert?.icon}`} />
                      <div>
                        <div className={`text-[12px] font-semibold ${alert?.title}`}>
                          {selected.decision.title}
                        </div>
                        <div className={`mt-0.5 text-[11.5px] leading-5 ${alert?.body}`}>
                          {selected.decision.reason}
                        </div>
                        {selected.flags.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {selected.flags.map((flag) => (
                              <Badge key={flag} tone={alert?.tone ?? "amber"}>
                                {flag}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[11.5px] font-semibold uppercase tracking-[0.07em] text-[#7c8aa0]">
                        Agent trace
                      </span>
                      <span className="text-[10.5px] text-muted">
                        {selected.timeline.length} steps
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {selected.timeline.map((step, index) => (
                        <span
                          key={`${step.key}-${index}`}
                          className={
                            step.state === "done"
                              ? "rounded-md border border-[#d1fae5] bg-[#ecfdf5] px-2 py-1 text-[10.5px] font-medium text-[#047857]"
                              : step.state === "warn"
                                ? "rounded-md border border-[#fde68a] bg-[#fffbeb] px-2 py-1 text-[10.5px] font-medium text-[#b45309]"
                                : "rounded-md border border-[#fecaca] bg-[#fef2f2] px-2 py-1 text-[10.5px] font-medium text-[#b91c1c]"
                          }
                        >
                          {step.label}
                        </span>
                      ))}
                    </div>
                  </div>
                </CardBody>
              </Card>

              <div className="card sticky bottom-4 flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="text-[11.5px] text-muted">
                    Decision for {selected.id}
                  </div>
                  <div className="text-[13px] font-semibold text-ink">
                    {selected.status === "held"
                      ? "Manager override required"
                      : "Approve to reserve stock and update credit"}
                  </div>
                </div>
                <Button variant="secondary" onClick={() => setClarifyOpen(true)}>
                  <MessageCircleQuestion size={15} />
                  Clarification
                </Button>
                <Button variant="danger" onClick={() => setRejectOpen(true)}>
                  <X size={15} />
                  Reject
                </Button>
                <Button variant="success" onClick={() => approveOrder(selected.id)}>
                  <Check size={15} />
                  {selected.status === "held" ? "Approve override" : "Approve order"}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <Card>
        <CardHeader
          title="Recently resolved"
          subtitle="The last decisions made by a human"
          icon={<CheckCircle2 size={15} />}
        />
        {resolved.length === 0 ? (
          <div className="px-4 py-8 text-center text-[12px] text-muted">
            No decisions yet.
          </div>
        ) : (
          <div className="divide-y divide-[#f0f2f7]">
            {resolved.map((order) => (
              <div key={order.id} className="flex items-center gap-3 px-4 py-2.5">
                <span className="tabular text-[12px] font-medium text-ink">{order.id}</span>
                <span className="truncate text-[11.5px] text-muted">
                  {getCustomer(order.customerId)?.name}
                </span>
                <span className="tabular text-[11.5px] text-[#42526b]">
                  {money(order.total)}
                </span>
                <span className="ml-auto">
                  <StatusBadge status={order.status} />
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Dialog
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title={`Reject ${selected?.id ?? "order"}?`}
        description="No stock or credit changes are made. The decision is written to the audit log."
        footer={
          <>
            <Button variant="secondary" onClick={() => setRejectOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (selected) rejectOrder(selected.id);
                setRejectOpen(false);
              }}
            >
              Reject order
            </Button>
          </>
        }
      >
        <p className="text-[12.5px] leading-5 text-muted">
          The customer will be notified that the order was not confirmed. You can add a
          reason later from the order detail.
        </p>
      </Dialog>

      <Dialog
        open={clarifyOpen}
        onClose={() => setClarifyOpen(false)}
        title="Request clarification"
        description="The order pauses until the customer answers."
        footer={
          <>
            <Button variant="secondary" onClick={() => setClarifyOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (selected) requestClarification(selected.id);
                setClarifyOpen(false);
              }}
            >
              Send question
            </Button>
          </>
        }
      >
        <p className="text-[12.5px] leading-5 text-muted">
          The agent will send a message in the customer's language asking for the missing
          detail, and the order will wait.
        </p>
      </Dialog>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line bg-[#fbfcfe] p-3">
      <div className="text-[10.5px] uppercase tracking-[0.07em] text-muted">{label}</div>
      <div className="tabular mt-0.5 text-[15px] font-semibold text-ink">{value}</div>
    </div>
  );
}

function alertClasses(status: Order["status"]) {
  if (status === "held") {
    return {
      box: "border-[#fecaca] bg-[#fef2f2]",
      icon: "text-danger",
      title: "text-[#991b1b]",
      body: "text-[#991b1b]/90",
      tone: "red" as const,
    };
  }
  if (status === "partial") {
    return {
      box: "border-[#ede9fe] bg-[#f5f3ff]",
      icon: "text-violet",
      title: "text-[#5b21b6]",
      body: "text-[#5b21b6]/90",
      tone: "violet" as const,
    };
  }
  return {
    box: "border-[#dbeafe] bg-[#eff6ff]",
    icon: "text-primary",
    title: "text-[#1e40af]",
    body: "text-[#1e40af]/90",
    tone: "blue" as const,
  };
}
