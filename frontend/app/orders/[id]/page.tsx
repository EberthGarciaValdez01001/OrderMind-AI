"use client";

import {
  Avatar,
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
} from "@/components/ui";import { money } from "@/lib/format";
import { useStore } from "@/lib/store";
import { CHANNEL_META, STATUS_META } from "@/lib/ui";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Clock3,
  CreditCard,
  Download,
  FileText,
  ImageIcon,
  MessageCircleQuestion,
  MessageSquare,
  Mic,
  PackageSearch,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

const CHANNEL_ICON = {
  text: MessageSquare,
  audio: Mic,
  image: ImageIcon,
  pdf: FileText,
} as const;

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const {
    getOrder,
    getCustomer,
    approveOrder,
    rejectOrder,
    requestClarification,
    registerOrder,
    pushToast,
  } = useStore();

  const [rejectOpen, setRejectOpen] = useState(false);
  const [clarifyOpen, setClarifyOpen] = useState(false);
  const [note, setNote] = useState("");

  const order = getOrder(id);
  if (!order) {
    return (
      <Card>
        <EmptyState
          icon={<PackageSearch size={20} />}
          title="Order not found"
          description="This order may have been removed from the local demo session."
          action={
            <Link href="/orders">
              <Button variant="soft">Back to orders</Button>
            </Link>
          }
        />
      </Card>
    );
  }

  const customer = getCustomer(order.customerId);
  const meta = STATUS_META[order.status];
  const ChannelIcon = CHANNEL_ICON[order.channel];
  const actionable =
    order.status === "pending_approval" ||
    order.status === "partial" ||
    order.status === "held";
  const ambiguous = order.items.filter(
    (item) => item.status === "ambiguous" || item.status === "unmatched",
  );
  const creditUsage = customer
    ? Math.min(100, (customer.outstanding / customer.creditLimit) * 100)
    : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/orders"
            className="mb-2 inline-flex items-center gap-1.5 text-[12px] font-medium text-muted hover:text-ink"
          >
            <ArrowLeft size={13} />
            Back to orders
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="tabular text-[22px] font-semibold tracking-[-0.02em] text-ink">
              {order.id}
            </h1>
            <StatusBadge status={order.status} />
            <Badge tone="slate">
              <ChannelIcon size={11} />
              {CHANNEL_META[order.channel].label}
            </Badge>
            <Badge tone="slate">{order.language.toUpperCase()}</Badge>
          </div>
          <p className="mt-1 text-[12.5px] text-muted">
            {customer?.name} · created{" "}
            {new Date(order.createdAt).toLocaleString("en-US", {
              dateStyle: "medium",
              timeStyle: "short",
              timeZone: "America/Guatemala",
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={() =>
              pushToast({
                tone: "info",
                title: "Order summary exported",
                description: `${order.id} was exported as PDF.`,
              })
            }
          >
            <Download size={15} />
            Export
          </Button>
          {actionable && (
            <>
              <Button
                variant="secondary"
                onClick={() => setClarifyOpen(true)}
                className="text-warning"
              >
                <MessageCircleQuestion size={15} />
                Request clarification
              </Button>
              <Button variant="danger" onClick={() => setRejectOpen(true)}>
                <X size={15} />
                Reject
              </Button>
              <Button
                variant="success"
                onClick={() => approveOrder(order.id)}
              >
                <Check size={15} />
                {order.status === "held" ? "Approve override" : "Approve order"}
              </Button>
            </>
          )}
          {order.status === "approved" && (
            <Button variant="primary" onClick={() => registerOrder(order.id)}>
              <CheckCircle2 size={15} />
              Register transaction
            </Button>
          )}
        </div>
      </div>

      <div className={`card flex items-start gap-3 border-l-[3px] p-4`} style={{ borderLeftColor: meta.dot }}>
        <div
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
          style={{ background: `${meta.dot}14`, color: meta.dot }}
        >
          <Sparkles size={15} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-semibold text-ink">{order.decision.title}</div>
          <div className="mt-0.5 text-[12.5px] leading-5 text-muted">
            {order.decision.reason}
          </div>
        </div>
        <Badge tone="slate" className="hidden sm:inline-flex">
          rule · {order.decision.rule}
        </Badge>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <Card>
            <CardHeader
              title="Input & extraction"
              subtitle="What the customer sent and what the Intake Agent produced"
              icon={<Sparkles size={15} />}
              action={
                <Badge tone="blue">
                  {order.confidence >= 0.9 ? "High confidence" : "Review carefully"} ·{" "}
                  {Math.round(order.confidence * 100)}%
                </Badge>
              }
            />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#7c8aa0]">
                  Original message
                </div>
                <div className="whitespace-pre-wrap rounded-lg border border-line bg-[#fbfcfe] p-3 text-[12.5px] leading-5 text-[#334155]">
                  {order.originalText}
                </div>
                {order.flags.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {order.flags.map((flag) => (
                      <Badge key={flag} tone="amber">
                        {flag}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#7c8aa0]">
                  Extracted structure
                </div>
                <div className="whitespace-pre-wrap rounded-lg border border-[#dbeafe] bg-primary-soft p-3 text-[12.5px] leading-5 text-[#1e40af]">
                  {order.extractedText}
                </div>
                <div className="mt-2 flex items-center gap-1.5 text-[11px] text-muted">
                  <ShieldCheck size={12} className="text-success" />
                  Structured JSON available in the audit log
                </div>
              </div>
            </CardBody>
          </Card>

          {ambiguous.length > 0 && (
            <div className="card border-[#fde68a] bg-[#fffbeb] p-4">
              <div className="flex items-start gap-3">
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#fef3c7] text-[#b45309]">
                  <AlertTriangle size={15} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-[#92400e]">
                    Ambiguity detected — the agent refused to guess
                  </div>
                  {ambiguous.map((item) => (
                    <div key={item.requested} className="mt-1 text-[12.5px] leading-5 text-[#92400e]/90">
                      “{item.requested}” · {Math.round(item.confidence * 100)}% confidence.{" "}
                      {item.explanation}
                    </div>
                  ))}
                </div>
                <Button variant="secondary" size="sm" onClick={() => setClarifyOpen(true)}>
                  Ask customer
                </Button>
              </div>
            </div>
          )}

          <Card>
            <CardHeader
              title="Detected products"
              subtitle="Catalogue match, confidence and inventory for every line"
              icon={<PackageSearch size={15} />}
              action={
                <span className="text-[11.5px] text-muted">
                  {order.items.filter((i) => i.sku).length}/{order.items.length} matched
                </span>
              }
            />
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Requested</th>
                    <th>Matched SKU</th>
                    <th className="text-right">Qty</th>
                    <th className="text-right">Unit</th>
                    <th className="text-right">Subtotal</th>
                    <th>Confidence</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item, index) => (
                    <tr key={`${item.requested}-${index}`}>
                      <td>
                        <div className="max-w-[180px] truncate text-[12.5px] text-[#42526b]">
                          {item.requested}
                        </div>
                        {item.status !== "matched" && (
                          <Badge
                            tone={
                              item.status === "ambiguous"
                                ? "amber"
                                : item.status === "partial"
                                  ? "violet"
                                  : "red"
                            }
                            className="mt-1"
                          >
                            {item.status}
                          </Badge>
                        )}
                      </td>
                      <td>
                        <div className="text-[12.5px] font-medium text-ink">
                          {item.name}
                        </div>
                        <div className="mt-0.5 max-w-[280px] text-[11px] leading-4 text-muted">
                          {item.explanation}
                        </div>
                      </td>
                      <td className="tabular text-right text-[12.5px]">
                        {item.qty}
                        {item.requestedQty !== item.qty && (
                          <div className="text-[10.5px] text-warning">
                            of {item.requestedQty}
                          </div>
                        )}
                      </td>
                      <td className="tabular text-right text-[12.5px] text-muted">
                        {item.unitPrice > 0 ? money(item.unitPrice) : "—"}
                      </td>
                      <td className="tabular text-right text-[12.5px] font-medium">
                        {item.unitPrice > 0 ? money(item.qty * item.unitPrice) : "—"}
                      </td>
                      <td>
                        <Confidence value={item.confidence} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Processing timeline"
              subtitle="Every step is recorded with its model and result"
              icon={<Clock3 size={15} />}
            />
            <CardBody>
              <div className="relative space-y-0">
                {order.timeline.map((step, index) => {
                  const color =
                    step.state === "done"
                      ? "#10b981"
                      : step.state === "warn"
                        ? "#f59e0b"
                        : "#ef4444";
                  return (
                    <div key={`${step.key}-${index}`} className="relative flex gap-3 pb-4 last:pb-0">
                      {index < order.timeline.length - 1 && (
                        <span className="absolute left-[7px] top-4 h-[calc(100%-8px)] w-px bg-[#e7eaf2]" />
                      )}
                      <span
                        className="relative z-10 mt-1 h-[15px] w-[15px] shrink-0 rounded-full border-2 bg-white"
                        style={{ borderColor: color }}
                      >
                        <span
                          className="absolute inset-[3px] rounded-full"
                          style={{ background: color }}
                        />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[12.5px] font-medium text-ink">
                            {step.label}
                          </span>
                          <span className="text-[10.5px] text-muted">
                            {new Date(step.at).toLocaleTimeString("en-US", {
                              hour: "2-digit",
                              minute: "2-digit",
                              hour12: false,
                              timeZone: "America/Guatemala",
                            })}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11.5px] leading-4 text-muted">
                          {step.detail}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Customer" icon={<UserIcon />} />
            <CardBody className="space-y-3">
              <div className="flex items-center gap-3">
                <Avatar name={customer?.name ?? "Customer"} size={38} />
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-semibold text-ink">
                    {customer?.name}
                  </div>
                  <div className="text-[11.5px] text-muted">{customer?.contact}</div>
                </div>
                <Badge
                  tone={
                    customer?.status === "active"
                      ? "green"
                      : customer?.status === "blocked"
                        ? "red"
                        : "amber"
                  }
                  className="ml-auto"
                >
                  {customer?.status}
                </Badge>
              </div>
              <div className="space-y-1.5 text-[11.5px] text-muted">
                <div className="flex items-center gap-2">
                  <Building2 size={13} /> {customer?.city}
                </div>
                <div className="flex items-center gap-2">
                  <MessageSquare size={13} /> {customer?.phone}
                </div>
              </div>
              <div className="rounded-lg border border-line bg-[#fbfcfe] p-3">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="text-muted">Credit used</span>
                  <span className="tabular font-medium text-ink">
                    {money(customer?.outstanding ?? 0)} / {money(customer?.creditLimit ?? 0)}
                  </span>
                </div>
                <Progress
                  value={creditUsage}
                  className="mt-2"
                  color={creditUsage > 90 ? "#ef4444" : creditUsage > 70 ? "#f59e0b" : "#10b981"}
                />
                <div className="mt-1.5 text-[10.5px] text-muted">
                  {Math.round(creditUsage)}% of the credit line in use
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Transaction" icon={<CreditCardIcon />} />
            <CardBody className="space-y-2">
              {order.items
                .filter((item) => item.unitPrice > 0)
                .map((item, index) => (
                  <div
                    key={`${item.name}-${index}`}
                    className="flex items-baseline justify-between gap-3 text-[12px]"
                  >
                    <span className="min-w-0 truncate text-muted">
                      {item.qty} × {item.name}
                    </span>
                    <span className="tabular shrink-0 text-[#42526b]">
                      {money(item.qty * item.unitPrice)}
                    </span>
                  </div>
                ))}
              <div className="mt-1 flex items-baseline justify-between border-t border-line pt-3">
                <span className="text-[12.5px] font-medium text-ink">Total</span>
                <span className="tabular text-[18px] font-semibold tracking-[-0.02em] text-ink">
                  {money(order.total)}
                </span>
              </div>
              <div className="flex items-center gap-1.5 rounded-md bg-[#f8fafc] px-2 py-1.5 text-[10.5px] text-muted">
                <ShieldCheck size={12} className="text-primary" />
                Human approval required before any commitment
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Outbound reply" icon={<MessageSquare size={15} />} />
            <CardBody>
              <div className="rounded-xl rounded-bl-sm border border-line bg-[#fbfcfe] p-3 text-[12.5px] leading-5 text-[#334155]">
                {order.outbound}
              </div>
              <div className="mt-2.5 flex items-start gap-1.5 text-[10.5px] leading-4 text-muted">
                <ShieldCheck size={12} className="mt-0.5 text-success" />
                {order.guard}
              </div>
            </CardBody>
          </Card>
        </div>
      </div>

      <Dialog
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title={`Reject ${order.id}?`}
        description="Rejecting never touches inventory or credit. The decision is written to the audit log."
        footer={
          <>
            <Button variant="secondary" onClick={() => setRejectOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                rejectOrder(order.id);
                setRejectOpen(false);
              }}
            >
              Reject order
            </Button>
          </>
        }
      >
        <label className="mb-1.5 block text-[12px] font-medium text-[#42526b]">
          Reason (optional)
        </label>
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className="field"
          rows={3}
          placeholder="Customer cancelled, pricing issue, duplicate order…"
        />
      </Dialog>

      <Dialog
        open={clarifyOpen}
        onClose={() => setClarifyOpen(false)}
        title="Request a clarification"
        description="The order pauses until the customer answers in their own language."
        footer={
          <>
            <Button variant="secondary" onClick={() => setClarifyOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                requestClarification(order.id);
                setClarifyOpen(false);
              }}
            >
              Send question
            </Button>
          </>
        }
      >
        <div className="rounded-lg border border-line bg-[#fbfcfe] p-3 text-[12.5px] leading-5 text-[#334155]">
          Hola {customer?.contact}, para procesar {order.id} necesitamos confirmar:{" "}
          {ambiguous.length > 0
            ? ambiguous.map((item) => `“${item.requested}”`).join(", ")
            : "el producto solicitado"}
          . ¿Cuál de las opciones prefiere?
        </div>
      </Dialog>
    </div>
  );
}

function UserIcon() {
  return <UserRound size={15} />;
}
function CreditCardIcon() {
  return <CreditCard size={15} />;
}
