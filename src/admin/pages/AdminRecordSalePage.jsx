import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  Receipt,
  Trash2,
} from "lucide-react";
import { subscribeAllProducts } from "../../services/productService";
import { subscribeProductCosts } from "../../services/productCostService";
import { subscribeStores } from "../../services/storeService";
import { allocateSaleId, confirmSaleAtomic } from "../../services/salesService";
import { getStoreSizeStock } from "../../services/stockMath";
import { useAuth } from "../../context/AuthContext";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import {
  PAYMENT_METHODS,
  SALES_CHANNELS,
} from "../../utils/analytics";
import {
  calculateExpectedMarginPct,
  formatInrFromPaise,
  fromPaise,
  toPaise,
} from "../../utils/money";

function currentLocalDateTimeInput() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function AdminRecordSalePage() {
  useDocumentTitle("Record Sale", "Record confirmed store or WhatsApp footwear sale.");

  const { user } = useAuth();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [productCosts, setProductCosts] = useState({});
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);

  const [saleDateTime, setSaleDateTime] = useState(currentLocalDateTimeInput);
  const [customInvoiceNumber, setCustomInvoiceNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [salesChannel, setSalesChannel] = useState("Store 1");
  const [storeId, setStoreId] = useState("store-1");

  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [paymentStatus, setPaymentStatus] = useState("Paid");
  const [partialCashRupees, setPartialCashRupees] = useState("");
  const [orderDiscountRupees, setOrderDiscountRupees] = useState("");
  const [saleStatus, setSaleStatus] = useState("Completed");
  const [notes, setNotes] = useState("");

  // Line Item Draft Builder
  const [selectedProductId, setSelectedProductId] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [itemQty, setItemQty] = useState("1");
  const [itemSellingRupees, setItemSellingRupees] = useState("");
  const [itemCostRupees, setItemCostRupees] = useState("");
  const [itemDiscountRupees, setItemDiscountRupees] = useState("");

  const [items, setItems] = useState([]);
  const [pendingSaleId, setPendingSaleId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmedInfo, setConfirmedInfo] = useState(null);

  useEffect(() => {
    const unsubProducts = subscribeAllProducts(
      (list) => {
        setProducts(list);
        setLoading(false);
      },
      (err) => {
        setError(err?.message || "Failed to load products.");
        setLoading(false);
      }
    );

    const unsubCosts = subscribeProductCosts(
      (costMap) => setProductCosts(costMap),
      () => {}
    );

    const unsubStores = subscribeStores(
      (list) => setStores(list),
      () => {}
    );

    return () => {
      unsubProducts();
      unsubCosts();
      unsubStores();
    };
  }, []);

  const storeOptions = useMemo(() => {
    const s1 = stores.find((s) => s.id === "store-1")?.name || "Store 1";
    const s2 = stores.find((s) => s.id === "store-2")?.name || "Store 2";
    return [
      { id: "store-1", name: s1 },
      { id: "store-2", name: s2 },
    ];
  }, [stores]);

  const activeStoreName =
    storeOptions.find((s) => s.id === storeId)?.name ||
    (storeId === "store-2" ? "Store 2" : "Store 1");

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || null,
    [products, selectedProductId]
  );

  // Sync Store selection automatically when channel explicitly selects Store 1 or Store 2
  function handleChannelChange(nextChannel) {
    setSalesChannel(nextChannel);
    if (nextChannel === "Store 1") setStoreId("store-1");
    else if (nextChannel === "Store 2") setStoreId("store-2");
  }

  function handleSelectProduct(pid) {
    setSelectedProductId(pid);
    const prod = products.find((p) => p.id === pid);
    if (!prod) {
      setSelectedSize("");
      setItemSellingRupees("");
      setItemCostRupees("");
      return;
    }

    const firstSize = prod.sizes?.[0]?.label || "";
    setSelectedSize(firstSize);
    setItemSellingRupees(prod.price > 0 ? String(prod.price) : "0");

    const costRec = productCosts[pid];
    setItemCostRupees(
      costRec?.purchaseCostPaise > 0 ? String(fromPaise(costRec.purchaseCostPaise)) : "0"
    );
    setItemDiscountRupees("");
    setItemQty("1");
  }

  const availableInSelectedStore = useMemo(() => {
    if (!selectedProduct || !selectedSize) return 0;
    const sizeObj = (selectedProduct.sizes || []).find(
      (s) => s.label === selectedSize
    );
    if (!sizeObj) return 0;
    const rawAvailable = getStoreSizeStock(sizeObj, storeId);
    const alreadyAdded = items
      .filter(
        (it) => it.productId === selectedProduct.id && it.size === selectedSize
      )
      .reduce((s, it) => s + it.quantity, 0);
    return Math.max(0, rawAvailable - alreadyAdded);
  }, [selectedProduct, selectedSize, storeId, items]);

  function handleAddLineItem() {
    setError("");
    if (!selectedProduct) {
      setError("Please select a product.");
      return;
    }
    if (!selectedSize) {
      setError("Please select a shoe size.");
      return;
    }

    const qty = Math.floor(Number(itemQty) || 0);
    if (qty <= 0) {
      setError("Quantity must be at least 1.");
      return;
    }

    if (saleStatus === "Completed" && qty > availableInSelectedStore) {
      setError(
        `Insufficient stock for ${selectedProduct.name} (${selectedSize}) at ${activeStoreName}. Available: ${availableInSelectedStore}.`
      );
      return;
    }

    const unitSellingPricePaise = Math.max(0, toPaise(itemSellingRupees));
    const purchaseCostPaise = Math.max(0, toPaise(itemCostRupees));
    const lineDiscountPaise = Math.min(
      unitSellingPricePaise * qty,
      Math.max(0, toPaise(itemDiscountRupees))
    );
    const regularPricePaise = Math.max(
      unitSellingPricePaise,
      toPaise(selectedProduct.originalPrice || selectedProduct.price || 0)
    );

    setItems((prev) => [
      ...prev,
      {
        key: `${selectedProduct.id}-${selectedSize}-${Date.now()}`,
        productId: selectedProduct.id,
        productName: selectedProduct.name,
        sku: selectedProduct.sku || "",
        size: selectedSize,
        quantity: qty,
        purchaseCostPaise,
        regularPricePaise,
        unitSellingPricePaise,
        lineDiscountPaise,
      },
    ]);

    setItemQty("1");
    setItemDiscountRupees("");
  }

  function handleRemoveLineItem(key) {
    setItems((prev) => prev.filter((it) => it.key !== key));
  }

  const summary = useMemo(() => {
    const grossSubtotalPaise = items.reduce(
      (s, it) => s + it.unitSellingPricePaise * it.quantity,
      0
    );
    const lineDiscountSumPaise = items.reduce((s, it) => s + it.lineDiscountPaise, 0);
    const orderExtraDiscountPaise = Math.max(0, toPaise(orderDiscountRupees));
    const totalDiscountPaise = Math.min(
      grossSubtotalPaise,
      lineDiscountSumPaise + orderExtraDiscountPaise
    );
    const totalRevenuePaise = Math.max(0, grossSubtotalPaise - totalDiscountPaise);
    const totalCostPaise = items.reduce(
      (s, it) => s + it.purchaseCostPaise * it.quantity,
      0
    );
    const grossProfitPaise = totalRevenuePaise - totalCostPaise;
    const marginPct = calculateExpectedMarginPct(totalRevenuePaise, totalCostPaise);
    return {
      grossSubtotalPaise,
      totalDiscountPaise,
      totalRevenuePaise,
      totalCostPaise,
      grossProfitPaise,
      marginPct,
      totalUnits: items.reduce((s, it) => s + it.quantity, 0),
    };
  }, [items, orderDiscountRupees]);

  async function handleConfirmSale(e) {
    e.preventDefault();
    if (submitting) return;
    setError("");

    if (items.length === 0) {
      setError("Please add at least one product line item before confirming.");
      return;
    }

    const partialPaise = toPaise(partialCashRupees);
    if (paymentStatus === "Partial" && partialPaise <= 0) {
      setError("Enter the partial cash amount received.");
      return;
    }

    try {
      setSubmitting(true);
      const targetSaleId = pendingSaleId || allocateSaleId();
      if (!pendingSaleId) {
        setPendingSaleId(targetSaleId);
      }

      const result = await confirmSaleAtomic(
        targetSaleId,
        {
          invoiceNumber: customInvoiceNumber.trim(),
          saleDateTime,
          customerName,
          customerPhone,
          salesChannel,
          storeId,
          storeName: activeStoreName,
          items,
          orderDiscountPaise: toPaise(orderDiscountRupees),
          paymentMethod,
          paymentStatus,
          cashReceivedPaise: partialPaise,
          saleStatus,
          notes,
        },
        { uid: user?.uid || "", email: user?.email || "" }
      );

      setConfirmedInfo({
        saleId: result.saleId,
        invoiceNumber: result.invoiceNumber,
        revenuePaise: summary.totalRevenuePaise,
        grossProfitPaise: summary.grossProfitPaise,
        units: summary.totalUnits,
      });

      // Reset form & allocate fresh sale session ID so next sale is cleanly distinct
      setItems([]);
      setCustomerName("");
      setCustomerPhone("");
      setCustomInvoiceNumber("");
      setOrderDiscountRupees("");
      setPartialCashRupees("");
      setNotes("");
      setPendingSaleId("");
    } catch (err) {
      console.error("[ZYVN Firestore] Confirm sale error:", err);
      setError(err?.message || "Could not confirm sale. No stock was changed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-zyvn-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E2E2] pb-5">
        <div>
          <p className="text-[11px] tracking-[0.24em] text-[#666666] uppercase">
            POS & WhatsApp Order Fulfillment
          </p>
          <h1 className="mt-1 font-serif text-3xl text-[#111111] sm:text-4xl">
            Record Sale
          </h1>
        </div>
        <Link
          to="/admin/sales"
          className="inline-flex min-h-[44px] items-center gap-2 border border-[#D4D4D4] bg-white px-4 py-2.5 text-xs tracking-[0.16em] text-[#111111] uppercase hover:border-[#111111]"
        >
          <Receipt className="h-4 w-4" />
          <span>View Sales History</span>
        </Link>
      </div>

      {confirmedInfo && (
        <div
          role="status"
          className="flex flex-col justify-between gap-4 border border-[#111111] bg-white p-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#111111]" />
            <div className="text-xs leading-relaxed text-[#111111]">
              <p className="font-medium uppercase tracking-[0.14em]">
                Sale Confirmed — Invoice {confirmedInfo.invoiceNumber}
              </p>
              <p className="mt-1 text-[#555555]">
                {confirmedInfo.units} pair(s) · Revenue:{" "}
                <strong>{formatInrFromPaise(confirmedInfo.revenuePaise)}</strong> · Gross Profit:{" "}
                <strong>{formatInrFromPaise(confirmedInfo.grossProfitPaise)}</strong>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => navigate("/admin/sales")}
              className="min-h-[44px] border border-[#111111] bg-[#111111] px-4 py-2 text-xs tracking-[0.16em] text-white uppercase hover:bg-[#2A2A2A]"
            >
              View / Print Invoice
            </button>
          </div>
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

      {loading ? (
        <div className="flex justify-center border border-[#E2E2E2] bg-white py-20">
          <Loader2 className="h-6 w-6 animate-spin text-[#111111]" />
        </div>
      ) : (
        <form onSubmit={handleConfirmSale} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Customer, Fulfillment & Product Line Builder */}
          <div className="space-y-6 lg:col-span-8">
            <section className="space-y-5 border border-[#E2E2E2] bg-white p-4 sm:p-6">
              <h2 className="border-b border-[#ECECEC] pb-3 font-serif text-2xl text-[#111111]">
                Order & Fulfillment Details
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                    Invoice # (Auto if blank)
                  </label>
                  <input
                    type="text"
                    value={customInvoiceNumber}
                    onChange={(e) => setCustomInvoiceNumber(e.target.value)}
                    placeholder="Auto: ZYVN-YYYYMMDD-0001"
                    className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                    Sale Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={saleDateTime}
                    onChange={(e) => setSaleDateTime(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                    Sales Channel
                  </label>
                  <select
                    value={salesChannel}
                    onChange={(e) => handleChannelChange(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  >
                    {SALES_CHANNELS.map((ch) => (
                      <option key={ch} value={ch}>
                        {ch}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                    Fulfilling Store *
                  </label>
                  <select
                    value={storeId}
                    onChange={(e) => setStoreId(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  >
                    {storeOptions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                    Customer Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Walk-in / Customer name"
                    className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                    Customer Phone (Optional)
                  </label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 ..."
                    className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>
            </section>

            {/* Add Products to Sale */}
            <section className="space-y-5 border border-[#E2E2E2] bg-white p-4 sm:p-6">
              <div className="border-b border-[#ECECEC] pb-3">
                <h2 className="font-serif text-2xl text-[#111111]">
                  Add Footwear Items
                </h2>
                <p className="text-xs text-[#666666]">
                  Stock is validated and deducted from <strong>{activeStoreName}</strong>.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                <div className="sm:col-span-6">
                  <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                    Product *
                  </label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => handleSelectProduct(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  >
                    <option value="">Select footwear product...</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} {p.sku ? `(${p.sku})` : ""} — Stock: {p.totalStock}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                    Size *
                  </label>
                  <select
                    value={selectedSize}
                    onChange={(e) => setSelectedSize(e.target.value)}
                    disabled={!selectedProduct}
                    className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111] focus:border-[#111111] focus:outline-none disabled:opacity-50"
                  >
                    <option value="">Select size</option>
                    {(selectedProduct?.sizes || []).map((sz) => {
                      const avail = getStoreSizeStock(sz, storeId);
                      return (
                        <option key={sz.label} value={sz.label}>
                          {sz.label} ({avail} in {activeStoreName})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                    Quantity ({availableInSelectedStore} avail.)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={itemQty}
                    onChange={(e) => setItemQty(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                    Unit Cost Snapshot (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={itemCostRupees}
                    onChange={(e) => setItemCostRupees(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                    Selling Price / Unit (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={itemSellingRupees}
                    onChange={(e) => setItemSellingRupees(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                    Line Discount (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={itemDiscountRupees}
                    onChange={(e) => setItemDiscountRupees(e.target.value)}
                    placeholder="0"
                    className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  />
                </div>

                <div className="flex items-end sm:col-span-3">
                  <button
                    type="button"
                    onClick={handleAddLineItem}
                    className="zyvn-btn inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 border border-[#111111] bg-[#111111] px-4 py-2 text-xs tracking-[0.16em] text-white uppercase hover:bg-[#2A2A2A]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Item</span>
                  </button>
                </div>
              </div>

              {/* Line Items List */}
              {items.length > 0 && (
                <div className="divide-y divide-[#ECECEC] border border-[#E2E2E2]">
                  {items.map((it) => {
                    const lineRev =
                      it.unitSellingPricePaise * it.quantity - it.lineDiscountPaise;
                    const lineCost = it.purchaseCostPaise * it.quantity;
                    const lineProfit = lineRev - lineCost;
                    return (
                      <div
                        key={it.key}
                        className="flex flex-col justify-between gap-3 px-4 py-3 text-xs sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-[#111111]">
                            {it.productName} · {it.size} × {it.quantity}
                          </p>
                          <p className="mt-0.5 text-[#666666]">
                            Unit: {formatInrFromPaise(it.unitSellingPricePaise)} · Cost:{" "}
                            {formatInrFromPaise(it.purchaseCostPaise)}
                            {it.lineDiscountPaise > 0
                              ? ` · Disc: -${formatInrFromPaise(it.lineDiscountPaise)}`
                              : ""}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-4 sm:justify-end">
                          <div className="text-right">
                            <p className="font-medium text-[#111111]">
                              {formatInrFromPaise(lineRev)}
                            </p>
                            <p className="text-[11px] text-[#555555]">
                              Profit: {formatInrFromPaise(lineProfit)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveLineItem(it.key)}
                            aria-label={`Remove ${it.productName}`}
                            className="inline-flex h-10 w-10 items-center justify-center text-[#666666] hover:text-[#111111]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Payment & Notes */}
            <section className="space-y-5 border border-[#E2E2E2] bg-white p-4 sm:p-6">
              <h2 className="border-b border-[#ECECEC] pb-3 font-serif text-2xl text-[#111111]">
                Payment & Notes
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                    Payment Status
                  </label>
                  <select
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                    <option value="Partial">Partial</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                    Sale Status
                  </label>
                  <select
                    value={saleStatus}
                    onChange={(e) => setSaleStatus(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  >
                    <option value="Completed">Completed (Deducts Stock)</option>
                    <option value="Draft">Draft (No Stock Deduction)</option>
                  </select>
                </div>
              </div>

              {paymentStatus === "Partial" && (
                <div className="sm:max-w-xs">
                  <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                    Cash / Amount Received (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={partialCashRupees}
                    onChange={(e) => setPartialCashRupees(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2 text-xs text-[#111111]"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                  Additional Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional delivery, WhatsApp reference, or customer fit notes..."
                  className="mt-1.5 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>
            </section>
          </div>

          {/* Right Column: Live Sale Financial Summary */}
          <aside className="lg:col-span-4">
            <div className="space-y-5 border border-[#E2E2E2] bg-white p-4 sm:p-6 lg:sticky lg:top-24">
              <h2 className="border-b border-[#ECECEC] pb-3 font-serif text-2xl text-[#111111]">
                Sale Profit Preview
              </h2>

              <div>
                <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                  Order-Level Extra Discount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={orderDiscountRupees}
                  onChange={(e) => setOrderDiscountRupees(e.target.value)}
                  placeholder="0"
                  className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2 text-xs text-[#111111]"
                />
              </div>

              <dl className="space-y-2.5 border-t border-[#ECECEC] pt-4 text-xs">
                <div className="flex justify-between">
                  <dt className="text-[#666666]">Line Items / Units</dt>
                  <dd className="font-medium text-[#111111]">
                    {items.length} ({summary.totalUnits} pairs)
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#666666]">Gross Subtotal</dt>
                  <dd className="text-[#111111]">
                    {formatInrFromPaise(summary.grossSubtotalPaise)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#666666]">Total Discount</dt>
                  <dd className="text-[#111111]">
                    -{formatInrFromPaise(summary.totalDiscountPaise)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-[#ECECEC] pt-2.5 text-sm font-medium">
                  <dt className="text-[#111111]">Net Sale Revenue</dt>
                  <dd className="text-[#111111]">
                    {formatInrFromPaise(summary.totalRevenuePaise)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#666666]">Purchase Cost Snapshot</dt>
                  <dd className="text-[#111111]">
                    {formatInrFromPaise(summary.totalCostPaise)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-[#ECECEC] pt-2.5 text-sm font-medium">
                  <dt className="text-[#111111]">Gross Profit ({summary.marginPct}%)</dt>
                  <dd className="text-[#111111]">
                    {formatInrFromPaise(summary.grossProfitPaise)}
                  </dd>
                </div>
              </dl>

              <button
                type="submit"
                disabled={submitting || items.length === 0}
                className="zyvn-btn inline-flex min-h-[48px] w-full items-center justify-center gap-2 border border-[#111111] bg-[#111111] px-6 py-3.5 text-xs font-medium tracking-[0.2em] text-white uppercase hover:bg-[#2A2A2A] disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Recording Sale...</span>
                  </>
                ) : (
                  <span>
                    {saleStatus === "Completed" ? "Confirm Sale" : "Save Sale Draft"}
                  </span>
                )}
              </button>

              <p className="text-[11px] leading-relaxed text-[#666666]">
                Confirming a completed sale executes an atomic Firestore transaction to deduct store & size stock and prevent negative inventory.
              </p>
            </div>
          </aside>
        </form>
      )}
    </div>
  );
}
