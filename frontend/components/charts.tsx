"use client";

import type { ChannelPoint, VolumePoint } from "@/lib/types";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const axis = {
  tick: { fill: "#8b97ab", fontSize: 11 },
  axisLine: false,
  tickLine: false,
} as const;

export function VolumeChart({ data }: { data: VolumePoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={224}>
      <AreaChart data={data} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="gProcessed" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.22} />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gApproved" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.16} />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#eef1f7" vertical={false} />
        <XAxis dataKey="day" {...axis} dy={6} />
        <YAxis {...axis} width={38} />
        <Tooltip
          cursor={{ stroke: "#c7d2fe", strokeDasharray: "4 4" }}
          contentStyle={{
            borderRadius: 10,
            border: "1px solid #e7eaf2",
            boxShadow: "0 12px 30px -12px rgba(15,23,42,.25)",
            fontSize: 12,
          }}
        />
        <Area
          type="monotone"
          dataKey="processed"
          name="Processed"
          stroke="#3b82f6"
          strokeWidth={2}
          fill="url(#gProcessed)"
          dot={false}
          activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
        />
        <Area
          type="monotone"
          dataKey="approved"
          name="Approved"
          stroke="#8b5cf6"
          strokeWidth={2}
          fill="url(#gApproved)"
          dot={false}
          activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function ChannelDonut({
  data,
  total,
}: {
  data: ChannelPoint[];
  total: number;
}) {
  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={188}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={56}
            outerRadius={78}
            paddingAngle={3}
            strokeWidth={0}
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              borderRadius: 10,
              border: "1px solid #e7eaf2",
              boxShadow: "0 12px 30px -12px rgba(15,23,42,.25)",
              fontSize: 12,
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <div className="tabular text-[24px] font-semibold tracking-[-0.03em]">
          {total}
        </div>
        <div className="text-[10px] uppercase tracking-[0.12em] text-muted">
          orders
        </div>
      </div>
    </div>
  );
}

export function StatusBars({
  data,
}: {
  data: Array<{ name: string; value: number; color: string }>;
}) {
  return (
    <ResponsiveContainer width="100%" height={190}>
      <BarChart data={data} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}>
        <CartesianGrid stroke="#eef1f7" vertical={false} />
        <XAxis dataKey="name" {...axis} dy={6} interval={0} />
        <YAxis {...axis} width={36} allowDecimals={false} />
        <Tooltip
          cursor={{ fill: "rgba(59,130,246,.05)" }}
          contentStyle={{
            borderRadius: 10,
            border: "1px solid #e7eaf2",
            boxShadow: "0 12px 30px -12px rgba(15,23,42,.25)",
            fontSize: 12,
          }}
        />
        <Bar dataKey="value" name="Orders" radius={[5, 5, 0, 0]} maxBarSize={34}>
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
