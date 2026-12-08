export type OrderStatus =
  | "pending_approval"
  | "approved"
  | "registered"
  | "held"
  | "clarification"
  | "partial"
  | "rejected";

export type Channel = "text" | "audio" | "image" | "pdf";

export type Language = "es" | "en";

export type ItemStatus = "matched" | "ambiguous" | "unmatched" | "partial";

export interface Product {
  sku: string;
  name: string;
  category: string;
  unit: string;
  price: number;
  stock: number;
  minStock: number;
  supplier: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  name: string;
  contact: string;
  email: string;
  phone: string;
  city: string;
  language: Language;
  creditLimit: number;
  outstanding: number;
  status: "active" | "review" | "blocked";
  orders: number;
  since: string;
}

export interface OrderItem {
  requested: string;
  sku: string | null;
  name: string;
  qty: number;
  requestedQty: number;
  unitPrice: number;
  confidence: number;
  status: ItemStatus;
  explanation: string;
}

export interface Decision {
  rule: string;
  title: string;
  reason: string;
}

export interface TimelineStep {
  key: string;
  label: string;
  detail: string;
  at: string;
  state: "done" | "warn" | "blocked";
}

export interface Order {
  id: string;
  customerId: string;
  status: OrderStatus;
  channel: Channel;
  language: Language;
  createdAt: string;
  updatedAt: string;
  total: number;
  confidence: number;
  items: OrderItem[];
  originalText: string;
  extractedText: string;
  decision: Decision;
  outbound: string;
  guard: string;
  timeline: TimelineStep[];
  flags: string[];
}

export interface Agent {
  id: string;
  name: string;
  role: string;
  status: "active" | "paused" | "degraded";
  description: string;
  lastRun: string;
  tasks: number;
  accuracy: number;
  latency: string;
  icon: "scan" | "boxes" | "scale" | "shield";
  accent: "blue" | "violet" | "emerald" | "amber";
  activity: number[];
}

export type LogType =
  | "intake"
  | "extract"
  | "match"
  | "inventory"
  | "rules"
  | "approval"
  | "guard"
  | "system";

export interface LogEntry {
  id: string;
  at: string;
  orderId?: string;
  type: LogType;
  title: string;
  detail: string;
  actor: string;
  result: "success" | "warning" | "blocked";
}

export interface Toast {
  id: string;
  title: string;
  description?: string;
  tone: "success" | "error" | "info" | "warning";
}

export interface VolumePoint {
  day: string;
  processed: number;
  approved: number;
  held: number;
}

export interface ChannelPoint {
  name: string;
  value: number;
  color: string;
}
