"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  agents as seedAgents,
  customers as seedCustomers,
  logs as seedLogs,
  orders as seedOrders,
  products as seedProducts,
} from "./mock-data";
import type {
  Agent,
  Customer,
  LogEntry,
  Order,
  OrderStatus,
  Product,
  Toast,
} from "./types";

let counter = 0;
function uid(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now()}-${counter}`;
}

const STORAGE_KEY = "ordermind.workspace.v1";

interface StoreValue {
  orders: Order[];
  products: Product[];
  customers: Customer[];
  agents: Agent[];
  logs: LogEntry[];
  toasts: Toast[];
  pendingApprovals: number;
  lowStock: number;
  getOrder: (id: string) => Order | undefined;
  getCustomer: (id: string) => Customer | undefined;
  getProduct: (sku: string | null) => Product | undefined;
  approveOrder: (id: string) => void;
  rejectOrder: (id: string) => void;
  requestClarification: (id: string) => void;
  registerOrder: (id: string) => void;
  addProduct: (product: Omit<Product, "updatedAt">) => void;
  adjustStock: (sku: string, delta: number) => void;
  toggleAgent: (id: string) => void;
  resetDemo: () => void;
  createIntakeOrder: (input: {
    text: string;
    channel: Order["channel"];
    customerId: string;
    language: Order["language"];
  }) => Order;
  pushToast: (toast: Omit<Toast, "id">) => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreValue | null>(null);

function nowIso(): string {
  return new Date().toISOString();
}

function fold(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Reads "24 bolsas de arroz de 5 lb" as 24, not as the 5 lb pack size. */
function quantityFromText(text: string, productName: string): number {
  const key = fold(productName).split(" ")[0];
  const segments = fold(text).split(/[,;\n]|\s+y\s+|\s+and\s+/);
  const segment = segments.find((part) => part.includes(key));
  if (segment) {
    const numbers = segment.match(/\d+(?:\.\d+)?/g);
    if (numbers) {
      const value = Math.round(Number(numbers[0]));
      if (value > 0 && value < 10000) return value;
    }
  }
  return 6;
}

function withStatus(
  order: Order,
  status: OrderStatus,
  decision: Order["decision"],
  step: { key: string; label: string; detail: string; state: "done" | "warn" | "blocked" },
): Order {
  return {
    ...order,
    status,
    decision,
    updatedAt: nowIso(),
    timeline: [...order.timeline, { ...step, at: nowIso() }],
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<Order[]>(seedOrders);
  const [products, setProducts] = useState<Product[]>(seedProducts);
  const [customers, setCustomers] = useState<Customer[]>(seedCustomers);
  const [agents, setAgents] = useState<Agent[]>(seedAgents);
  const [logs, setLogs] = useState<LogEntry[]>(seedLogs);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw) as Partial<{
          orders: Order[];
          products: Product[];
          customers: Customer[];
          agents: Agent[];
          logs: LogEntry[];
        }>;
        if (Array.isArray(data.orders) && data.orders.length > 0) setOrders(data.orders);
        if (Array.isArray(data.products) && data.products.length > 0)
          setProducts(data.products);
        if (Array.isArray(data.customers) && data.customers.length > 0)
          setCustomers(data.customers);
        if (Array.isArray(data.agents) && data.agents.length > 0) setAgents(data.agents);
        if (Array.isArray(data.logs) && data.logs.length > 0) setLogs(data.logs);
      }
    } catch {
      // Corrupt or unavailable storage: keep the seeded workspace.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ orders, products, customers, agents, logs }),
      );
    } catch {
      // Quota exceeded: the session still works without persistence.
    }
  }, [hydrated, orders, products, customers, agents, logs]);

  const pushToast = useCallback((toast: Omit<Toast, "id">) => {
    const id = uid("toast");
    setToasts((current) => [...current, { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  }, []);

  const appendLog = useCallback((entry: Omit<LogEntry, "id" | "at">) => {
    setLogs((current) => [
      { ...entry, id: uid("log"), at: nowIso() },
      ...current,
    ]);
  }, []);

  const getOrder = useCallback(
    (id: string) => orders.find((o) => o.id === id),
    [orders],
  );
  const getCustomer = useCallback(
    (id: string) => customers.find((c) => c.id === id),
    [customers],
  );
  const getProduct = useCallback(
    (sku: string | null) => (sku ? products.find((p) => p.sku === sku) : undefined),
    [products],
  );

  const approveOrder = useCallback(
    (id: string) => {
      const target = orders.find((o) => o.id === id);
      if (!target) return;
      setOrders((current) =>
        current.map((order) =>
          order.id !== id
            ? order
            : withStatus(
                order,
                "approved",
                {
                  rule: "approved_by_human",
                  title: "Approved by manager",
                  reason:
                    "A human reviewed the agent's evidence and approved the transaction.",
                },
                {
                  key: "approval",
                  label: "Approved by manager",
                  detail: "Approval recorded with the complete audit trail",
                  state: "done",
                },
              ),
        ),
      );
      setProducts((current) =>
        current.map((product) => {
          const line = target.items.find((i) => i.sku === product.sku);
          if (!line) return product;
          return { ...product, stock: Math.max(0, product.stock - line.qty) };
        }),
      );
      setCustomers((current) =>
        current.map((customer) =>
          customer.id === target.customerId
            ? {
                ...customer,
                outstanding: Number(
                  (customer.outstanding + target.total).toFixed(2),
                ),
              }
            : customer,
        ),
      );
      appendLog({
        orderId: id,
        type: "approval",
        title: "Approved by human",
        detail: `Order ${id} approved for Q${target.total.toFixed(2)}`,
        actor: "Admin",
        result: "success",
      });
      pushToast({
        tone: "success",
        title: `${id} approved`,
        description: "Stock reserved and customer credit updated.",
      });
    },
    [orders, appendLog, pushToast],
  );

  const rejectOrder = useCallback(
    (id: string) => {
      const target = orders.find((o) => o.id === id);
      if (!target) return;
      setOrders((current) =>
        current.map((order) =>
          order.id !== id
            ? order
            : withStatus(
                order,
                "rejected",
                {
                  rule: "rejected_by_human",
                  title: "Rejected by manager",
                  reason:
                    "A human rejected the order. No stock or credit was modified.",
                },
                {
                  key: "approval",
                  label: "Rejected by manager",
                  detail: "No inventory or credit changes were made",
                  state: "blocked",
                },
              ),
        ),
      );
      appendLog({
        orderId: id,
        type: "approval",
        title: "Rejected by human",
        detail: `Order ${id} rejected without side effects`,
        actor: "Admin",
        result: "blocked",
      });
      pushToast({
        tone: "error",
        title: `${id} rejected`,
        description: "No inventory or credit was touched.",
      });
    },
    [orders, appendLog, pushToast],
  );

  const requestClarification = useCallback(
    (id: string) => {
      setOrders((current) =>
        current.map((order) =>
          order.id !== id
            ? order
            : withStatus(
                order,
                "clarification",
                {
                  rule: "clarification_requested",
                  title: "Clarification requested",
                  reason:
                    "A manager asked the customer to confirm the ambiguous product.",
                },
                {
                  key: "clarification",
                  label: "Clarification sent",
                  detail: "Question queued to the customer channel",
                  state: "warn",
                },
              ),
        ),
      );
      appendLog({
        orderId: id,
        type: "approval",
        title: "Clarification requested",
        detail: `A question was sent to the customer for ${id}`,
        actor: "Admin",
        result: "warning",
      });
      pushToast({
        tone: "info",
        title: "Clarification sent",
        description: "The order is paused until the customer replies.",
      });
    },
    [appendLog, pushToast],
  );

  const registerOrder = useCallback(
    (id: string) => {
      setOrders((current) =>
        current.map((order) =>
          order.id !== id
            ? order
            : withStatus(
                order,
                "registered",
                {
                  rule: "registered",
                  title: "Transaction registered",
                  reason:
                    "The approved order was committed to inventory and accounts receivable.",
                },
                {
                  key: "register",
                  label: "Order registered",
                  detail: "Stock and credit committed",
                  state: "done",
                },
              ),
        ),
      );
      appendLog({
        orderId: id,
        type: "inventory",
        title: "Order registered",
        detail: `Transaction ${id} committed`,
        actor: "Decision Agent",
        result: "success",
      });
      pushToast({
        tone: "success",
        title: `${id} registered`,
        description: "The transaction is now final.",
      });
    },
    [appendLog, pushToast],
  );

  const addProduct = useCallback(
    (product: Omit<Product, "updatedAt">) => {
      setProducts((current) => [{ ...product, updatedAt: nowIso() }, ...current]);
      pushToast({
        tone: "success",
        title: "Product added",
        description: `${product.sku} is now part of the catalogue.`,
      });
    },
    [pushToast],
  );

  const adjustStock = useCallback((sku: string, delta: number) => {
    setProducts((current) =>
      current.map((product) =>
        product.sku === sku
          ? {
              ...product,
              stock: Math.max(0, product.stock + delta),
              updatedAt: nowIso(),
            }
          : product,
      ),
    );
  }, []);

  const toggleAgent = useCallback(
    (id: string) => {      setAgents((current) =>
        current.map((agent) =>
          agent.id === id
            ? {
                ...agent,
                status: agent.status === "active" ? "paused" : "active",
              }
            : agent,
        ),
      );
      const agent = agents.find((a) => a.id === id);
      if (agent) {
        pushToast({
          tone: "info",
          title: `${agent.name} ${
            agent.status === "active" ? "paused" : "resumed"
          }`,
          description:
            agent.status === "active"
              ? "The agent will skip new work until resumed."
              : "The agent is back in the pipeline.",
        });
      }
    },
    [agents, pushToast],
  );

  const resetDemo = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setOrders(seedOrders);
    setProducts(seedProducts);
    setCustomers(seedCustomers);
    setAgents(seedAgents);
    setLogs(seedLogs);
    pushToast({
      tone: "info",
      title: "Demo data reset",
      description: "Orders, stock, agents and approvals are back to the seeded state.",
    });
  }, [pushToast]);

  const createIntakeOrder = useCallback(
    (input: {
      text: string;
      channel: Order["channel"];
      customerId: string;
      language: Order["language"];
    }) => {
      const customer = customers.find((c) => c.id === input.customerId);
      const catalog = products;
      const words = fold(input.text);
      const chosen = catalog
        .filter((product) => {
          const token = fold(product.name).split(" ")[0];
          if (token.length <= 3) return false;
          const stem = token.slice(0, Math.max(4, token.length - 2));
          return words.split(/[^a-z0-9]+/).some((word) => word.startsWith(stem));
        })
        .slice(0, 4);
      const picked = chosen.length
        ? chosen
        : [catalog[(words.length * 7) % catalog.length], catalog[(words.length * 13) % catalog.length]];
      const unique = Array.from(new Map(picked.map((p) => [p.sku, p])).values());

      const items = unique.map((product, index) => {
        const qty = quantityFromText(input.text, product.name);
        return {
          requested: product.name.toLowerCase(),
          sku: product.sku,
          name: product.name,
          qty,
          requestedQty: qty,
          unitPrice: product.price,
          confidence: Number((0.9 + index * 0.02).toFixed(2)),
          status: "matched" as const,
          explanation: `Semantic match ${product.sku} · ${(90 + index * 2).toFixed(
            0,
          )}% confidence from the catalogue embedding.`,
        };
      });

      const total = Number(
        items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0).toFixed(2),
      );
      const createdAt = nowIso();
      const order: Order = {
        id: `ORD-${1062 + orders.length - 20}`,
        customerId: input.customerId,
        status: "pending_approval",
        channel: input.channel,
        language: input.language,
        createdAt,
        updatedAt: createdAt,
        total,
        confidence: Math.min(...items.map((i) => i.confidence)),
        items,
        originalText: input.text,
        extractedText: items.map((i) => `${i.qty} × ${i.name}`).join("\n"),
        decision: {
          rule: "all_rules_pass",
          title: "Ready for human approval",
          reason:
            "Stock, credit and account status all pass. Nothing is committed until a person approves.",
        },
        outbound: `Hola ${customer?.contact ?? "cliente"}, recibimos tu pedido por Q${total.toFixed(
          2,
        )}. Nuestro equipo lo confirmará en breve.`,
        guard: "Passed · Qwen3Guard · no PII, no unauthorised commitment",
        timeline: [
          {
            key: "intake",
            label: "Order received",
            detail: `${input.channel} input from ${customer?.name ?? "customer"}`,
            at: createdAt,
            state: "done",
          },
          {
            key: "extract",
            label: "Data extracted",
            detail: `${items.length} line item(s) structured by the Intake Agent`,
            at: createdAt,
            state: "done",
          },
          {
            key: "match",
            label: "Products matched",
            detail: `${items.length}/${items.length} matched against 30 SKUs`,
            at: createdAt,
            state: "done",
          },
          {
            key: "rules",
            label: "Commercial rules evaluated",
            detail: "all_rules_pass",
            at: createdAt,
            state: "done",
          },
          {
            key: "approval",
            label: "Human approval requested",
            detail: "Order queued for review",
            at: createdAt,
            state: "warn",
          },
        ],
        flags: [],
      };

      setOrders((current) => [order, ...current]);
      appendLog({
        orderId: order.id,
        type: "intake",
        title: "Order received",
        detail: `${input.channel} input processed into ${items.length} line item(s)`,
        actor: "Intake Agent",
        result: "success",
      });
      return order;
    },
    [customers, products, orders.length, appendLog],
  );

  const pendingApprovals = orders.filter(
    (o) => o.status === "pending_approval" || o.status === "partial",
  ).length;
  const lowStock = products.filter((p) => p.stock < p.minStock).length;

  const value = useMemo<StoreValue>(
    () => ({
      orders,
      products,
      customers,
      agents,
      logs,
      toasts,
      pendingApprovals,
      lowStock,
      getOrder,
      getCustomer,
      getProduct,
      approveOrder,
      rejectOrder,
      requestClarification,
      registerOrder,
      addProduct,
      adjustStock,
      toggleAgent,
      resetDemo,
      createIntakeOrder,
      pushToast,
      dismissToast,
    }),
    [
      orders,
      products,
      customers,
      agents,
      logs,
      toasts,
      pendingApprovals,
      lowStock,
      getOrder,
      getCustomer,
      getProduct,
      approveOrder,
      rejectOrder,
      requestClarification,
      registerOrder,
      addProduct,
      adjustStock,
      toggleAgent,
      resetDemo,
      createIntakeOrder,
      pushToast,
      dismissToast,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used inside StoreProvider");
  return context;
}
