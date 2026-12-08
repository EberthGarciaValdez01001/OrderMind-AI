import type {
  Agent,
  Channel,
  ChannelPoint,
  LogEntry,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  Customer,
  TimelineStep,
  VolumePoint,
} from "./types";

/** Fixed clock so server and client render identical strings. */
export const NOW = new Date("2026-12-03T15:30:00-06:00").getTime();

function hoursAgo(hours: number): string {
  return new Date(NOW - hours * 3_600_000).toISOString();
}

function minutesAfter(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * 60_000).toISOString();
}

export const products: Product[] = [
  { sku: "ABR-001", name: "Arroz Blanco 5 lb", category: "Abarrotes", unit: "Bolsa", price: 32.5, stock: 120, minStock: 40, supplier: "Molinos del Valle", updatedAt: hoursAgo(26) },
  { sku: "ABR-002", name: "Frijol Negro 5 lb", category: "Abarrotes", unit: "Bolsa", price: 45.0, stock: 78, minStock: 30, supplier: "Agrocentral S.A.", updatedAt: hoursAgo(26) },
  { sku: "ABR-003", name: "Azúcar Refinada 5 lb", category: "Abarrotes", unit: "Bolsa", price: 28.75, stock: 150, minStock: 50, supplier: "Ingenio Magdalena", updatedAt: hoursAgo(50) },
  { sku: "ABR-004", name: "Harina de Trigo 5 lb", category: "Abarrotes", unit: "Bolsa", price: 26.0, stock: 64, minStock: 25, supplier: "Molinos del Valle", updatedAt: hoursAgo(50) },
  { sku: "ABR-005", name: "Aceite Vegetal 1 L", category: "Abarrotes", unit: "Botella", price: 18.9, stock: 42, minStock: 60, supplier: "Oleica Guatemala", updatedAt: hoursAgo(8) },
  { sku: "ABR-006", name: "Pasta Espagueti 500 g", category: "Abarrotes", unit: "Paquete", price: 12.5, stock: 95, minStock: 30, supplier: "Pastas del Istmo", updatedAt: hoursAgo(50) },
  { sku: "ABR-007", name: "Sal Yodada 1 kg", category: "Abarrotes", unit: "Unidad", price: 8.4, stock: 300, minStock: 80, supplier: "Salinas del Pacífico", updatedAt: hoursAgo(74) },
  { sku: "ABR-008", name: "Avena 500 g", category: "Abarrotes", unit: "Paquete", price: 16.75, stock: 45, minStock: 20, supplier: "Granos de Oro", updatedAt: hoursAgo(74) },
  { sku: "ABR-009", name: "Café Molido 500 g", category: "Abarrotes", unit: "Paquete", price: 58.0, stock: 11, minStock: 15, supplier: "Finca El Bosque", updatedAt: hoursAgo(5) },
  { sku: "ABR-010", name: "Salsa de Tomate 400 g", category: "Abarrotes", unit: "Frasco", price: 14.25, stock: 70, minStock: 25, supplier: "Conservas Chapinas", updatedAt: hoursAgo(50) },
  { sku: "BEB-001", name: "Agua Purificada 1.5 L", category: "Bebidas", unit: "Botella", price: 7.5, stock: 480, minStock: 120, supplier: "Manantial Azul", updatedAt: hoursAgo(8) },
  { sku: "BEB-002", name: "Refresco Cola 2 L", category: "Bebidas", unit: "Botella", price: 22.0, stock: 180, minStock: 60, supplier: "Embotelladora Central", updatedAt: hoursAgo(8) },
  { sku: "BEB-003", name: "Jugo de Naranja 1 L", category: "Bebidas", unit: "Botella", price: 19.5, stock: 54, minStock: 20, supplier: "Citrícola del Sur", updatedAt: hoursAgo(26) },
  { sku: "BEB-004", name: "Bebida Energética 500 ml", category: "Bebidas", unit: "Lata", price: 15.0, stock: 90, minStock: 30, supplier: "Embotelladora Central", updatedAt: hoursAgo(26) },
  { sku: "BEB-005", name: "Café Instantáneo 200 g", category: "Bebidas", unit: "Frasco", price: 42.0, stock: 26, minStock: 12, supplier: "Finca El Bosque", updatedAt: hoursAgo(50) },
  { sku: "LIM-001", name: "Detergente en Polvo 1 kg", category: "Limpieza", unit: "Bolsa", price: 34.0, stock: 75, minStock: 25, supplier: "Química del Valle", updatedAt: hoursAgo(26) },
  { sku: "LIM-002", name: "Jabón de Barra 150 g", category: "Limpieza", unit: "Unidad", price: 9.8, stock: 240, minStock: 80, supplier: "Química del Valle", updatedAt: hoursAgo(50) },
  { sku: "LIM-003", name: "Cloro 1 L", category: "Limpieza", unit: "Botella", price: 13.5, stock: 110, minStock: 40, supplier: "Química del Valle", updatedAt: hoursAgo(50) },
  { sku: "LIM-004", name: "Papel Higiénico 4 rollos", category: "Limpieza", unit: "Paquete", price: 21.9, stock: 130, minStock: 45, supplier: "Papelera Nacional", updatedAt: hoursAgo(74) },
  { sku: "LIM-005", name: "Limpiador Multiuso 1 L", category: "Limpieza", unit: "Botella", price: 17.25, stock: 62, minStock: 20, supplier: "Química del Valle", updatedAt: hoursAgo(74) },
  { sku: "LAC-001", name: "Leche Entera 1 L", category: "Lácteos", unit: "Caja", price: 12.9, stock: 160, minStock: 60, supplier: "Lácteos de Occidente", updatedAt: hoursAgo(5) },
  { sku: "LAC-002", name: "Queso Fresco 500 g", category: "Lácteos", unit: "Unidad", price: 38.5, stock: 12, minStock: 15, supplier: "Lácteos de Occidente", updatedAt: hoursAgo(5) },
  { sku: "LAC-003", name: "Crema 250 ml", category: "Lácteos", unit: "Frasco", price: 16.0, stock: 9, minStock: 15, supplier: "Lácteos de Occidente", updatedAt: hoursAgo(5) },
  { sku: "LAC-004", name: "Yogurt Natural 1 L", category: "Lácteos", unit: "Botella", price: 23.5, stock: 14, minStock: 20, supplier: "Lácteos de Occidente", updatedAt: hoursAgo(5) },
  { sku: "SNP-001", name: "Galletas de Soda 300 g", category: "Snacks", unit: "Paquete", price: 11.2, stock: 140, minStock: 40, supplier: "Snacks Centroamérica", updatedAt: hoursAgo(50) },
  { sku: "SNP-002", name: "Papas Fritas 150 g", category: "Snacks", unit: "Paquete", price: 13.75, stock: 90, minStock: 30, supplier: "Snacks Centroamérica", updatedAt: hoursAgo(50) },
  { sku: "SNP-003", name: "Chocolate en Barra 40 g", category: "Snacks", unit: "Unidad", price: 8.9, stock: 260, minStock: 80, supplier: "Dulces del Trópico", updatedAt: hoursAgo(74) },
  { sku: "CON-001", name: "Salsa Picante 150 ml", category: "Condimentos", unit: "Frasco", price: 12.0, stock: 48, minStock: 20, supplier: "Conservas Chapinas", updatedAt: hoursAgo(74) },
  { sku: "CON-002", name: "Sopa Instantánea 70 g", category: "Condimentos", unit: "Paquete", price: 9.25, stock: 200, minStock: 60, supplier: "Conservas Chapinas", updatedAt: hoursAgo(74) },
  { sku: "CON-003", name: "Mayonesa 400 g", category: "Condimentos", unit: "Frasco", price: 24.75, stock: 40, minStock: 18, supplier: "Conservas Chapinas", updatedAt: hoursAgo(50) },
];

export const customers: Customer[] = [
  { id: "C-001", name: "Distribuidora La Económica", contact: "Ana Morales", email: "ana@laeconomica.gt", phone: "+502 5551 2040", city: "Ciudad de Guatemala", language: "es", creditLimit: 85000, outstanding: 31200, status: "active", orders: 142, since: "2023-04-12" },
  { id: "C-002", name: "Supermercado El Ahorro", contact: "Carlos Méndez", email: "compras@elahorro.gt", phone: "+502 5552 8811", city: "Mixco", language: "es", creditLimit: 120000, outstanding: 54000, status: "active", orders: 208, since: "2022-09-03" },
  { id: "C-003", name: "Tienda Doña Marta", contact: "Marta López", email: "marta.lopez@gmail.com", phone: "+502 5553 1092", city: "Villa Nueva", language: "es", creditLimit: 35000, outstanding: 12400, status: "active", orders: 96, since: "2023-11-20" },
  { id: "C-004", name: "Abarrotería San José", contact: "José Ramírez", email: "sanjose@abarrotes.gt", phone: "+502 5554 3320", city: "Quetzaltenango", language: "es", creditLimit: 60000, outstanding: 18200, status: "active", orders: 118, since: "2023-02-14" },
  { id: "C-005", name: "Comercial Los Pinos", contact: "Luis Castillo", email: "luis@lospinos.gt", phone: "+502 5555 7744", city: "Zona 10", language: "es", creditLimit: 95000, outstanding: 88000, status: "review", orders: 87, since: "2022-12-01" },
  { id: "C-006", name: "Market Express Xela", contact: "Andrea Fuentes", email: "andrea@marketxela.gt", phone: "+502 5556 2210", city: "Quetzaltenango", language: "es", creditLimit: 70000, outstanding: 15600, status: "active", orders: 64, since: "2024-01-09" },
  { id: "C-007", name: "Mini Súper La Bendición", contact: "Rosa Chávez", email: "rosachavez@gmail.com", phone: "+502 5557 9031", city: "Amatitlán", language: "es", creditLimit: 25000, outstanding: 9800, status: "active", orders: 51, since: "2024-03-22" },
  { id: "C-008", name: "Despensa Familiar Zona 5", contact: "Pedro Gómez", email: "pedro@despensaz5.gt", phone: "+502 5558 4477", city: "Zona 5", language: "es", creditLimit: 45000, outstanding: 45000, status: "blocked", orders: 39, since: "2023-07-30" },
  { id: "C-009", name: "Almacén Central", contact: "Sofía Herrera", email: "sofia@almacencentral.gt", phone: "+502 5559 1188", city: "Zona 1", language: "es", creditLimit: 150000, outstanding: 63000, status: "active", orders: 264, since: "2021-05-17" },
  { id: "C-010", name: "Tienda El Sol", contact: "Miguel Ángel Toc", email: "elsol@tienda.gt", phone: "+502 5560 6622", city: "Chimaltenango", language: "es", creditLimit: 30000, outstanding: 7300, status: "active", orders: 43, since: "2024-06-11" },
  { id: "C-011", name: "Supermercados del Valle", contact: "Elena Xicará", email: "elena@delvalle.gt", phone: "+502 5561 3399", city: "Sacatepéquez", language: "es", creditLimit: 110000, outstanding: 40500, status: "active", orders: 176, since: "2022-03-08" },
  { id: "C-012", name: "Comedor Familiar López", contact: "Gloria López", email: "comedorlopez@gmail.com", phone: "+502 5562 8844", city: "Zona 7", language: "es", creditLimit: 20000, outstanding: 21000, status: "review", orders: 28, since: "2024-08-19" },
];

const bySku = new Map(products.map((p) => [p.sku, p]));
const byCustomer = new Map(customers.map((c) => [c.id, c]));

function customerOf(id: string): Customer {
  const customer = byCustomer.get(id);
  if (!customer) throw new Error(`Unknown customer ${id}`);
  return customer;
}

function item(
  sku: string,
  qty: number,
  overrides: Partial<OrderItem> = {},
): OrderItem {
  const product = bySku.get(sku);
  if (!product) throw new Error(`Unknown SKU ${sku}`);
  return {
    requested: product.name,
    sku,
    name: product.name,
    qty,
    requestedQty: qty,
    unitPrice: product.price,
    confidence: 0.97,
    status: "matched",
    explanation: `Exact catalogue match on ${sku}.`,
    ...overrides,
  };
}

function orderTotal(items: OrderItem[]): number {
  return Number(
    items
      .filter((i) => i.status === "matched" || i.status === "partial")
      .reduce((sum, i) => sum + i.qty * i.unitPrice, 0)
      .toFixed(2),
  );
}

const DEFAULT_DECISION: Record<OrderStatus, { rule: string; title: string; reason: string }> = {
  pending_approval: {
    rule: "all_rules_pass",
    title: "Ready for human approval",
    reason:
      "Stock, credit and account status all pass. Nothing is committed until a person approves.",
  },
  approved: {
    rule: "approved_by_human",
    title: "Approved by manager",
    reason: "A human approved the order after reviewing the agent's evidence.",
  },
  registered: {
    rule: "registered",
    title: "Transaction registered",
    reason: "Approved order was registered and inventory was updated.",
  },
  held: {
    rule: "credit_limit",
    title: "Held by a commercial rule",
    reason: "A commercial rule blocks this order until a manager decides.",
  },
  clarification: {
    rule: "ambiguous_match",
    title: "Clarification requested",
    reason: "The agent found more than one plausible product and asked instead of guessing.",
  },
  partial: {
    rule: "insufficient_stock",
    title: "Partial fulfillment proposed",
    reason: "Only part of the requested quantity is in stock; the rest is backordered.",
  },
  rejected: {
    rule: "rejected_by_human",
    title: "Rejected by manager",
    reason: "A human rejected the order. No stock or credit was touched.",
  },
};

function buildTimeline(
  id: string,
  customer: Customer,
  channel: Channel,
  createdAt: string,
  items: OrderItem[],
  status: OrderStatus,
  decision: { rule: string; title: string },
): TimelineStep[] {
  const matched = items.filter((i) => i.status === "matched" || i.status === "partial").length;
  const warn = status === "held" || status === "clarification" || status === "partial";
  const channelLabel: Record<Channel, string> = {
    text: "Text message",
    audio: "Voice note",
    image: "Handwritten photo",
    pdf: "PDF purchase order",
  };
  const models: Record<Channel, string> = {
    text: "Qwen3.8 · structured extraction",
    audio: "Whisper large v3 turbo · transcription",
    image: "LightOnOCR-3 · OCR",
    pdf: "Docling · document to markdown",
  };
  const steps: TimelineStep[] = [
    { key: "intake", label: "Order received", detail: `${channelLabel[channel]} from ${customer.name}`, at: createdAt, state: "done" },
    { key: "ingest", label: "Input processed", detail: models[channel], at: minutesAfter(createdAt, 1), state: "done" },
    { key: "extract", label: "Data extracted", detail: `${items.length} line item(s) converted to typed fields`, at: minutesAfter(createdAt, 2), state: "done" },
    { key: "match", label: "Products matched", detail: `${matched}/${items.length} matched against 30 SKUs`, at: minutesAfter(createdAt, 3), state: matched === items.length ? "done" : "warn" },
    { key: "inventory", label: "Inventory checked", detail: items.some((i) => i.status === "partial") ? "Short stock detected on at least one line" : "All requested quantities available", at: minutesAfter(createdAt, 4), state: items.some((i) => i.status === "partial") ? "warn" : "done" },
    { key: "rules", label: "Commercial rules evaluated", detail: decision.rule, at: minutesAfter(createdAt, 5), state: warn ? "warn" : "done" },
  ];

  if (status === "approved" || status === "registered") {
    steps.push({ key: "approval", label: "Approved by manager", detail: "Human approval recorded with full audit trail", at: minutesAfter(createdAt, 42), state: "done" });
    if (status === "registered") {
      steps.push({ key: "register", label: "Order registered", detail: "Stock reserved and customer credit updated", at: minutesAfter(createdAt, 46), state: "done" });
    }
  } else if (status === "rejected") {
    steps.push({ key: "approval", label: "Rejected by manager", detail: "No inventory or credit changes were made", at: minutesAfter(createdAt, 38), state: "blocked" });
  } else if (status === "held") {
    steps.push({ key: "approval", label: "Awaiting manager decision", detail: "Order is blocked and cannot ship", at: minutesAfter(createdAt, 6), state: "blocked" });
  } else if (status === "clarification") {
    steps.push({ key: "approval", label: "Awaiting customer reply", detail: "A clarification question was sent", at: minutesAfter(createdAt, 6), state: "warn" });
  } else {
    steps.push({ key: "approval", label: "Human approval requested", detail: "Order queued for review", at: minutesAfter(createdAt, 6), state: "warn" });
  }
  return steps;
}

interface Seed {
  id: string;
  customerId: string;
  status: OrderStatus;
  channel: Channel;
  language?: "es" | "en";
  hours: number;
  items: OrderItem[];
  original: string;
  decision?: { rule: string; title: string; reason: string };
  extracted?: string;
  outbound?: string;
  flags?: string[];
}

function makeOrder(seed: Seed): Order {
  const customer = customerOf(seed.customerId);
  const decision = seed.decision ?? DEFAULT_DECISION[seed.status];
  const createdAt = hoursAgo(seed.hours);
  const total = orderTotal(seed.items);
  const matched = seed.items.filter((i) => i.status === "matched" || i.status === "partial");
  const confidence = matched.length
    ? Math.min(...matched.map((i) => i.confidence))
    : Math.min(...seed.items.map((i) => i.confidence));
  const extracted =
    seed.extracted ??
    seed.items
      .map((i) => `${i.qty} ${i.sku ? "× " + i.name : "× " + i.requested}`)
      .join("\n");

  const outbound =
    seed.outbound ??
    (seed.status === "clarification"
      ? `Hola ${customer.contact}, necesitamos confirmar un producto antes de procesar ${seed.id}.`
      : seed.status === "held"
        ? `Hola ${customer.contact}, tu pedido ${seed.id} quedó en revisión con nuestro equipo comercial.`
        : seed.status === "partial"
          ? `Hola ${customer.contact}, de ${seed.id} podemos enviar hoy la cantidad disponible y el resto queda en reposición.`
          : seed.status === "rejected"
            ? `Hola ${customer.contact}, tu pedido ${seed.id} fue cancelado. No se realizó ningún cargo.`
            : `Hola ${customer.contact}, recibimos ${seed.id} por Q${total.toFixed(2)}. Nuestro equipo lo confirmará en breve.`);

  return {
    id: seed.id,
    customerId: seed.customerId,
    status: seed.status,
    channel: seed.channel,
    language: seed.language ?? customer.language,
    createdAt,
    updatedAt: minutesAfter(createdAt, 8),
    total,
    confidence: Number(confidence.toFixed(3)),
    items: seed.items,
    originalText: seed.original,
    extractedText: extracted,
    decision,
    outbound,
    guard: "Passed · Qwen3Guard · no PII, no unauthorised commitment",
    timeline: buildTimeline(seed.id, customer, seed.channel, createdAt, seed.items, seed.status, decision),
    flags: seed.flags ?? [],
  };
}

export const orders: Order[] = [
  makeOrder({
    id: "ORD-1042",
    customerId: "C-001",
    status: "pending_approval",
    channel: "text",
    hours: 2,
    items: [item("ABR-001", 24), item("ABR-005", 12), item("ABR-003", 10)],
    original:
      "Buenas tardes, necesito 24 bolsas de arroz blanco de 5 lb, 12 aceites de 1 litro y 10 azúcares de 5 lb para el viernes.",
  }),
  makeOrder({
    id: "ORD-1043",
    customerId: "C-004",
    status: "pending_approval",
    channel: "pdf",
    hours: 4,
    items: [item("ABR-002", 18), item("ABR-007", 12)],
    original:
      "ORDEN DE COMPRA OC-4482\nCliente: Abarrotería San José\n1. Frijol negro 5 lb — 18 bolsas\n2. Sal yodada 1 kg — 12 unidades\nEntrega: 05/12/2026",
  }),
  makeOrder({
    id: "ORD-1044",
    customerId: "C-006",
    status: "pending_approval",
    channel: "image",
    hours: 5,
    items: [
      item("ABR-001", 8, { requested: "arroz 5 lb", confidence: 0.93, explanation: "OCR read 'arroz 5 lb' from the handwritten chit; alias match on ABR-001." }),
      item("ABR-003", 6, { requested: "azucar 5 lb", confidence: 0.88, explanation: "'azucar' matched after correcting the missing accent." }),
      item("ABR-010", 4, { requested: "salsa tomate", confidence: 0.84, explanation: "'salsa tomate' resolved to Salsa de Tomate, not Salsa Picante." }),
    ],
    original: "arroz 5 lb x8\nazucar 5 lb x6\nsalsa tomate x4",
    flags: ["Handwritten input", "Low-light photo"],
  }),
  makeOrder({
    id: "ORD-1045",
    customerId: "C-003",
    status: "pending_approval",
    channel: "audio",
    hours: 6,
    items: [
      item("BEB-001", 24, { confidence: 0.96, explanation: "Transcribed from Spanish voice note: 'aguas de litro y medio'." }),
      item("BEB-002", 12, { confidence: 0.95, explanation: "Transcribed as 'refrescos de dos litros'; only one 2 L cola exists." }),
    ],
    original:
      "Hola, mándame 24 aguas de litro y medio y 12 refrescos de dos litros para la tienda.",
  }),
  makeOrder({
    id: "ORD-1046",
    customerId: "C-009",
    status: "pending_approval",
    channel: "text",
    language: "en",
    hours: 7,
    items: [item("LAC-001", 30), item("LAC-002", 10), item("LAC-003", 8)],
    original:
      "Good morning, please send 30 whole milk 1 L, 10 queso fresco 500 g and 8 crema 250 ml.",
  }),
  makeOrder({
    id: "ORD-1047",
    customerId: "C-002",
    status: "approved",
    channel: "pdf",
    hours: 26,
    items: [item("ABR-001", 40), item("ABR-005", 20), item("ABR-006", 15)],
    original:
      "ORDEN DE COMPRA OC-4479\nSupermercado El Ahorro\nArroz blanco 5 lb — 40\nAceite vegetal 1 L — 20\nEspagueti 500 g — 15",
  }),
  makeOrder({
    id: "ORD-1048",
    customerId: "C-011",
    status: "approved",
    channel: "text",
    hours: 30,
    items: [item("ABR-004", 25), item("ABR-003", 20)],
    original: "Buen día, 25 harinas de 5 lb y 20 azúcares de 5 lb para el lunes.",
  }),
  makeOrder({
    id: "ORD-1049",
    customerId: "C-007",
    status: "approved",
    channel: "audio",
    hours: 34,
    items: [item("BEB-002", 18), item("SNP-001", 12)],
    original: "Regálame 18 refrescos de dos litros y 12 galletas de soda, por favor.",
  }),
  makeOrder({
    id: "ORD-1050",
    customerId: "C-010",
    status: "approved",
    channel: "image",
    hours: 40,
    items: [
      item("LIM-001", 10, { requested: "detergente 1kg", confidence: 0.91, explanation: "OCR read 'detergente 1 kg'; only one powder detergent exists." }),
      item("LIM-002", 24, { requested: "jabon barra", confidence: 0.9, explanation: "OCR read 'jabon barra'; matched to the 150 g bar soap." }),
    ],
    original: "detergente 1kg x10\njabon barra x24",
  }),
  makeOrder({
    id: "ORD-1051",
    customerId: "C-003",
    status: "registered",
    channel: "text",
    hours: 48,
    items: [item("ABR-008", 12), item("ABR-009", 6)],
    original: "Mándame 12 avenas de 500 gramos y 6 cafés molido de medio kilo.",
  }),
  makeOrder({
    id: "ORD-1052",
    customerId: "C-006",
    status: "registered",
    channel: "pdf",
    hours: 54,
    items: [item("ABR-002", 20), item("ABR-007", 15), item("ABR-010", 8)],
    original:
      "ORDEN DE COMPRA OC-4471\nMarket Express Xela\nFrijol negro 5 lb — 20\nSal yodada 1 kg — 15\nSalsa de tomate 400 g — 8",
  }),
  makeOrder({
    id: "ORD-1053",
    customerId: "C-001",
    status: "registered",
    channel: "text",
    hours: 60,
    items: [item("BEB-001", 36), item("SNP-002", 12)],
    original: "36 aguas de 1.5 litros y 12 papas de 150 gramos.",
  }),
  makeOrder({
    id: "ORD-1054",
    customerId: "C-005",
    status: "held",
    channel: "text",
    hours: 66,
    items: [item("ABR-001", 60)],
    original:
      "Necesito 60 bolsas de arroz blanco de 5 lb para una promoción de fin de semana.",
    decision: {
      rule: "line_limit",
      title: "Held: per-line limit exceeded",
      reason:
        "60 bags requested on one line; the account limit is 50 per line. A manager must approve the exception.",
    },
    flags: ["Per-line limit", "60 / 50 units"],
  }),
  makeOrder({
    id: "ORD-1055",
    customerId: "C-008",
    status: "held",
    channel: "pdf",
    hours: 72,
    items: [item("ABR-005", 30), item("ABR-006", 20)],
    original:
      "ORDEN DE COMPRA OC-4455\nDespensa Familiar Zona 5\nAceite vegetal 1 L — 30\nEspagueti 500 g — 20",
    decision: {
      rule: "customer_blocked",
      title: "Held: account is blocked",
      reason:
        "The customer has reached the credit limit and the account is blocked. No order can be confirmed.",
    },
    flags: ["Blocked account", "Credit limit reached"],
  }),
  makeOrder({
    id: "ORD-1056",
    customerId: "C-012",
    status: "held",
    channel: "image",
    hours: 78,
    items: [item("ABR-003", 15, { requested: "azucar 5 lb" }), item("ABR-004", 10, { requested: "harina 5 lb" })],
    original: "azucar 5 lb x15\nharina 5 lb x10",
    decision: {
      rule: "credit_limit",
      title: "Held: credit limit exceeded",
      reason:
        "Outstanding balance Q21,000.00 exceeds the Q20,000.00 limit. The order needs a credit review.",
    },
    flags: ["Credit review", "Over limit by Q1,000"],
  }),
  makeOrder({
    id: "ORD-1057",
    customerId: "C-001",
    status: "clarification",
    channel: "text",
    hours: 82,
    items: [
      {
        requested: "2 cajas de refresco, el de siempre",
        sku: null,
        name: "Refresco (3 candidates)",
        qty: 2,
        requestedQty: 2,
        unitPrice: 0,
        confidence: 0.54,
        status: "ambiguous",
        explanation:
          "'Refresco' matched Refresco Cola 2 L, Jugo de Naranja 1 L and Bebida Energética 500 ml. The agent asked instead of guessing.",
      },
    ],
    original: "Mándame 2 cajas de refresco, el de siempre.",
    decision: {
      rule: "ambiguous_match",
      title: "Three products could match",
      reason:
        "Confidence 54% with a 4-point gap between candidates. The agent is not allowed to auto-select.",
    },
    flags: ["Ambiguous", "3 candidates"],
  }),
  makeOrder({
    id: "ORD-1058",
    customerId: "C-004",
    status: "clarification",
    channel: "image",
    hours: 88,
    items: [
      {
        requested: "salsa x3",
        sku: null,
        name: "Salsa (2 candidates)",
        qty: 3,
        requestedQty: 3,
        unitPrice: 0,
        confidence: 0.61,
        status: "ambiguous",
        explanation:
          "The chit says 'salsa'. Salsa de Tomate and Salsa Picante are both plausible; the agent requested the missing word.",
      },
    ],
    original: "salsa x3",
    decision: {
      rule: "ambiguous_match",
      title: "Ambiguous handwritten reference",
      reason:
        "Two condiments share the word 'salsa'. The agent asked for the exact product instead of picking one.",
    },
    flags: ["Ambiguous", "Handwritten input"],
  }),
  makeOrder({
    id: "ORD-1059",
    customerId: "C-002",
    status: "partial",
    channel: "text",
    hours: 94,
    items: [
      item("LAC-002", 12, {
        requestedQty: 25,
        confidence: 0.96,
        status: "partial",
        explanation:
          "Only 12 units of Queso Fresco are in stock; 13 remain on backorder.",
      }),
      item("ABR-001", 30),
    ],
    original: "25 quesos frescos de 500 g y 30 arroces de 5 lb.",
    decision: {
      rule: "insufficient_stock",
      title: "Partial fill: queso fresco short",
      reason:
        "12 of 25 units are available. The agent proposes shipping 12 today and backordering 13.",
    },
    flags: ["Backorder 13 units"],
  }),
  makeOrder({
    id: "ORD-1060",
    customerId: "C-011",
    status: "partial",
    channel: "pdf",
    hours: 102,
    items: [
      item("ABR-009", 11, {
        requestedQty: 20,
        confidence: 0.97,
        status: "partial",
        explanation:
          "Café Molido stock is 11 units against 20 requested; 9 units are backordered.",
      }),
      item("ABR-003", 15),
    ],
    original:
      "ORDEN DE COMPRA OC-4440\nSupermercados del Valle\nCafé molido 500 g — 20\nAzúcar refinada 5 lb — 15",
    decision: {
      rule: "insufficient_stock",
      title: "Partial fill: coffee short",
      reason:
        "11 of 20 coffee units are available. The agent proposed a partial shipment with a 9-unit backorder.",
    },
    flags: ["Backorder 9 units"],
  }),
  makeOrder({
    id: "ORD-1061",
    customerId: "C-007",
    status: "rejected",
    channel: "text",
    hours: 110,
    items: [item("BEB-004", 12)],
    original: "12 bebidas energéticas de 500 ml.",
    decision: {
      rule: "rejected_by_human",
      title: "Rejected by manager",
      reason:
        "The customer cancelled the promotion. Rejection was recorded; no stock or credit changed.",
    },
  }),
];

export const agents: Agent[] = [
  {
    id: "intake",
    name: "Intake Agent",
    role: "Multimodal ingestion",
    status: "active",
    description:
      "Reads text, voice notes, photos and PDFs. Transcribes, OCRs and normalises every input into one text stream.",
    lastRun: "2 min ago",
    tasks: 1284,
    accuracy: 98.4,
    latency: "1.2 s avg",
    icon: "scan",
    accent: "blue",
    activity: [12, 18, 15, 22, 19, 26, 24, 31, 28, 34, 30, 38],
  },
  {
    id: "matching",
    name: "Matching Agent",
    role: "Catalogue resolution",
    status: "active",
    description:
      "Embeds the request, retrieves candidates from the 30-SKU catalogue and reranks them with a visible confidence score.",
    lastRun: "1 min ago",
    tasks: 3120,
    accuracy: 96.8,
    latency: "0.8 s avg",
    icon: "boxes",
    accent: "violet",
    activity: [20, 24, 22, 30, 27, 33, 29, 36, 34, 40, 37, 44],
  },
  {
    id: "decision",
    name: "Decision Agent",
    role: "Commercial rules",
    status: "active",
    description:
      "Applies stock, credit, account and per-line rules in deterministic Python. The LLM never computes money.",
    lastRun: "3 min ago",
    tasks: 986,
    accuracy: 99.1,
    latency: "12 ms avg",
    icon: "scale",
    accent: "emerald",
    activity: [8, 11, 10, 14, 13, 16, 15, 18, 17, 21, 19, 24],
  },
  {
    id: "guard",
    name: "Guard Agent",
    role: "Outbound safety",
    status: "active",
    description:
      "Checks every outbound message for PII, injection attempts and unauthorised commitments before it is sent.",
    lastRun: "1 min ago",
    tasks: 1874,
    accuracy: 99.7,
    latency: "0.6 s avg",
    icon: "shield",
    accent: "amber",
    activity: [14, 17, 16, 21, 19, 24, 22, 27, 25, 30, 28, 33],
  },
];

const logTypeByChannel: Record<Channel, LogEntry["type"]> = {
  text: "intake",
  audio: "intake",
  image: "intake",
  pdf: "intake",
};

const channelLabel: Record<Channel, string> = {
  text: "text message",
  audio: "voice note",
  image: "handwritten photo",
  pdf: "PDF purchase order",
};

export const logs: LogEntry[] = [
  ...orders.flatMap((order) => {
    const customer = customerOf(order.customerId);
    const base: LogEntry[] = [
      {
        id: `log-${order.id}-1`,
        at: order.createdAt,
        orderId: order.id,
        type: logTypeByChannel[order.channel],
        title: "Order received",
        detail: `${channelLabel[order.channel]} from ${customer.name} · ${order.items.length} lines`,
        actor: "Intake Agent",
        result: "success",
      },
      {
        id: `log-${order.id}-2`,
        at: minutesAfter(order.createdAt, 3),
        orderId: order.id,
        type: "match",
        title: "Products matched",
        detail: `${order.items.filter((i) => i.sku).length}/${order.items.length} lines resolved with ${(order.confidence * 100).toFixed(0)}% minimum confidence`,
        actor: "Matching Agent",
        result: order.items.some((i) => i.status === "ambiguous") ? "warning" : "success",
      },
      {
        id: `log-${order.id}-3`,
        at: minutesAfter(order.createdAt, 5),
        orderId: order.id,
        type: "rules",
        title: order.decision.title,
        detail: order.decision.reason,
        actor: "Decision Agent",
        result:
          order.status === "held" || order.status === "rejected"
            ? "blocked"
            : order.status === "clarification" || order.status === "partial"
              ? "warning"
              : "success",
      },
    ];
    if (order.status === "approved" || order.status === "registered") {
      base.push({
        id: `log-${order.id}-4`,
        at: minutesAfter(order.createdAt, 42),
        orderId: order.id,
        type: "approval",
        title: "Approved by human",
        detail: `Order ${order.id} approved after review`,
        actor: "Admin",
        result: "success",
      });
    }
    if (order.status === "registered") {
      base.push({
        id: `log-${order.id}-5`,
        at: minutesAfter(order.createdAt, 46),
        orderId: order.id,
        type: "inventory",
        title: "Inventory updated",
        detail: "Stock reserved and customer credit increased",
        actor: "Decision Agent",
        result: "success",
      });
    }
    return base;
  }),
  {
    id: "sys-1",
    at: hoursAgo(1),
    type: "system",
    title: "Model warm-up",
    detail: "Qwen3-Embedding-4B and Qwen3-Reranker-4B loaded on SIE Serverless",
    actor: "Platform",
    result: "success",
  },
  {
    id: "sys-2",
    at: hoursAgo(3),
    type: "guard",
    title: "Outbound message blocked",
    detail: "Guard rejected a reply that promised a 15% discount not present in the order",
    actor: "Guard Agent",
    result: "blocked",
  },
  {
    id: "sys-3",
    at: hoursAgo(9),
    type: "inventory",
    title: "Low stock threshold crossed",
    detail: "Queso Fresco 500 g dropped below the 15-unit minimum",
    actor: "Inventory monitor",
    result: "warning",
  },
  {
    id: "sys-4",
    at: hoursAgo(20),
    type: "system",
    title: "Catalogue synchronized",
    detail: "30 SKUs and 12 customer records loaded from the ERP mirror",
    actor: "Platform",
    result: "success",
  },
  {
    id: "sys-5",
    at: hoursAgo(28),
    type: "extract",
    title: "OCR model updated",
    detail: "LightOnOCR-3 selected for Devanagari and Spanish handwriting",
    actor: "Platform",
    result: "success",
  },
].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()) as LogEntry[];

export const volumeSeries: VolumePoint[] = [
  { day: "Nov 27", processed: 18, approved: 12, held: 2 },
  { day: "Nov 28", processed: 24, approved: 17, held: 1 },
  { day: "Nov 29", processed: 21, approved: 14, held: 3 },
  { day: "Nov 30", processed: 29, approved: 21, held: 2 },
  { day: "Dec 1", processed: 33, approved: 26, held: 1 },
  { day: "Dec 2", processed: 30, approved: 22, held: 3 },
  { day: "Dec 3", processed: 36, approved: 27, held: 2 },
];

export const channelSeries: ChannelPoint[] = [
  { name: "Text", value: 9, color: "#3b82f6" },
  { name: "PDF", value: 5, color: "#8b5cf6" },
  { name: "Image", value: 4, color: "#f59e0b" },
  { name: "Audio", value: 2, color: "#10b981" },
];

export const statusSeries = [
  { name: "Ready", value: 5, color: "#3b82f6" },
  { name: "Approved", value: 4, color: "#10b981" },
  { name: "Registered", value: 3, color: "#059669" },
  { name: "Held", value: 3, color: "#ef4444" },
  { name: "Clarify", value: 2, color: "#f59e0b" },
  { name: "Partial", value: 2, color: "#8b5cf6" },
  { name: "Rejected", value: 1, color: "#94a3b8" },
];

export { byCustomer, bySku, customerOf };
