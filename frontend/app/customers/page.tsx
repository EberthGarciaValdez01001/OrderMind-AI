"use client";

import { PageHeader } from "@/components/page-header";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Progress,
  StatusBadge,
} from "@/components/ui";
import { money } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Customer } from "@/lib/types";
import { shortDate } from "@/lib/format";
import {
  Building2,
  CheckCircle2,
  Download,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldAlert,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Dialog } from "@/components/ui";
import type { ReactNode } from "react";

type StatusFilter = "all" | Customer["status"];

export default function CustomersPage() {
  const { customers, orders, pushToast } = useStore();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [selected, setSelected] = useState<Customer | null>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return customers.filter((customer) => {
      if (status !== "all" && customer.status !== status) return false;
      if (!needle) return true;
      return (
        customer.name.toLowerCase().includes(needle) ||
        customer.contact.toLowerCase().includes(needle) ||
        customer.city.toLowerCase().includes(needle) ||
        customer.email.toLowerCase().includes(needle)
      );
    });
  }, [customers, query, status]);

  const exposure = customers.reduce((sum, c) => sum + c.outstanding, 0);
  const limit = customers.reduce((sum, c) => sum + c.creditLimit, 0);
  const blocked = customers.filter((c) => c.status !== "active").length;

  const customerOrders = selected
    ? orders
        .filter((order) => order.customerId === selected.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 4)
    : [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Customers"
        subtitle="Accounts, credit exposure and how each store orders."
        actions={
          <>
            <Button
              onClick={() =>
                pushToast({
                  tone: "info",
                  title: "Customer report queued",
                  description: "The account statement will arrive by email.",
                })
              }
            >
              <Download size={15} />
              Export
            </Button>
            <Button
              variant="primary"
              onClick={() =>
                pushToast({
                  tone: "info",
                  title: "Invite link created",
                  description: "Share it with the customer to onboard their store.",
                })
              }
            >
              <UserPlus size={15} />
              Invite customer
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile icon={<Users size={15} />} label="Accounts" value={String(customers.length)} accent="#3b82f6" />
        <Tile icon={<CheckCircle2 size={15} />} label="Active" value={String(customers.length - blocked)} accent="#10b981" />
        <Tile icon={<ShieldAlert size={15} />} label="Needs review" value={String(blocked)} accent="#f59e0b" />
        <Tile
          icon={<Building2 size={15} />}
          label="Credit exposure"
          value={`${Math.round((exposure / limit) * 100)}%`}
          accent="#8b5cf6"
          hint={money(exposure)}
        />
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <div className="relative min-w-[220px] flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name, contact, city or email…"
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
          {(["all", "active", "review", "blocked"] as StatusFilter[]).map((item) => (
            <button
              key={item}
              onClick={() => setStatus(item)}
              className={
                status === item
                  ? "h-8 rounded-lg border border-[#dbeafe] bg-primary-soft px-3 text-[12px] font-medium capitalize text-primary"
                  : "h-8 rounded-lg border border-line bg-white px-3 text-[12px] font-medium capitalize text-[#42526b] hover:bg-[#f8fafc]"
              }
            >
              {item}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Users size={20} />}
            title="No customers match"
            description="Try another search term or status filter."
            action={
              <Button
                variant="soft"
                onClick={() => {
                  setQuery("");
                  setStatus("all");
                }}
              >
                Reset filters
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Contact</th>
                  <th>Credit used</th>
                  <th className="text-right">Outstanding</th>
                  <th className="text-right">Orders</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((customer) => {
                  const usage = Math.min(100, (customer.outstanding / customer.creditLimit) * 100);
                  return (
                    <tr
                      key={customer.id}
                      className="cursor-pointer"
                      onClick={() => setSelected(customer)}
                    >
                      <td>
                        <div className="flex items-center gap-2.5">
                          <Avatar name={customer.name} size={32} />
                          <div className="min-w-0">
                            <div className="max-w-[220px] truncate text-[12.5px] font-medium text-ink">
                              {customer.name}
                            </div>
                            <div className="flex items-center gap-1 text-[11px] text-muted">
                              <MapPin size={10} />
                              {customer.city}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="text-[12px] text-[#42526b]">{customer.contact}</div>
                        <div className="text-[11px] text-muted">{customer.email}</div>
                      </td>
                      <td>
                        <div className="w-[150px]">
                          <div className="mb-1 flex items-center justify-between text-[10.5px] text-muted">
                            <span>{Math.round(usage)}%</span>
                            <span>{money(customer.creditLimit)}</span>
                          </div>
                          <Progress
                            value={usage}
                            color={usage > 95 ? "#ef4444" : usage > 75 ? "#f59e0b" : "#10b981"}
                          />
                        </div>
                      </td>
                      <td className="tabular text-right text-[12.5px] font-medium">
                        {money(customer.outstanding)}
                      </td>
                      <td className="tabular text-right text-[12.5px] text-muted">
                        {customer.orders}
                      </td>
                      <td>
                        <Badge
                          tone={
                            customer.status === "active"
                              ? "green"
                              : customer.status === "review"
                                ? "amber"
                                : "red"
                          }
                        >
                          {customer.status}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Dialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name ?? "Customer"}
        description={selected ? `${selected.id} · customer since ${selected.since}` : undefined}
        size="lg"
      >
        {selected && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2 rounded-lg border border-line p-3 text-[12px] text-[#42526b]">
                <div className="flex items-center gap-2">
                  <Users size={13} className="text-muted" /> {selected.contact}
                </div>
                <div className="flex items-center gap-2">
                  <Mail size={13} className="text-muted" /> {selected.email}
                </div>
                <div className="flex items-center gap-2">
                  <Phone size={13} className="text-muted" /> {selected.phone}
                </div>
                <div className="flex items-center gap-2">
                  <MapPin size={13} className="text-muted" /> {selected.city}
                </div>
              </div>
              <div className="rounded-lg border border-line p-3">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="text-muted">Credit line</span>
                  <span className="tabular font-medium">{money(selected.creditLimit)}</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11.5px]">
                  <span className="text-muted">Outstanding</span>
                  <span className="tabular font-medium">{money(selected.outstanding)}</span>
                </div>
                <Progress
                  className="mt-2"
                  value={Math.min(100, (selected.outstanding / selected.creditLimit) * 100)}
                  color={
                    selected.outstanding / selected.creditLimit > 0.95
                      ? "#ef4444"
                      : selected.outstanding / selected.creditLimit > 0.75
                        ? "#f59e0b"
                        : "#10b981"
                  }
                />
                <div className="mt-2 flex items-center justify-between text-[11.5px]">
                  <span className="text-muted">Available</span>
                  <span className="tabular font-medium text-success">
                    {money(Math.max(0, selected.creditLimit - selected.outstanding))}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <div className="mb-2 text-[11.5px] font-semibold uppercase tracking-[0.07em] text-[#7c8aa0]">
                Recent orders
              </div>
              {customerOrders.length === 0 ? (
                <div className="rounded-lg border border-dashed border-line px-3 py-6 text-center text-[12px] text-muted">
                  No orders in this demo session.
                </div>
              ) : (
                <div className="divide-y divide-[#f0f2f7] rounded-lg border border-line">
                  {customerOrders.map((order) => (
                    <div key={order.id} className="flex items-center gap-3 px-3 py-2.5">
                      <span className="tabular text-[12px] font-medium">{order.id}</span>
                      <span className="text-[11.5px] text-muted">
                        {shortDate(order.createdAt)} · {money(order.total)}
                      </span>
                      <span className="ml-auto">
                        <StatusBadge status={order.status} />
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}

function Tile({
  icon,
  label,
  value,
  accent,
  hint,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  accent: string;
  hint?: string;
}) {
  return (
    <div className="card flex items-center gap-3 p-3.5">
      <div
        className="grid h-9 w-9 place-items-center rounded-lg"
        style={{ background: `${accent}12`, color: accent }}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#7c8aa0]">
          {label}
        </div>
        <div className="tabular truncate text-[17px] font-semibold tracking-[-0.02em] text-ink">
          {value}
        </div>
        {hint && <div className="truncate text-[10.5px] text-muted">{hint}</div>}
      </div>
    </div>
  );
}
