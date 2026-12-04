import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Ban,
  Loader2,
  Plus,
  Printer,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import {
  cancelSaleAtomic,
  returnSaleItemsAtomic,
  subscribeSales,
} from "../../services/salesService";
import { useAuth } from "../../context/AuthContext";
import { ConfirmModal } from "../components/ConfirmModal";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { formatInrFromPaise } from "../../utils/money";
import { SALES_CHANNELS } from "../../utils/analytics";

export function AdminSalesHistoryPage() {
  useDocumentTitle("Sales History", "Review invoices, process returns, and audit sales.");

  const { user } = useAuth();
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [storeFilter, setStoreFilter] = useState("all");
  const [channelFilter, setChannelFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  const [invoiceSale, setInvoiceSale] = useState(null);
  const [returnSale, setReturnSale] = useState(null);
  const [returnQtyMap, setReturnQtyMap] = useState({});
  const [returnReason, setReturnReason] = useState("");
  const [processingAction, setProcessingAction] = useState(false);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");

  useEffect(() => {
    const unsub = subscribeSales(
      (items) => {
        setSales(items);
        setError("");
        setLoading(false);
      },
      (err) => {
        setError(err?.message || "Failed to load sales history.");
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = sales.filter((s) => {
      const matchQuery =
        !q ||
        s.invoiceNumber.toLowerCase().includes(q) ||
        s.customerName.toLowerCase().includes(q) ||
        s.customerPhone.toLowerCase().includes(q) ||
        (s.items || []).some(
          (it) =>
            it.productName.toLowerCase().includes(q) ||
            it.sku.toLowerCase().includes(q)
        );
      const matchStore = storeFilter === "all" || s.storeId === storeFilter;
      const matchChannel =
        channelFilter === "all" || s.salesChannel === channelFilter;
      const matchStatus =
        statusFilter === "all" || s.saleStatus === statusFilter;
      return matchQuery && matchStore && matchChannel && matchStatus;
    });

    const sorted = [...list];
    if (sortBy === "oldest") {
      sorted.reverse();
    } else if (sortBy === "revenue-desc") {
      sorted.sort((a, b) => b.netRevenuePaise - a.netRevenuePaise);
    } else if (sortBy === "profit-desc") {
      sorted.sort((a, b) => b.netGrossProfitPaise - a.netGrossProfitPaise);
    }
    return sorted;
  }, [sales, search, storeFilter, channelFilter, statusFilter, sortBy]);

  function openReturnModal(sale) {
    const initial = {};
    (sale.items || []).forEach((_, idx) => {
      initial[idx] = 0;
    });
    setReturnQtyMap(initial);
    setReturnReason("");
    setReturnSale(sale);
  }

  async function handleConfirmReturn(e) {
    e.preventDefault();
    if (!returnSale || processingAction) return;
    try {
      setProcessingAction(true);
      setError("");
      setNotice("");
      await returnSaleItemsAtomic(returnSale.id, returnQtyMap, returnReason, {
        uid: user?.uid || "",
        email: user?.email || "",
      });
      setNotice(
        `Return recorded on ${returnSale.invoiceNumber} and inventory restored.`
      );
      setReturnSale(null);
    } catch (err) {
      setError(err?.message || "Failed to process return.");
    } finally {
      setProcessingAction(false);
    }
  }

  async function handleConfirmCancel() {
    if (!cancelTarget || processingAction) return;
    try {
      setProcessingAction(true);
      setError("");
      setNotice("");
      await cancelSaleAtomic(cancelTarget.id, cancelReason, {
        uid: user?.uid || "",
        email: user?.email || "",
      });
      setNotice(
        `Invoice ${cancelTarget.invoiceNumber} cancelled and stock restored.`
      );
      setCancelTarget(null);
      setCancelReason("");
    } catch (err) {
      setError(err?.message || "Failed to cancel sale.");
    } finally {
      setProcessingAction(false);
    }
  }

  return (
    <div className="space-y-6 animate-zyvn-fade-up">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E2E2E2] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] tracking-[0.24em] text-[#666666] uppercase">
            Invoices, Returns & Audit Trail
          </p>
          <h1 className="mt-1 font-serif text-3xl text-[#111111] sm:text-4xl">
            Sales History ({sales.length})
          </h1>
        </div>
        <Link
          to="/admin/sales/new"
          className="zyvn-btn inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#111111] bg-[#111111] px-5 py-3 text-xs font-medium tracking-[0.18em] text-white uppercase hover:bg-[#2A2A2A]"
        >
          <Plus className="h-4 w-4" />
          <span>Record New Sale</span>
        </Link>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between border border-[#111111] bg-white p-4 text-xs text-[#111111]"
        >
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")} aria-label="Dismiss">
            <X className="h-4 w-4" />
          </button>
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

      {/* Search, Filters & Sort */}
      <div className="grid grid-cols-1 gap-3 border border-[#E2E2E2] bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#666666]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Invoice, product, customer..."
            className="min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] py-2.5 pr-3 pl-9 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
          />
        </div>

        <select
          value={storeFilter}
          onChange={(e) => setStoreFilter(e.target.value)}
          className="min-h-[44px] border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111]"
        >
          <option value="all">Store: All</option>
          <option value="store-1">Store 1</option>
          <option value="store-2">Store 2</option>
        </select>

        <select
          value={channelFilter}
          onChange={(e) => setChannelFilter(e.target.value)}
          className="min-h-[44px] border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111]"
        >
          <option value="all">Channel: All</option>
          {SALES_CHANNELS.map((ch) => (
            <option key={ch} value={ch}>
              {ch}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-[44px] border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111]"
        >
          <option value="all">Status: All</option>
          <option value="Completed">Completed</option>
          <option value="Partially Returned">Partially Returned</option>
          <option value="Returned">Returned</option>
          <option value="Cancelled">Cancelled</option>
          <option value="Draft">Draft</option>
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="min-h-[44px] border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111]"
        >
          <option value="newest">Sort: Newest</option>
          <option value="oldest">Sort: Oldest</option>
          <option value="revenue-desc">Sort: Highest Revenue</option>
          <option value="profit-desc">Sort: Highest Profit</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center border border-[#E2E2E2] bg-white py-20">
          <Loader2 className="h-6 w-6 animate-spin text-[#111111]" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="border border-[#E2E2E2] bg-white px-6 py-16 text-center">
          <p className="font-serif text-2xl text-[#111111]">No sales recorded yet</p>
          <p className="mt-2 text-sm text-[#666666]">
            Confirmed orders recorded in Record Sale will appear here with real-time revenue and profit snapshots.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Sales Cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((sale) => {
              const totalUnits = (sale.items || []).reduce(
                (s, it) => s + (it.netQuantity ?? it.quantity),
                0
              );
              const canMutate =
                sale.saleStatus === "Completed" ||
                sale.saleStatus === "Partially Returned";

              return (
                <article
                  key={`card-${sale.id}`}
                  className="space-y-3 border border-[#E2E2E2] bg-white p-4 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-[#111111]">
                        {sale.invoiceNumber}
                      </p>
                      <p className="text-[#666666]">
                        {sale.dateKey} · {sale.storeName} ({sale.salesChannel})
                      </p>
                    </div>
                    <span className="border border-[#111111] px-2 py-0.5 text-[10px] uppercase">
                      {sale.saleStatus}
                    </span>
                  </div>

                  <p className="text-[#333333]">
                    {(sale.items || [])
                      .map((it) => `${it.productName} (${it.size}) × ${it.quantity}`)
                      .join(", ")}
                  </p>

                  <div className="grid grid-cols-3 gap-2 border-t border-[#EFEFEF] pt-3">
                    <div>
                      <span className="block text-[10px] text-[#666666] uppercase">
                        Revenue
                      </span>
                      <span className="font-medium text-[#111111]">
                        {formatInrFromPaise(sale.netRevenuePaise)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-[#666666] uppercase">
                        Cost
                      </span>
                      <span className="text-[#111111]">
                        {formatInrFromPaise(sale.netCostPaise)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-[#666666] uppercase">
                        Profit
                      </span>
                      <span className="font-medium text-[#111111]">
                        {formatInrFromPaise(sale.netGrossProfitPaise)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#666666]">
                    <span>
                      Qty: {totalUnits} · {sale.paymentMethod} ({sale.paymentStatus})
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setInvoiceSale(sale)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1 border border-[#D4D4D4] px-2 text-[11px] uppercase"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>Invoice</span>
                    </button>
                    <button
                      type="button"
                      disabled={!canMutate}
                      onClick={() => openReturnModal(sale)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1 border border-[#D4D4D4] px-2 text-[11px] uppercase disabled:opacity-40"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Return</span>
                    </button>
                    <button
                      type="button"
                      disabled={!canMutate}
                      onClick={() => setCancelTarget(sale)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1 border border-[#D4D4D4] px-2 text-[11px] uppercase disabled:opacity-40"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      <span>Cancel</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop Sales Table */}
          <div className="hidden overflow-x-auto border border-[#E2E2E2] bg-white md:block">
            <table className="w-full min-w-[960px] text-left text-xs">
              <thead className="border-b border-[#E2E2E2] bg-[#FAFAFA] text-[10px] tracking-[0.18em] text-[#555555] uppercase">
                <tr>
                  <th className="px-4 py-3.5">Invoice</th>
                  <th className="px-4 py-3.5">Products</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Store / Channel</th>
                  <th className="px-4 py-3.5">Qty</th>
                  <th className="px-4 py-3.5">Revenue</th>
                  <th className="px-4 py-3.5">Cost</th>
                  <th className="px-4 py-3.5">Gross Profit</th>
                  <th className="px-4 py-3.5">Payment</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFEF]">
                {filtered.map((sale) => {
                  const netUnits = (sale.items || []).reduce(
                    (s, it) => s + (it.netQuantity ?? it.quantity),
                    0
                  );
                  const canMutate =
                    sale.saleStatus === "Completed" ||
                    sale.saleStatus === "Partially Returned";

                  return (
                    <tr key={sale.id} className="hover:bg-[#FAFAFA]">
                      <td className="px-4 py-3.5 font-medium text-[#111111]">
                        <p>{sale.invoiceNumber}</p>
                        {sale.customerName && (
                          <p className="text-[11px] font-normal text-[#666666]">
                            {sale.customerName}
                          </p>
                        )}
                      </td>
                      <td className="max-w-[230px] px-4 py-3.5 text-[#333333]">
                        {(sale.items || []).map((it, idx) => (
                          <p key={idx} className="truncate">
                            {it.productName} ({it.size}) × {it.quantity}
                            {it.returnedQty > 0 ? ` [-${it.returnedQty}]` : ""}
                          </p>
                        ))}
                      </td>
                      <td className="px-4 py-3.5 text-[#555555]">{sale.dateKey}</td>
                      <td className="px-4 py-3.5">
                        <p className="text-[#111111]">{sale.storeName}</p>
                        <p className="text-[11px] text-[#666666]">{sale.salesChannel}</p>
                      </td>
                      <td className="px-4 py-3.5 text-[#111111]">{netUnits}</td>
                      <td className="px-4 py-3.5 font-medium text-[#111111]">
                        {formatInrFromPaise(sale.netRevenuePaise)}
                      </td>
                      <td className="px-4 py-3.5 text-[#555555]">
                        {formatInrFromPaise(sale.netCostPaise)}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#111111]">
                        {formatInrFromPaise(sale.netGrossProfitPaise)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="block text-[#111111]">{sale.paymentMethod}</span>
                        <span className="text-[11px] text-[#666666]">
                          {sale.paymentStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-block border px-2 py-0.5 text-[10px] tracking-[0.14em] uppercase ${
                            sale.saleStatus === "Completed"
                              ? "border-[#111111] bg-[#111111] text-white"
                              : "border-[#D4D4D4] bg-[#F5F5F5] text-[#555555]"
                          }`}
                        >
                          {sale.saleStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setInvoiceSale(sale)}
                            title="View / Print Invoice"
                            className="inline-flex h-9 w-9 items-center justify-center border border-[#D4D4D4] hover:border-[#111111]"
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={!canMutate}
                            onClick={() => openReturnModal(sale)}
                            title="Process Return"
                            className="inline-flex h-9 w-9 items-center justify-center border border-[#D4D4D4] hover:border-[#111111] disabled:opacity-40"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={!canMutate}
                            onClick={() => setCancelTarget(sale)}
                            title="Cancel Sale"
                            className="inline-flex h-9 w-9 items-center justify-center border border-[#D4D4D4] hover:bg-[#111111] hover:text-white disabled:opacity-40"
                          >
                            <Ban className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Invoice View / Print Modal */}
      {invoiceSale && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Printable Invoice"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-[#111111] bg-white p-6 text-[#111111] shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#111111] pb-4">
              <div>
                <p className="font-serif text-3xl tracking-[0.22em]">ZYVN</p>
                <p className="mt-1 text-xs uppercase tracking-[0.18em] text-[#555555]">
                  Sales Invoice · {invoiceSale.invoiceNumber}
                </p>
              </div>
              <div className="flex items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-[40px] items-center gap-2 border border-[#111111] bg-[#111111] px-4 py-2 text-xs tracking-[0.14em] text-white uppercase"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInvoiceSale(null)}
                  aria-label="Close invoice"
                  className="inline-flex h-10 w-10 items-center justify-center border border-[#D4D4D4]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-[#666666] uppercase">Store / Channel</p>
                <p className="mt-1 font-medium">
                  {invoiceSale.storeName} ({invoiceSale.salesChannel})
                </p>
                <p className="mt-1 text-[#555555]">Date: {invoiceSale.dateKey}</p>
              </div>
              <div className="text-right">
                <p className="text-[#666666] uppercase">Customer</p>
                <p className="mt-1 font-medium">
                  {invoiceSale.customerName || "Walk-In Customer"}
                </p>
                {invoiceSale.customerPhone && (
                  <p className="mt-0.5 text-[#555555]">{invoiceSale.customerPhone}</p>
                )}
              </div>
            </div>

            <table className="mt-6 w-full border-t border-b border-[#E2E2E2] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E2E2] text-[10px] tracking-[0.14em] text-[#666666] uppercase">
                  <th className="py-2.5">Item</th>
                  <th className="py-2.5">Size</th>
                  <th className="py-2.5">Qty</th>
                  <th className="py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFEF]">
                {(invoiceSale.items || []).map((it, i) => (
                  <tr key={i}>
                    <td className="py-2.5 font-medium">{it.productName}</td>
                    <td className="py-2.5">{it.size}</td>
                    <td className="py-2.5">
                      {it.quantity}
                      {it.returnedQty > 0 ? ` (-${it.returnedQty} ret)` : ""}
                    </td>
                    <td className="py-2.5 text-right">
                      {formatInrFromPaise(it.netRevenuePaise)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-4 space-y-1.5 text-right text-xs">
              <p>
                Discount:{" "}
                <span className="font-medium">
                  -{formatInrFromPaise(invoiceSale.discountPaise)}
                </span>
              </p>
              <p className="text-base font-medium">
                Net Total: {formatInrFromPaise(invoiceSale.netRevenuePaise)}
              </p>
              <p className="text-[#666666]">
                Payment: {invoiceSale.paymentMethod} · {invoiceSale.paymentStatus} ·{" "}
                {invoiceSale.saleStatus}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Process Return Modal */}
      {returnSale && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Process Return"
        >
          <form
            onSubmit={handleConfirmReturn}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto border border-[#111111] bg-white p-6 text-[#111111] shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#ECECEC] pb-3">
              <h2 className="font-serif text-2xl">
                Return Items — {returnSale.invoiceNumber}
              </h2>
              <button
                type="button"
                onClick={() => setReturnSale(null)}
                aria-label="Close"
                className="h-9 w-9 inline-flex items-center justify-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="divide-y divide-[#EFEFEF] border border-[#E2E2E2]">
              {(returnSale.items || []).map((it, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                >
                  <div>
                    <p className="font-medium">
                      {it.productName} ({it.size})
                    </p>
                    <p className="text-[#666666]">
                      Eligible for return: {it.netQuantity}
                    </p>
                  </div>
                  <input
                    type="number"
                    min="0"
                    max={it.netQuantity}
                    value={returnQtyMap[idx] ?? 0}
                    onChange={(e) =>
                      setReturnQtyMap((prev) => ({
                        ...prev,
                        [idx]: Math.min(
                          it.netQuantity,
                          Math.max(0, Math.floor(Number(e.target.value) || 0))
                        ),
                      }))
                    }
                    className="min-h-[40px] w-20 border border-[#D4D4D4] px-2.5 py-1.5 text-xs"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                Return Reason (Audit Note)
              </label>
              <input
                type="text"
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                placeholder="e.g., Size exchange / customer return"
                className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2 text-xs"
              />
            </div>

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={processingAction}
                onClick={() => setReturnSale(null)}
                className="min-h-[44px] border border-[#D4D4D4] px-5 py-2 text-xs uppercase"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={processingAction}
                className="min-h-[44px] border border-[#111111] bg-[#111111] px-5 py-2 text-xs font-medium text-white uppercase disabled:opacity-50"
              >
                {processingAction ? "Restoring Stock..." : "Confirm Return"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Cancel Sale Modal */}
      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Sale & Restore Stock"
        message={
          cancelTarget
            ? `Cancel invoice ${cancelTarget.invoiceNumber}? Remaining stock will be returned to ${cancelTarget.storeName} and an immutable audit entry will be recorded.`
            : ""
        }
        confirmLabel="Cancel Sale"
        loading={processingAction}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
