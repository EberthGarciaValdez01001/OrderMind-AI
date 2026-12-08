"use client";

import { money, shortDate, timeOnly } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Order } from "@/lib/types";
import { CHANNEL_META } from "@/lib/ui";
import { StatusBadge } from "@/components/ui";
import { ChevronRight, FileText, ImageIcon, MessageSquare, Mic } from "lucide-react";
import { useRouter } from "next/navigation";

export function ChannelIcon({
  channel,
  size = 13,
}: {
  channel: Order["channel"];
  size?: number;
}) {
  const map = {
    text: MessageSquare,
    audio: Mic,
    image: ImageIcon,
    pdf: FileText,
  } as const;
  const Icon = map[channel];
  return <Icon size={size} />;
}

export function OrderTable({
  orders,
  limit,
  emptyLabel = "No orders match this view.",
}: {
  orders: Order[];
  limit?: number;
  emptyLabel?: string;
}) {
  const router = useRouter();
  const { getCustomer } = useStore();
  const rows = limit ? orders.slice(0, limit) : orders;

  if (rows.length === 0) {
    return (
      <div className="px-5 py-12 text-center text-[12.5px] text-muted">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            <th>Order</th>
            <th>Customer</th>
            <th>Products</th>
            <th className="text-right">Total</th>
            <th>Status</th>
            <th>Date</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((order) => {
            const customer = getCustomer(order.customerId);
            const names = order.items
              .filter((i) => i.sku)
              .map((i) => i.name)
              .slice(0, 2);
            const rest = order.items.filter((i) => i.sku).length - names.length;
            const meta = CHANNEL_META[order.channel];
            return (
              <tr
                key={order.id}
                className="cursor-pointer"
                onClick={() => router.push(`/orders/${order.id}`)}
              >
                <td>
                  <div className="flex items-center gap-2.5">
                    <div
                      className="grid h-7 w-7 place-items-center rounded-md border border-line bg-[#f8fafc] text-[#64748b]"
                      title={meta.label}
                    >
                      <ChannelIcon channel={order.channel} />
                    </div>
                    <span className="tabular whitespace-nowrap text-[12.5px] font-semibold text-ink">
                      {order.id}
                    </span>
                  </div>
                </td>
                <td>
                  <div className="max-w-[165px] truncate text-[12.5px] font-medium text-ink">
                    {customer?.name}
                  </div>
                  <div className="text-[11px] text-muted">{customer?.city}</div>
                </td>
                <td>
                  <div className="max-w-[195px] truncate text-[12.5px] text-[#42526b]">
                    {names.join(", ")}
                    {rest > 0 ? ` +${rest}` : ""}
                  </div>
                  <div className="text-[11px] text-muted">
                    {order.items.length} line{order.items.length === 1 ? "" : "s"} ·{" "}
                    {meta.short}
                  </div>
                </td>
                <td className="tabular text-right text-[12.5px] font-medium text-ink">
                  {order.total > 0 ? money(order.total) : "—"}
                </td>
                <td>
                  <StatusBadge status={order.status} />
                </td>
                <td className="whitespace-nowrap">
                  <div className="text-[11.5px] text-[#42526b]">{shortDate(order.createdAt)}</div>
                  <div className="text-[10.5px] text-muted">{timeOnly(order.createdAt)}</div>
                </td>
                <td className="w-8 pr-3 text-right">
                  <ChevronRight size={15} className="ml-auto text-[#b6c0d0]" />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
