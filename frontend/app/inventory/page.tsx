"use client";

import { PageHeader } from "@/components/page-header";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Dialog,
  EmptyState,
  Field,
  Progress,
  Skeleton,
} from "@/components/ui";
import { money } from "@/lib/format";
import { useStore } from "@/lib/store";
import { CATEGORY_TONE } from "@/lib/ui";
import type { Product } from "@/lib/types";
import {
  ArrowDownUp,
  Boxes,
  Download,
  Layers,
  Minus,
  Package,
  PackagePlus,
  Plus,
  Search,
  TriangleAlert,
  Wallet,
  X,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import type { ReactNode } from "react";

type StockFilter = "all" | "low" | "ok";

const CATEGORIES = [
  "All categories",
  "Abarrotes",
  "Bebidas",
  "Limpieza",
  "Lácteos",
  "Snacks",
  "Condimentos",
];

function InventoryInner() {
  const params = useSearchParams();
  const { products, addProduct, adjustStock, pushToast } = useStore();

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All categories");
  const [stockFilter, setStockFilter] = useState<StockFilter>(
    params.get("filter") === "low" ? "low" : "all",
  );
  const [sort, setSort] = useState<"name" | "stock" | "price">("name");
  const [selected, setSelected] = useState<Product | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return products
      .filter((product) => {
        if (category !== "All categories" && product.category !== category) return false;
        if (stockFilter === "low" && product.stock >= product.minStock) return false;
        if (stockFilter === "ok" && product.stock < product.minStock) return false;
        if (!needle) return true;
        return (
          product.name.toLowerCase().includes(needle) ||
          product.sku.toLowerCase().includes(needle) ||
          product.supplier.toLowerCase().includes(needle)
        );
      })
      .sort((a, b) => {
        if (sort === "stock") return a.stock - b.stock;
        if (sort === "price") return b.price - a.price;
        return a.name.localeCompare(b.name);
      });
  }, [products, query, category, stockFilter, sort]);

  const value = products.reduce((sum, p) => sum + p.stock * p.price, 0);
  const low = products.filter((p) => p.stock < p.minStock).length;
  const categories = new Set(products.map((p) => p.category)).size;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Inventory"
        subtitle="Live stock for the 30-SKU catalogue, with the minimums the agents enforce."
        actions={
          <>
            <Button
              onClick={() =>
                pushToast({
                  tone: "info",
                  title: "Inventory exported",
                  description: "The current stock snapshot will arrive by email.",
                })
              }
            >
              <Download size={15} />
              Export
            </Button>
            <Button variant="primary" onClick={() => setAddOpen(true)}>
              <PackagePlus size={15} />
              Add product
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat icon={<Package size={15} />} label="Active SKUs" value={String(products.length)} accent="#3b82f6" />
        <MiniStat icon={<Wallet size={15} />} label="Stock value" value={money(value)} accent="#10b981" />
        <MiniStat icon={<TriangleAlert size={15} />} label="Below minimum" value={String(low)} accent="#ef4444" hint={low ? "Reorder suggested" : "All healthy"} />
        <MiniStat icon={<Layers size={15} />} label="Categories" value={String(categories)} accent="#8b5cf6" />
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <div className="relative min-w-[220px] flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name, SKU or supplier…"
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
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="field w-[160px]"
          >
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <select
            value={stockFilter}
            onChange={(event) => setStockFilter(event.target.value as StockFilter)}
            className="field w-[130px]"
          >
            <option value="all">All stock</option>
            <option value="low">Low only</option>
            <option value="ok">Healthy</option>
          </select>
          <div className="flex items-center gap-1.5">
            <ArrowDownUp size={14} className="text-[#94a3b8]" />
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as typeof sort)}
              className="field w-[140px]"
            >
              <option value="name">Name A–Z</option>
              <option value="stock">Lowest stock</option>
              <option value="price">Highest price</option>
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Boxes size={20} />}
            title="No products match"
            description="Adjust the filters or create a new product to expand the catalogue."
            action={
              <Button variant="soft" onClick={() => setAddOpen(true)}>
                Add product
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Product</th>
                  <th>Category</th>
                  <th className="text-right">Price</th>
                  <th>Stock</th>
                  <th className="text-right">Min.</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((product) => {
                  const isLow = product.stock < product.minStock;
                  const color = CATEGORY_TONE[product.category] ?? "#64748b";
                  return (
                    <tr
                      key={product.sku}
                      className="cursor-pointer"
                      onClick={() => setSelected(product)}
                    >
                      <td className="tabular text-[12px] font-medium text-[#42526b]">
                        {product.sku}
                      </td>
                      <td>
                        <div className="text-[12.5px] font-medium text-ink">{product.name}</div>
                        <div className="text-[11px] text-muted">
                          {product.unit} · {product.supplier}
                        </div>
                      </td>
                      <td>
                        <span className="inline-flex items-center gap-1.5 text-[12px] text-[#42526b]">
                          <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
                          {product.category}
                        </span>
                      </td>
                      <td className="tabular text-right text-[12.5px]">{money(product.price)}</td>
                      <td>
                        <div className="flex w-[110px] items-center gap-2">
                          <span className="tabular w-8 text-[12.5px] font-medium">{product.stock}</span>
                          <Progress
                            value={Math.min(100, (product.stock / Math.max(product.minStock * 3, 1)) * 100)}
                            color={isLow ? "#ef4444" : "#10b981"}
                          />
                        </div>
                      </td>
                      <td className="tabular text-right text-[12px] text-muted">{product.minStock}</td>
                      <td>
                        <Badge tone={isLow ? "red" : "green"}>
                          {isLow ? "Low stock" : "Healthy"}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[11.5px] text-muted">
          <span>
            Showing {filtered.length} of {products.length} SKUs
          </span>
          <span>Stock value {money(filtered.reduce((sum, p) => sum + p.stock * p.price, 0))}</span>
        </div>
      </Card>

      <ProductDialog
        product={selected}
        onClose={() => setSelected(null)}
        onAdjust={(sku, delta) => {
          adjustStock(sku, delta);
          setSelected((current) =>
            current ? { ...current, stock: Math.max(0, current.stock + delta) } : current,
          );
          pushToast({
            tone: "info",
            title: "Stock adjusted",
            description: `${sku} ${delta > 0 ? "+" : ""}${delta} units.`,
          });
        }}
      />

      <AddProductDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onAdd={(product) => {
          addProduct(product);
          setAddOpen(false);
        }}
      />
    </div>
  );
}

function MiniStat({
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
        {hint && <div className="text-[10.5px] text-muted">{hint}</div>}
      </div>
    </div>
  );
}

function ProductDialog({
  product,
  onClose,
  onAdjust,
}: {
  product: Product | null;
  onClose: () => void;
  onAdjust: (sku: string, delta: number) => void;
}) {
  return (
    <Dialog
      open={Boolean(product)}
      onClose={onClose}
      title={product?.name ?? "Product"}
      description={product ? `${product.sku} · ${product.category}` : undefined}
      size="md"
    >
      {product && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Info label="Unit price" value={money(product.price)} />
            <Info label="Stock value" value={money(product.stock * product.price)} />
            <Info label="On hand" value={`${product.stock} ${product.unit.toLowerCase()}s`} />
            <Info label="Minimum" value={`${product.minStock} units`} />
          </div>

          <div className="rounded-lg border border-line bg-[#fbfcfe] p-3">
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-muted">Stock health</span>
              <Badge tone={product.stock < product.minStock ? "red" : "green"}>
                {product.stock < product.minStock ? "Below minimum" : "Healthy"}
              </Badge>
            </div>
            <Progress
              className="mt-2"
              value={Math.min(100, (product.stock / Math.max(product.minStock * 3, 1)) * 100)}
              color={product.stock < product.minStock ? "#ef4444" : "#10b981"}
            />
            <div className="mt-2 text-[10.5px] text-muted">
              Supplier {product.supplier} · updated{" "}
              {new Date(product.updatedAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}
            </div>
          </div>

          <div>
            <div className="mb-2 text-[11.5px] font-medium text-[#42526b]">Adjust stock</div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => onAdjust(product.sku, -10)}>
                <Minus size={13} /> 10
              </Button>
              <Button size="sm" onClick={() => onAdjust(product.sku, -1)}>
                <Minus size={13} /> 1
              </Button>
              <Button size="sm" onClick={() => onAdjust(product.sku, 1)}>
                <Plus size={13} /> 1
              </Button>
              <Button size="sm" onClick={() => onAdjust(product.sku, 10)}>
                <Plus size={13} /> 10
              </Button>
            </div>
          </div>
        </div>
      )}
    </Dialog>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line p-3">
      <div className="text-[10.5px] uppercase tracking-[0.07em] text-muted">{label}</div>
      <div className="tabular mt-0.5 text-[14px] font-semibold text-ink">{value}</div>
    </div>
  );
}

function AddProductDialog({
  open,
  onClose,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  onAdd: (product: Omit<Product, "updatedAt">) => void;
}) {
  const [form, setForm] = useState({
    sku: "",
    name: "",
    category: "Abarrotes",
    unit: "Unidad",
    price: "",
    stock: "",
    minStock: "",
    supplier: "",
  });

  const valid = form.sku.trim() && form.name.trim() && Number(form.price) > 0;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Add product"
      description="New SKUs become available to the Matching Agent immediately."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!valid}
            onClick={() =>
              onAdd({
                sku: form.sku.trim().toUpperCase(),
                name: form.name.trim(),
                category: form.category,
                unit: form.unit,
                price: Number(form.price),
                stock: Number(form.stock || 0),
                minStock: Number(form.minStock || 0),
                supplier: form.supplier.trim() || "Sin proveedor",
              })
            }
          >
            Add product
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="SKU">
          <input
            className="field"
            placeholder="ABR-031"
            value={form.sku}
            onChange={(event) => setForm({ ...form, sku: event.target.value })}
          />
        </Field>
        <Field label="Name">
          <input
            className="field"
            placeholder="Café en grano 1 kg"
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
          />
        </Field>
        <Field label="Category">
          <select
            className="field"
            value={form.category}
            onChange={(event) => setForm({ ...form, category: event.target.value })}
          >
            {CATEGORIES.filter((c) => c !== "All categories").map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Unit">
          <select
            className="field"
            value={form.unit}
            onChange={(event) => setForm({ ...form, unit: event.target.value })}
          >
            {["Unidad", "Bolsa", "Botella", "Caja", "Paquete", "Frasco", "Lata"].map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </Field>
        <Field label="Price (GTQ)">
          <input
            className="field"
            type="number"
            min="0"
            step="0.01"
            placeholder="48.50"
            value={form.price}
            onChange={(event) => setForm({ ...form, price: event.target.value })}
          />
        </Field>
        <Field label="Supplier">
          <input
            className="field"
            placeholder="Finca El Bosque"
            value={form.supplier}
            onChange={(event) => setForm({ ...form, supplier: event.target.value })}
          />
        </Field>
        <Field label="Stock on hand">
          <input
            className="field"
            type="number"
            min="0"
            placeholder="60"
            value={form.stock}
            onChange={(event) => setForm({ ...form, stock: event.target.value })}
          />
        </Field>
        <Field label="Minimum stock">
          <input
            className="field"
            type="number"
            min="0"
            placeholder="20"
            value={form.minStock}
            onChange={(event) => setForm({ ...form, minStock: event.target.value })}
          />
        </Field>
      </div>
    </Dialog>
  );
}

export default function InventoryPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <InventoryInner />
    </Suspense>
  );
}
