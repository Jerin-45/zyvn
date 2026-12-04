import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  Loader2,
  MinusCircle,
  PlusCircle,
} from "lucide-react";
import { subscribeAllProducts } from "../../services/productService";
import { subscribeStores } from "../../services/storeService";
import { subscribeAdminSettings } from "../../services/settingsService";
import {
  adjustProductStockAtomic,
  subscribeAuditLogs,
  subscribeInventoryMovements,
  transferProductStockAtomic,
} from "../../services/inventoryService";
import { getStoreSizeStock } from "../../services/stockMath";
import { useAuth } from "../../context/AuthContext";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

export function AdminInventoryPage() {
  useDocumentTitle("Inventory Management", "Manage ZYVN store-wise & size-wise shoe inventory.");

  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [stores, setStores] = useState([]);
  const [movements, setMovements] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [lowStockThreshold, setLowStockThreshold] = useState(3);
  const [loading, setLoading] = useState(true);

  const [mode, setMode] = useState("addition"); // addition | deduction | transfer
  const [productId, setProductId] = useState("");
  const [sizeLabel, setSizeLabel] = useState("");
  const [storeId, setStoreId] = useState("store-1");
  const [toStoreId, setToStoreId] = useState("store-2");
  const [quantity, setQuantity] = useState("1");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [activeFeed, setActiveFeed] = useState("movements");

  useEffect(() => {
    const unsubP = subscribeAllProducts(
      (list) => {
        setProducts(list);
        setLoading(false);
      },
      (err) => {
        setError(err?.message || "Failed to load inventory.");
        setLoading(false);
      }
    );
    const unsubS = subscribeStores((list) => setStores(list), () => {});
    const unsubA = subscribeAdminSettings(
      (s) => setLowStockThreshold(s.lowStockThreshold ?? 3),
      () => {}
    );
    const unsubM = subscribeInventoryMovements((list) => setMovements(list), () => {});
    const unsubLogs = subscribeAuditLogs((list) => setAuditLogs(list), () => {});

    return () => {
      unsubP();
      unsubS();
      unsubA();
      unsubM();
      unsubLogs();
    };
  }, []);

  const storeNames = useMemo(() => {
    const s1 = stores.find((s) => s.id === "store-1")?.name || "Store 1";
    const s2 = stores.find((s) => s.id === "store-2")?.name || "Store 2";
    return { "store-1": s1, "store-2": s2 };
  }, [stores]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === productId) || null,
    [products, productId]
  );

  function handleProductPick(pid) {
    setProductId(pid);
    const prod = products.find((p) => p.id === pid);
    setSizeLabel(prod?.sizes?.[0]?.label || "");
  }

  async function handleStockSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setNotice("");

    const qty = Math.floor(Number(quantity) || 0);
    if (!productId || !sizeLabel) {
      setError("Please select a product and shoe size.");
      return;
    }
    if (qty <= 0) {
      setError("Quantity must be greater than 0.");
      return;
    }

    const actor = { uid: user?.uid || "", email: user?.email || "" };
    try {
      setSubmitting(true);
      if (mode === "transfer") {
        await transferProductStockAtomic({
          productId,
          sizeLabel,
          fromStoreId: storeId,
          fromStoreName: storeNames[storeId],
          toStoreId,
          toStoreName: storeNames[toStoreId],
          quantity: qty,
          notes,
          actor,
        });
        setNotice(
          `Transferred ${qty} pair(s) of ${selectedProduct?.name} (${sizeLabel}) from ${storeNames[storeId]} to ${storeNames[toStoreId]}.`
        );
      } else {
        await adjustProductStockAtomic({
          type: mode,
          productId,
          sizeLabel,
          storeId,
          storeName: storeNames[storeId],
          quantity: qty,
          notes,
          actor,
        });
        setNotice(
          `${mode === "addition" ? "Added" : "Deducted"} ${qty} pair(s) for ${
            selectedProduct?.name
          } (${sizeLabel}) at ${storeNames[storeId]}.`
        );
      }
      setQuantity("1");
      setNotes("");
    } catch (err) {
      setError(err?.message || "Stock update failed.");
    } finally {
      setSubmitting(false);
    }
  }

  const metrics = useMemo(() => {
    let s1Total = 0;
    let s2Total = 0;
    let lowCount = 0;
    let outCount = 0;
    for (const p of products) {
      s1Total += p.storeStockSummary?.["store-1"] ?? 0;
      s2Total += p.storeStockSummary?.["store-2"] ?? 0;
      if ((p.totalStock || 0) <= 0) outCount += 1;
      else if ((p.totalStock || 0) <= lowStockThreshold) lowCount += 1;
    }
    return {
      totalAvailable: s1Total + s2Total,
      s1Total,
      s2Total,
      lowCount,
      outCount,
    };
  }, [products, lowStockThreshold]);

  return (
    <div className="space-y-6 animate-zyvn-fade-up">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E2E2E2] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] tracking-[0.24em] text-[#666666] uppercase">
            Multi-Store & Size Stock Control
          </p>
          <h1 className="mt-1 font-serif text-3xl text-[#111111] sm:text-4xl">
            Inventory Management
          </h1>
        </div>
        <Link
          to="/admin/products"
          className="inline-flex min-h-[44px] items-center border border-[#D4D4D4] bg-white px-4 py-2 text-xs tracking-[0.16em] text-[#111111] uppercase hover:border-[#111111]"
        >
          Manage Product Catalogue
        </Link>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-start gap-2.5 border border-[#111111] bg-white p-4 text-xs text-[#111111]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 border border-[#111111] bg-white p-4 text-xs text-[#111111]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Inventory KPI Strip */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        <div className="border border-[#E2E2E2] bg-white p-4">
          <p className="text-[10px] tracking-[0.16em] text-[#666666] uppercase">
            Available Stock
          </p>
          <p className="mt-2 font-serif text-3xl text-[#111111]">
            {metrics.totalAvailable}
          </p>
        </div>
        <div className="border border-[#E2E2E2] bg-white p-4">
          <p className="text-[10px] tracking-[0.16em] text-[#666666] uppercase">
            {storeNames["store-1"]}
          </p>
          <p className="mt-2 font-serif text-3xl text-[#111111]">{metrics.s1Total}</p>
        </div>
        <div className="border border-[#E2E2E2] bg-white p-4">
          <p className="text-[10px] tracking-[0.16em] text-[#666666] uppercase">
            {storeNames["store-2"]}
          </p>
          <p className="mt-2 font-serif text-3xl text-[#111111]">{metrics.s2Total}</p>
        </div>
        <div className="border border-[#E2E2E2] bg-white p-4">
          <p className="text-[10px] tracking-[0.16em] text-[#666666] uppercase">
            Low-Stock Products
          </p>
          <p className="mt-2 font-serif text-3xl text-[#111111]">{metrics.lowCount}</p>
        </div>
        <div className="col-span-2 border border-[#E2E2E2] bg-white p-4 sm:col-span-1">
          <p className="text-[10px] tracking-[0.16em] text-[#666666] uppercase">
            Out-of-Stock Products
          </p>
          <p className="mt-2 font-serif text-3xl text-[#111111]">{metrics.outCount}</p>
        </div>
      </div>

      {/* Atomic Stock Adjustment & Inter-Store Transfer Form */}
      <form
        onSubmit={handleStockSubmit}
        className="space-y-5 border border-[#E2E2E2] bg-white p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECECEC] pb-4">
          <h2 className="font-serif text-2xl text-[#111111]">
            Stock Adjustments & Store Transfers
          </h2>
          <div className="flex flex-wrap gap-2">
            {[
              { id: "addition", label: "Add Stock", icon: PlusCircle },
              { id: "deduction", label: "Deduct Stock", icon: MinusCircle },
              { id: "transfer", label: "Transfer Stores", icon: ArrowLeftRight },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMode(tab.id)}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 border px-3.5 py-2 text-[11px] tracking-[0.14em] uppercase ${
                    active
                      ? "border-[#111111] bg-[#111111] text-white"
                      : "border-[#D4D4D4] bg-white text-[#111111] hover:border-[#111111]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="block text-[10px] tracking-[0.16em] text-[#555555] uppercase">
              Product *
            </label>
            <select
              value={productId}
              onChange={(e) => handleProductPick(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111]"
            >
              <option value="">Select product...</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.totalStock} pairs)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] tracking-[0.16em] text-[#555555] uppercase">
              Shoe Size *
            </label>
            <select
              value={sizeLabel}
              onChange={(e) => setSizeLabel(e.target.value)}
              disabled={!selectedProduct}
              className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111] disabled:opacity-50"
            >
              <option value="">Select size...</option>
              {(selectedProduct?.sizes || []).map((sz) => (
                <option key={sz.label} value={sz.label}>
                  {sz.label} (S1: {getStoreSizeStock(sz, "store-1")} · S2:{" "}
                  {getStoreSizeStock(sz, "store-2")})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] tracking-[0.16em] text-[#555555] uppercase">
              {mode === "transfer" ? "From Store" : "Target Store"}
            </label>
            <select
              value={storeId}
              onChange={(e) => {
                setStoreId(e.target.value);
                if (e.target.value === toStoreId) {
                  setToStoreId(e.target.value === "store-1" ? "store-2" : "store-1");
                }
              }}
              className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111]"
            >
              <option value="store-1">{storeNames["store-1"]}</option>
              <option value="store-2">{storeNames["store-2"]}</option>
            </select>
          </div>

          {mode === "transfer" && (
            <div>
              <label className="block text-[10px] tracking-[0.16em] text-[#555555] uppercase">
                To Store
              </label>
              <select
                value={toStoreId}
                onChange={(e) => setToStoreId(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111]"
              >
                <option value="store-1">{storeNames["store-1"]}</option>
                <option value="store-2">{storeNames["store-2"]}</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-[10px] tracking-[0.16em] text-[#555555] uppercase">
              Quantity *
            </label>
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111]"
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="block text-[10px] tracking-[0.16em] text-[#555555] uppercase">
              Movement Reason / Reference Note
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., New supplier shipment / Store replenishment"
              className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2 text-xs text-[#111111]"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="zyvn-btn inline-flex min-h-[44px] items-center justify-center border border-[#111111] bg-[#111111] px-6 py-2.5 text-xs font-medium tracking-[0.16em] text-white uppercase hover:bg-[#2A2A2A] disabled:opacity-50"
          >
            {submitting
              ? "Updating..."
              : mode === "addition"
              ? "Add Stock"
              : mode === "deduction"
              ? "Deduct Stock"
              : "Transfer Stock"}
          </button>
        </div>
      </form>

      {/* Store-Wise Stock Overview Table */}
      <div className="border border-[#E2E2E2] bg-white">
        <div className="border-b border-[#ECECEC] px-5 py-4">
          <h2 className="font-serif text-2xl text-[#111111]">
            Store-Wise & Size Breakdown
          </h2>
        </div>
        {loading ? (
          <div className="flex justify-center py-14">
            <Loader2 className="h-6 w-6 animate-spin text-[#111111]" />
          </div>
        ) : products.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-[#666666]">
            No products in catalogue yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-xs">
              <thead className="border-b border-[#E2E2E2] bg-[#FAFAFA] text-[10px] tracking-[0.16em] text-[#555555] uppercase">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">{storeNames["store-1"]}</th>
                  <th className="px-4 py-3">{storeNames["store-2"]}</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Size Matrix</th>
                  <th className="px-4 py-3">Health</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFEF]">
                {products.map((p) => {
                  const s1 = p.storeStockSummary?.["store-1"] ?? 0;
                  const s2 = p.storeStockSummary?.["store-2"] ?? 0;
                  const statusLabel =
                    (p.totalStock || 0) <= 0
                      ? "Out of Stock"
                      : (p.totalStock || 0) <= lowStockThreshold
                      ? "Low Stock"
                      : "In Stock";
                  return (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-medium text-[#111111]">{p.name}</td>
                      <td className="px-4 py-3 text-[#666666]">{p.sku || "-"}</td>
                      <td className="px-4 py-3 text-[#111111]">{s1}</td>
                      <td className="px-4 py-3 text-[#111111]">{s2}</td>
                      <td className="px-4 py-3 font-medium text-[#111111]">
                        {p.totalStock}
                      </td>
                      <td className="px-4 py-3 text-[11px] text-[#555555]">
                        {(p.sizes || []).length > 0
                          ? p.sizes
                              .map(
                                (sz) =>
                                  `${sz.label} (${getStoreSizeStock(
                                    sz,
                                    "store-1"
                                  )}/${getStoreSizeStock(sz, "store-2")})`
                              )
                              .join(" · ")
                          : "No sizes"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block border px-2 py-0.5 text-[10px] uppercase ${
                            statusLabel === "In Stock"
                              ? "border-[#D4D4D4] bg-[#FAFAFA] text-[#111111]"
                              : "border-[#111111] bg-[#111111] text-white"
                          }`}
                        >
                          {statusLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Movement History & Audit Log */}
      <div className="border border-[#E2E2E2] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECECEC] px-5 py-4">
          <h2 className="font-serif text-2xl text-[#111111]">
            Stock Movement & Audit History
          </h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveFeed("movements")}
              className={`min-h-[38px] border px-3 py-1.5 text-[11px] tracking-[0.14em] uppercase ${
                activeFeed === "movements"
                  ? "border-[#111111] bg-[#111111] text-white"
                  : "border-[#D4D4D4] text-[#111111]"
              }`}
            >
              Stock Movements ({movements.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveFeed("audit")}
              className={`min-h-[38px] border px-3 py-1.5 text-[11px] tracking-[0.14em] uppercase ${
                activeFeed === "audit"
                  ? "border-[#111111] bg-[#111111] text-white"
                  : "border-[#D4D4D4] text-[#111111]"
              }`}
            >
              Audit Logs ({auditLogs.length})
            </button>
          </div>
        </div>

        {activeFeed === "movements" ? (
          movements.length === 0 ? (
            <p className="px-6 py-10 text-center text-xs text-[#666666]">
              No inventory movements recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-[#EFEFEF]">
              {movements.slice(0, 25).map((mv) => (
                <div
                  key={mv.id}
                  className="flex flex-col justify-between gap-2 px-5 py-3.5 text-xs sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-medium text-[#111111]">
                      [{mv.type.toUpperCase()}] {mv.productName} · {mv.size}
                    </p>
                    <p className="mt-0.5 text-[#666666]">
                      {mv.type === "transfer"
                        ? `${mv.fromStoreName} → ${mv.toStoreName}`
                        : mv.storeName}
                      {mv.referenceId ? ` · Ref: ${mv.referenceId}` : ""}
                      {mv.notes ? ` · ${mv.notes}` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-medium text-[#111111]">
                      {mv.type === "transfer"
                        ? `${mv.absQuantity} moved`
                        : mv.quantityDelta > 0
                        ? `+${mv.quantityDelta}`
                        : mv.quantityDelta}
                    </span>
                    <p className="text-[11px] text-[#737373]">{mv.dateKey}</p>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : auditLogs.length === 0 ? (
          <p className="px-6 py-10 text-center text-xs text-[#666666]">
            No audit logs recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-[#EFEFEF]">
            {auditLogs.slice(0, 25).map((log) => (
              <div
                key={log.id}
                className="flex flex-col justify-between gap-2 px-5 py-3.5 text-xs sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-medium text-[#111111]">{log.action}</p>
                  <p className="mt-0.5 text-[#555555]">{log.summary}</p>
                </div>
                <span className="text-[11px] text-[#737373]">
                  {log.actorEmail || log.actorUid || "Admin"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
