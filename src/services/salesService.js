import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "../firebase/config";
import {
  formatFirestoreError,
  sanitizeFirestoreData,
  withFirestoreTimeout,
} from "./firestoreHelpers";
import { applyStoreSizeStockDelta } from "./stockMath";
import { toLocalDateKey, toMonthKey } from "../utils/money";

const SALES_COL = "sales";
const PRODUCTS_COL = "products";
const MOVEMENTS_COL = "inventoryMovements";
const AUDIT_LOGS_COL = "auditLogs";
const INVOICE_COUNTER_DOC = "salesInvoice";

function normalizeSaleDoc(snap) {
  const data = snap.data() || {};
  const saleDateObj = data.saleTimestamp?.toDate
    ? data.saleTimestamp.toDate()
    : data.createdAt?.toDate
    ? data.createdAt.toDate()
    : new Date();
  const dateKey = data.dateKey || toLocalDateKey(saleDateObj);

  const items = Array.isArray(data.items)
    ? data.items.map((item) => {
        const qty = Math.max(0, Math.floor(Number(item.quantity) || 0));
        const returnedQty = Math.max(0, Math.floor(Number(item.returnedQty) || 0));
        const netQuantity =
          typeof item.netQuantity === "number"
            ? Math.max(0, item.netQuantity)
            : Math.max(0, qty - returnedQty);
        return {
          productId: item.productId || "",
          productName: item.productName || "",
          sku: item.sku || "",
          size: item.size || "",
          quantity: qty,
          returnedQty,
          netQuantity,
          purchaseCostPaise: Math.max(0, Math.round(Number(item.purchaseCostPaise) || 0)),
          regularPricePaise: Math.max(0, Math.round(Number(item.regularPricePaise) || 0)),
          unitSellingPricePaise: Math.max(
            0,
            Math.round(Number(item.unitSellingPricePaise) || 0)
          ),
          lineDiscountPaise: Math.max(0, Math.round(Number(item.lineDiscountPaise) || 0)),
          lineRevenuePaise: Math.round(Number(item.lineRevenuePaise) || 0),
          lineCostPaise: Math.round(Number(item.lineCostPaise) || 0),
          lineGrossProfitPaise: Math.round(Number(item.lineGrossProfitPaise) || 0),
          netRevenuePaise: Math.round(
            Number(item.netRevenuePaise ?? item.lineRevenuePaise) || 0
          ),
          netCostPaise: Math.round(
            Number(item.netCostPaise ?? item.lineCostPaise) || 0
          ),
          netGrossProfitPaise: Math.round(
            Number(item.netGrossProfitPaise ?? item.lineGrossProfitPaise) || 0
          ),
        };
      })
    : [];

  return {
    id: snap.id,
    invoiceNumber: data.invoiceNumber || snap.id,
    saleDate: data.saleDate || dateKey,
    dateKey,
    monthKey: data.monthKey || toMonthKey(dateKey),
    saleTimestamp: data.saleTimestamp || null,
    customerName: data.customerName || "",
    customerPhone: data.customerPhone || "",
    salesChannel: data.salesChannel || "Store 1",
    storeId: data.storeId || "store-1",
    storeName: data.storeName || (data.storeId === "store-2" ? "Store 2" : "Store 1"),
    items,
    grossSubtotalPaise: Math.round(Number(data.grossSubtotalPaise) || 0),
    discountPaise: Math.round(Number(data.discountPaise) || 0),
    totalRevenuePaise: Math.round(Number(data.totalRevenuePaise) || 0),
    totalCostPaise: Math.round(Number(data.totalCostPaise) || 0),
    totalGrossProfitPaise: Math.round(Number(data.totalGrossProfitPaise) || 0),
    returnedRevenuePaise: Math.round(Number(data.returnedRevenuePaise) || 0),
    returnedCostPaise: Math.round(Number(data.returnedCostPaise) || 0),
    netRevenuePaise: Math.round(
      Number(data.netRevenuePaise ?? data.totalRevenuePaise) || 0
    ),
    netCostPaise: Math.round(Number(data.netCostPaise ?? data.totalCostPaise) || 0),
    netGrossProfitPaise: Math.round(
      Number(data.netGrossProfitPaise ?? data.totalGrossProfitPaise) || 0
    ),
    paymentMethod: data.paymentMethod || "Cash",
    paymentStatus: data.paymentStatus || "Paid",
    cashReceivedPaise: Math.round(Number(data.cashReceivedPaise) || 0),
    saleStatus: data.saleStatus || "Completed",
    notes: data.notes || "",
    cancellationReason: data.cancellationReason || "",
    returnReason: data.returnReason || "",
    createdAt: data.createdAt || null,
    updatedAt: data.updatedAt || null,
  };
}

export function allocateSaleId() {
  if (!isFirebaseConfigured || !db) return "";
  return doc(collection(db, SALES_COL)).id;
}

export function subscribeSales(onData, onError) {
  if (!isFirebaseConfigured || !db) {
    onData([]);
    return () => {};
  }

  const q = query(collection(db, SALES_COL), orderBy("saleTimestamp", "desc"));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map(normalizeSaleDoc));
    },
    (err) => {
      console.error("[ZYVN Firestore] Sales sync error:", err?.code, err?.message, err);
      if (onError) onError(formatFirestoreError(err, "load sales history"));
    }
  );
}

export function buildNextInvoiceNumber(seq, dateObj = new Date()) {
  const compactDate = toLocalDateKey(dateObj).replace(/-/g, "");
  return `ZYVN-${compactDate}-${String(seq).padStart(4, "0")}`;
}

export async function confirmSaleAtomic(saleId, saleInput, actor = {}) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }

  const targetSaleId = saleId || allocateSaleId();
  const rawItems = Array.isArray(saleInput?.items) ? saleInput.items : [];
  if (rawItems.length === 0) {
    throw new Error("Please add at least one product to the sale before confirming.");
  }

  const storeId = saleInput.storeId === "store-2" ? "store-2" : "store-1";
  const storeName = saleInput.storeName || (storeId === "store-2" ? "Store 2" : "Store 1");
  const saleDateObj = saleInput.saleTimestamp instanceof Date
    ? saleInput.saleTimestamp
    : saleInput.saleDateTime
    ? new Date(saleInput.saleDateTime)
    : new Date();
  const validSaleDate = Number.isNaN(saleDateObj.getTime()) ? new Date() : saleDateObj;
  const dateKey = toLocalDateKey(validSaleDate);

  // Validate line items strictly up front
  const preparedItems = rawItems.map((item) => {
    const qty = Math.floor(Number(item.quantity) || 0);
    if (!item.productId || !String(item.size || "").trim()) {
      throw new Error("Every line item must select a product and shoe size.");
    }
    if (qty <= 0) {
      throw new Error(`Quantity for ${item.productName || "product"} must be at least 1.`);
    }

    const purchaseCostPaise = Math.max(0, Math.round(Number(item.purchaseCostPaise) || 0));
    const unitSellingPricePaise = Math.max(
      0,
      Math.round(Number(item.unitSellingPricePaise) || 0)
    );
    const regularPricePaise = Math.max(
      unitSellingPricePaise,
      Math.round(Number(item.regularPricePaise) || unitSellingPricePaise)
    );
    const lineGrossBeforeDiscount = unitSellingPricePaise * qty;
    const lineDiscountPaise = Math.min(
      lineGrossBeforeDiscount,
      Math.max(0, Math.round(Number(item.lineDiscountPaise) || 0))
    );
    const lineRevenuePaise = lineGrossBeforeDiscount - lineDiscountPaise;
    const lineCostPaise = purchaseCostPaise * qty;
    const lineGrossProfitPaise = lineRevenuePaise - lineCostPaise;

    return {
      productId: item.productId,
      productName: String(item.productName || "").trim(),
      sku: String(item.sku || "").trim(),
      size: String(item.size).trim(),
      quantity: qty,
      returnedQty: 0,
      netQuantity: qty,
      purchaseCostPaise,
      regularPricePaise,
      unitSellingPricePaise,
      lineDiscountPaise,
      lineRevenuePaise,
      lineCostPaise,
      lineGrossProfitPaise,
      netRevenuePaise: lineRevenuePaise,
      netCostPaise: lineCostPaise,
      netGrossProfitPaise: lineGrossProfitPaise,
    };
  });

  const grossSubtotalPaise = preparedItems.reduce(
    (s, it) => s + it.unitSellingPricePaise * it.quantity,
    0
  );
  const itemDiscountSumPaise = preparedItems.reduce(
    (s, it) => s + it.lineDiscountPaise,
    0
  );
  const orderExtraDiscountPaise = Math.max(
    0,
    Math.round(Number(saleInput.orderDiscountPaise) || 0)
  );
  const totalDiscountPaise = Math.min(
    grossSubtotalPaise,
    itemDiscountSumPaise + orderExtraDiscountPaise
  );
  const totalRevenuePaise = Math.max(0, grossSubtotalPaise - totalDiscountPaise);
  const totalCostPaise = preparedItems.reduce((s, it) => s + it.lineCostPaise, 0);
  const totalGrossProfitPaise = totalRevenuePaise - totalCostPaise;

  // Allocate any order-level extra discount proportionally across line items so per-item returns reconcile cleanly
  if (orderExtraDiscountPaise > 0 && preparedItems.length > 0) {
    let remainingExtra = Math.min(
      orderExtraDiscountPaise,
      Math.max(0, grossSubtotalPaise - itemDiscountSumPaise)
    );
    const baseNetSum = preparedItems.reduce((s, it) => s + it.lineRevenuePaise, 0);
    preparedItems.forEach((it, idx) => {
      const share =
        idx === preparedItems.length - 1 || baseNetSum <= 0
          ? remainingExtra
          : Math.min(
              remainingExtra,
              Math.round((it.lineRevenuePaise / baseNetSum) * orderExtraDiscountPaise)
            );
      remainingExtra -= share;
      it.lineDiscountPaise += share;
      it.lineRevenuePaise = Math.max(0, it.lineRevenuePaise - share);
      it.lineGrossProfitPaise = it.lineRevenuePaise - it.lineCostPaise;
      it.netRevenuePaise = it.lineRevenuePaise;
      it.netGrossProfitPaise = it.lineGrossProfitPaise;
    });
  }

  const paymentStatus = ["Paid", "Pending", "Partial"].includes(saleInput.paymentStatus)
    ? saleInput.paymentStatus
    : "Paid";
  const cashReceivedPaise =
    paymentStatus === "Paid"
      ? totalRevenuePaise
      : paymentStatus === "Pending"
      ? 0
      : Math.min(
          totalRevenuePaise,
          Math.max(0, Math.round(Number(saleInput.cashReceivedPaise) || 0))
        );

  const saleStatus = saleInput.saleStatus === "Draft" ? "Draft" : "Completed";

  return withFirestoreTimeout(
    runTransaction(db, async (tx) => {
      const saleRef = doc(db, SALES_COL, targetSaleId);
      const existingSaleSnap = await tx.get(saleRef);
      if (existingSaleSnap.exists()) {
        throw new Error(
          "This sale has already been confirmed. Duplicate submission blocked."
        );
      }

      const counterRef = doc(db, "counters", INVOICE_COUNTER_DOC);
      const counterSnap = await tx.get(counterRef);
      const currentSeq = counterSnap.exists()
        ? Math.max(0, Math.floor(Number(counterSnap.data()?.seq) || 0))
        : 0;
      const nextSeq = currentSeq + 1;
      const invoiceNumber =
        String(saleInput.invoiceNumber || "").trim() ||
        buildNextInvoiceNumber(nextSeq, validSaleDate);

      // Read all distinct products first inside transaction
      const uniqueProductIds = Array.from(
        new Set(preparedItems.map((it) => it.productId))
      );
      const productStateMap = new Map();

      for (const pid of uniqueProductIds) {
        const pRef = doc(db, PRODUCTS_COL, pid);
        const pSnap = await tx.get(pRef);
        if (!pSnap.exists()) {
          throw new Error(`Product "${pid}" no longer exists in Firestore.`);
        }
        const pData = pSnap.data() || {};
        productStateMap.set(pid, {
          ref: pRef,
          name: pData.name || "",
          sizes: pData.sizes,
          totalStock: pData.totalStock || 0,
          storeStockSummary: pData.storeStockSummary || {},
        });
      }

      // Deduct stock atomically across each item when sale is Completed
      if (saleStatus === "Completed") {
        for (const item of preparedItems) {
          const pState = productStateMap.get(item.productId);
          const nextState = applyStoreSizeStockDelta(
            pState.sizes,
            item.size,
            storeId,
            -item.quantity,
            item.productName || pState.name
          );
          pState.sizes = nextState.sizes;
          pState.totalStock = nextState.totalStock;
          pState.storeStockSummary = nextState.storeStockSummary;
        }

        for (const pState of productStateMap.values()) {
          tx.update(pState.ref, {
            sizes: pState.sizes,
            totalStock: pState.totalStock,
            storeStockSummary: pState.storeStockSummary,
            updatedAt: serverTimestamp(),
          });
        }
      }

      tx.set(
        counterRef,
        {
          seq: nextSeq,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      tx.set(
        saleRef,
        sanitizeFirestoreData({
          invoiceNumber,
          saleDate: dateKey,
          dateKey,
          monthKey: toMonthKey(dateKey),
          saleTimestamp: Timestamp.fromDate(validSaleDate),
          customerName: String(saleInput.customerName || "").trim(),
          customerPhone: String(saleInput.customerPhone || "").trim(),
          salesChannel: saleInput.salesChannel || storeName,
          storeId,
          storeName,
          items: preparedItems,
          grossSubtotalPaise,
          discountPaise: totalDiscountPaise,
          totalRevenuePaise,
          totalCostPaise,
          totalGrossProfitPaise,
          returnedRevenuePaise: 0,
          returnedCostPaise: 0,
          netRevenuePaise: totalRevenuePaise,
          netCostPaise: totalCostPaise,
          netGrossProfitPaise: totalGrossProfitPaise,
          paymentMethod: saleInput.paymentMethod || "Cash",
          paymentStatus,
          cashReceivedPaise,
          saleStatus,
          notes: String(saleInput.notes || "").trim(),
          createdByUid: actor.uid || "",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      if (saleStatus === "Completed") {
        for (const item of preparedItems) {
          const mvRef = doc(collection(db, MOVEMENTS_COL));
          tx.set(
            mvRef,
            sanitizeFirestoreData({
              type: "sale",
              productId: item.productId,
              productName: item.productName,
              sku: item.sku,
              size: item.size,
              quantityDelta: -item.quantity,
              absQuantity: item.quantity,
              storeId,
              storeName,
              fromStoreId: "",
              fromStoreName: "",
              toStoreId: "",
              toStoreName: "",
              referenceId: invoiceNumber,
              notes: `Sale confirmed (${saleInput.salesChannel || storeName})`,
              dateKey,
              createdByUid: actor.uid || "",
              createdAt: serverTimestamp(),
            })
          );
        }
      }

      const auditRef = doc(collection(db, AUDIT_LOGS_COL));
      tx.set(
        auditRef,
        sanitizeFirestoreData({
          action: "SALE_CONFIRMED",
          entityType: "sale",
          entityId: targetSaleId,
          summary: `Confirmed invoice ${invoiceNumber} (${storeName}) · ${preparedItems.reduce(
            (s, i) => s + i.quantity,
            0
          )} pair(s)`,
          metadata: {
            invoiceNumber,
            totalRevenuePaise,
            totalCostPaise,
            totalGrossProfitPaise,
            saleStatus,
          },
          actorUid: actor.uid || "",
          actorEmail: actor.email || "",
          createdAt: serverTimestamp(),
        })
      );

      return { saleId: targetSaleId, invoiceNumber };
    }),
    "confirm sale"
  );
}

export async function cancelSaleAtomic(saleId, reason = "", actor = {}) {
  if (!isFirebaseConfigured || !db || !saleId) {
    throw new Error("Firebase is not configured.");
  }

  return withFirestoreTimeout(
    runTransaction(db, async (tx) => {
      const saleRef = doc(db, SALES_COL, saleId);
      const saleSnap = await tx.get(saleRef);
      if (!saleSnap.exists()) {
        throw new Error("Sale record could not be found.");
      }

      const sale = normalizeSaleDoc(saleSnap);
      if (sale.saleStatus === "Cancelled") {
        throw new Error("This sale is already cancelled.");
      }
      if (sale.saleStatus === "Returned") {
        throw new Error("This sale is already fully returned.");
      }

      const uniqueProductIds = Array.from(
        new Set(sale.items.filter((i) => i.netQuantity > 0).map((i) => i.productId))
      );
      const productStateMap = new Map();

      for (const pid of uniqueProductIds) {
        const pRef = doc(db, PRODUCTS_COL, pid);
        const pSnap = await tx.get(pRef);
        if (pSnap.exists()) {
          const pData = pSnap.data() || {};
          productStateMap.set(pid, {
            ref: pRef,
            name: pData.name || "",
            sizes: pData.sizes,
            totalStock: pData.totalStock || 0,
            storeStockSummary: pData.storeStockSummary || {},
          });
        }
      }

      // Restore remaining unreturned items back to original store & size
      for (const item of sale.items) {
        if (item.netQuantity <= 0) continue;
        const pState = productStateMap.get(item.productId);
        if (!pState) continue;

        const restored = applyStoreSizeStockDelta(
          pState.sizes,
          item.size,
          sale.storeId,
          item.netQuantity,
          item.productName || pState.name
        );
        pState.sizes = restored.sizes;
        pState.totalStock = restored.totalStock;
        pState.storeStockSummary = restored.storeStockSummary;
      }

      for (const pState of productStateMap.values()) {
        tx.update(pState.ref, {
          sizes: pState.sizes,
          totalStock: pState.totalStock,
          storeStockSummary: pState.storeStockSummary,
          updatedAt: serverTimestamp(),
        });
      }

      const cancelledItems = sale.items.map((it) => ({
        ...it,
        netQuantity: 0,
        netRevenuePaise: 0,
        netCostPaise: 0,
        netGrossProfitPaise: 0,
      }));

      tx.update(
        saleRef,
        sanitizeFirestoreData({
          items: cancelledItems,
          saleStatus: "Cancelled",
          paymentStatus: sale.cashReceivedPaise > 0 ? "Refunded" : sale.paymentStatus,
          netRevenuePaise: 0,
          netCostPaise: 0,
          netGrossProfitPaise: 0,
          returnedRevenuePaise: sale.totalRevenuePaise,
          returnedCostPaise: sale.totalCostPaise,
          cancellationReason: String(reason || "").trim(),
          cancelledAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      for (const item of sale.items) {
        if (item.netQuantity <= 0) continue;
        const mvRef = doc(collection(db, MOVEMENTS_COL));
        tx.set(
          mvRef,
          sanitizeFirestoreData({
            type: "sale_cancel",
            productId: item.productId,
            productName: item.productName,
            sku: item.sku,
            size: item.size,
            quantityDelta: item.netQuantity,
            absQuantity: item.netQuantity,
            storeId: sale.storeId,
            storeName: sale.storeName,
            fromStoreId: "",
            fromStoreName: "",
            toStoreId: "",
            toStoreName: "",
            referenceId: sale.invoiceNumber,
            notes: `Cancelled invoice ${sale.invoiceNumber}${reason ? `: ${reason}` : ""}`,
            dateKey: toLocalDateKey(),
            createdByUid: actor.uid || "",
            createdAt: serverTimestamp(),
          })
        );
      }

      const auditRef = doc(collection(db, AUDIT_LOGS_COL));
      tx.set(
        auditRef,
        sanitizeFirestoreData({
          action: "SALE_CANCELLED",
          entityType: "sale",
          entityId: saleId,
          summary: `Cancelled invoice ${sale.invoiceNumber} and restored stock to ${sale.storeName}`,
          metadata: { invoiceNumber: sale.invoiceNumber, reason },
          actorUid: actor.uid || "",
          actorEmail: actor.email || "",
          createdAt: serverTimestamp(),
        })
      );
    }),
    "cancel sale"
  );
}

export async function returnSaleItemsAtomic(
  saleId,
  returnQuantitiesByIndex = {},
  reason = "",
  actor = {}
) {
  if (!isFirebaseConfigured || !db || !saleId) {
    throw new Error("Firebase is not configured.");
  }

  return withFirestoreTimeout(
    runTransaction(db, async (tx) => {
      const saleRef = doc(db, SALES_COL, saleId);
      const saleSnap = await tx.get(saleRef);
      if (!saleSnap.exists()) {
        throw new Error("Sale record could not be found.");
      }

      const sale = normalizeSaleDoc(saleSnap);
      if (sale.saleStatus === "Cancelled" || sale.saleStatus === "Returned") {
        throw new Error(`Cannot return items on a ${sale.saleStatus.toLowerCase()} sale.`);
      }

      const itemsToProcess = sale.items.map((item, idx) => {
        const requested = Math.max(
          0,
          Math.floor(Number(returnQuantitiesByIndex[idx]) || 0)
        );
        if (requested > item.netQuantity) {
          throw new Error(
            `Return quantity for ${item.productName} (${item.size}) cannot exceed remaining ${item.netQuantity}.`
          );
        }
        return { item, idx, returnQty: requested };
      });

      const activeReturns = itemsToProcess.filter((entry) => entry.returnQty > 0);
      if (activeReturns.length === 0) {
        throw new Error("Please select at least 1 unit to return.");
      }

      const uniqueProductIds = Array.from(
        new Set(activeReturns.map((entry) => entry.item.productId))
      );
      const productStateMap = new Map();

      for (const pid of uniqueProductIds) {
        const pRef = doc(db, PRODUCTS_COL, pid);
        const pSnap = await tx.get(pRef);
        if (pSnap.exists()) {
          const pData = pSnap.data() || {};
          productStateMap.set(pid, {
            ref: pRef,
            name: pData.name || "",
            sizes: pData.sizes,
            totalStock: pData.totalStock || 0,
            storeStockSummary: pData.storeStockSummary || {},
          });
        }
      }

      for (const { item, returnQty } of activeReturns) {
        const pState = productStateMap.get(item.productId);
        if (!pState) continue;
        const restored = applyStoreSizeStockDelta(
          pState.sizes,
          item.size,
          sale.storeId,
          returnQty,
          item.productName || pState.name
        );
        pState.sizes = restored.sizes;
        pState.totalStock = restored.totalStock;
        pState.storeStockSummary = restored.storeStockSummary;
      }

      for (const pState of productStateMap.values()) {
        tx.update(pState.ref, {
          sizes: pState.sizes,
          totalStock: pState.totalStock,
          storeStockSummary: pState.storeStockSummary,
          updatedAt: serverTimestamp(),
        });
      }

      const updatedItems = itemsToProcess.map(({ item, returnQty }) => {
        if (returnQty <= 0) return item;
        const nextReturnedQty = item.returnedQty + returnQty;
        const nextNetQty = Math.max(0, item.quantity - nextReturnedQty);
        const nextNetRevenuePaise =
          item.quantity > 0
            ? Math.round((item.lineRevenuePaise * nextNetQty) / item.quantity)
            : 0;
        const nextNetCostPaise = item.purchaseCostPaise * nextNetQty;
        return {
          ...item,
          returnedQty: nextReturnedQty,
          netQuantity: nextNetQty,
          netRevenuePaise: nextNetRevenuePaise,
          netCostPaise: nextNetCostPaise,
          netGrossProfitPaise: nextNetRevenuePaise - nextNetCostPaise,
        };
      });

      const nextNetRevenuePaise = updatedItems.reduce((s, it) => s + it.netRevenuePaise, 0);
      const nextNetCostPaise = updatedItems.reduce((s, it) => s + it.netCostPaise, 0);
      const nextNetGrossProfitPaise = nextNetRevenuePaise - nextNetCostPaise;
      const returnedRevenuePaise = Math.max(0, sale.totalRevenuePaise - nextNetRevenuePaise);
      const returnedCostPaise = Math.max(0, sale.totalCostPaise - nextNetCostPaise);
      const anyRemaining = updatedItems.some((it) => it.netQuantity > 0);
      const nextSaleStatus = anyRemaining ? "Partially Returned" : "Returned";

      tx.update(
        saleRef,
        sanitizeFirestoreData({
          items: updatedItems,
          saleStatus: nextSaleStatus,
          paymentStatus: !anyRemaining && sale.cashReceivedPaise > 0 ? "Refunded" : sale.paymentStatus,
          netRevenuePaise: nextNetRevenuePaise,
          netCostPaise: nextNetCostPaise,
          netGrossProfitPaise: nextNetGrossProfitPaise,
          returnedRevenuePaise,
          returnedCostPaise,
          returnReason: String(reason || "").trim(),
          returnedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      for (const { item, returnQty } of activeReturns) {
        const mvRef = doc(collection(db, MOVEMENTS_COL));
        tx.set(
          mvRef,
          sanitizeFirestoreData({
            type: "sale_return",
            productId: item.productId,
            productName: item.productName,
            sku: item.sku,
            size: item.size,
            quantityDelta: returnQty,
            absQuantity: returnQty,
            storeId: sale.storeId,
            storeName: sale.storeName,
            fromStoreId: "",
            fromStoreName: "",
            toStoreId: "",
            toStoreName: "",
            referenceId: sale.invoiceNumber,
            notes: `Returned ${returnQty} unit(s) on ${sale.invoiceNumber}${
              reason ? `: ${reason}` : ""
            }`,
            dateKey: toLocalDateKey(),
            createdByUid: actor.uid || "",
            createdAt: serverTimestamp(),
          })
        );
      }

      const auditRef = doc(collection(db, AUDIT_LOGS_COL));
      tx.set(
        auditRef,
        sanitizeFirestoreData({
          action: "SALE_RETURNED",
          entityType: "sale",
          entityId: saleId,
          summary: `Processed ${nextSaleStatus.toLowerCase()} on ${sale.invoiceNumber}`,
          metadata: {
            invoiceNumber: sale.invoiceNumber,
            returnedRevenuePaise,
            nextNetRevenuePaise,
            reason,
          },
          actorUid: actor.uid || "",
          actorEmail: actor.email || "",
          createdAt: serverTimestamp(),
        })
      );
    }),
    "process return"
  );
}
