import type { Channel, OrderStatus } from "./types";

export type Tone = "blue" | "green" | "amber" | "red" | "violet" | "slate";

export const STATUS_META: Record<
  OrderStatus,
  { label: string; tone: Tone; dot: string; description: string }
> = {
  pending_approval: {
    label: "Pending approval",
    tone: "blue",
    dot: "#3b82f6",
    description: "Agent finished; waiting for a human decision.",
  },
  approved: {
    label: "Approved",
    tone: "green",
    dot: "#10b981",
    description: "A manager approved the transaction.",
  },
  registered: {
    label: "Registered",
    tone: "green",
    dot: "#059669",
    description: "Approved and committed to inventory and credit.",
  },
  held: {
    label: "Held",
    tone: "red",
    dot: "#ef4444",
    description: "A commercial rule blocks the order.",
  },
  clarification: {
    label: "Needs clarification",
    tone: "amber",
    dot: "#f59e0b",
    description: "The agent asked instead of guessing.",
  },
  partial: {
    label: "Partial",
    tone: "violet",
    dot: "#8b5cf6",
    description: "Part of the order can ship today.",
  },
  rejected: {
    label: "Rejected",
    tone: "slate",
    dot: "#94a3b8",
    description: "A human rejected the order.",
  },
};

export const CHANNEL_META: Record<
  Channel,
  { label: string; short: string; icon: "message" | "mic" | "image" | "file" }
> = {
  text: { label: "Text message", short: "Text", icon: "message" },
  audio: { label: "Voice note", short: "Audio", icon: "mic" },
  image: { label: "Handwritten photo", short: "Image", icon: "image" },
  pdf: { label: "PDF purchase order", short: "PDF", icon: "file" },
};

export const CATEGORY_TONE: Record<string, string> = {
  Abarrotes: "#3b82f6",
  Bebidas: "#06b6d4",
  Limpieza: "#8b5cf6",
  Lácteos: "#f59e0b",
  Snacks: "#ec4899",
  Condimentos: "#10b981",
};

export const NAV = [
  { href: "/overview", label: "Overview", icon: "layout", section: "Workspace" },
  { href: "/orders", label: "Orders", icon: "package", section: "Workspace" },
  { href: "/intake", label: "AI Processing", icon: "sparkles", section: "Workspace" },
  { href: "/inventory", label: "Inventory", icon: "boxes", section: "Operations" },
  { href: "/customers", label: "Customers", icon: "users", section: "Operations" },
  { href: "/approvals", label: "Approvals", icon: "check", section: "Operations", badgeKey: "approvals" },
  { href: "/agents", label: "AI Agents", icon: "cpu", section: "Intelligence" },
  { href: "/logs", label: "Activity Logs", icon: "history", section: "Intelligence" },
  { href: "/settings", label: "Settings", icon: "settings", section: "System" },
] as const;

export const PAGE_META: Record<string, { title: string; subtitle: string }> = {
  "/overview": {
    title: "Overview",
    subtitle: "Your intelligent order operations at a glance",
  },
  "/orders": {
    title: "Orders",
    subtitle: "Every order the agents have touched, with its evidence",
  },
  "/intake": {
    title: "AI Order Intake",
    subtitle: "Turn any incoming message into a structured transaction",
  },
  "/inventory": {
    title: "Inventory",
    subtitle: "Live stock levels across the 30-SKU catalogue",
  },
  "/customers": {
    title: "Customers",
    subtitle: "Accounts, credit exposure and ordering behaviour",
  },
  "/approvals": {
    title: "Approvals",
    subtitle: "Nothing that commits money is confirmed without a human",
  },
  "/agents": {
    title: "AI Agents",
    subtitle: "The four specialists behind every order",
  },
  "/logs": {
    title: "Activity Logs",
    subtitle: "A complete audit trail of what the system read, decided and changed",
  },
  "/settings": {
    title: "Settings",
    subtitle: "Workspace, AI thresholds and integrations",
  },
};
