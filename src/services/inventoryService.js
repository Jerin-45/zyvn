import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "../firebase/config";
import { formatFirestoreError, sanitizeFirestoreData, withFirestoreTimeout } from "./firestoreHelpers";
import { applyStoreSizeStockDelta } from "./stockMath";
import { toLocalDateKey } from "../utils/money";

const PRODUCTS_COL = "products";
const MOVEMENTS_COL = "inventoryMovements";
const AUDIT_LOGS_COL = "auditLogs";

function normalizeMovementDoc(snap) {
  const data = snap.data() || {};
  const createdDate = data.createdAt?.toDate ? data.createdAt.toDate() : new Date();
  return {
    id: snap.id,
    type: data.type || "adjustment",
    productId: data.productId || "",
    productName: data.productName || "",
    sku: data.sku || "",
    size: data.size || "",
    quantityDelta: Number(data.quantityDelta) || 0,
    absQuantity: Math.abs(Number(data.absQuantity ?? data.quantityDelta) || 0),
    storeId: data.storeId || "",
    storeName: data.storeName || "",
    fromStoreId: data.fromStoreId || "",
    fromStoreName: data.fromStoreName || "",
    toStoreId: data.toStoreId || "",
    toStoreName: data.toStoreName || "",
    referenceId: data.referenceId || "",
    notes: data.notes || "",
    dateKey: data.dateKey || toLocalDateKey(createdDate),
    createdByUid: data.createdByUid || "",
    createdAt: data.createdAt || null,
  };
}

function normalizeAuditDoc(snap) {
  const data = snap.data() || {};
  return {
    id: snap.id,
    action: data.action || "",
    entityType: data.entityType || "",
    entityId: data.entityId || "",
    summary: data.summary || "",
    metadata: data.metadata || {},
    actorUid: data.actorUid || "",
    actorEmail: data.actorEmail || "",
    createdAt: data.createdAt || null,
  };
}

export function subscribeInventoryMovements(onData, onError) {
  if (!isFirebaseConfigured || !db) {
    onData([]);
    return () => {};
  }

  const q = query(collection(db, MOVEMENTS_COL), orderBy("createdAt", "desc"));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map(normalizeMovementDoc));
    },
    (err) => {
      console.error("[ZYVN Firestore] Inventory movements sync error:", err?.code, err?.message, err);
      if (onError) onError(formatFirestoreError(err, "load inventory movements"));
    }
  );
}

export function subscribeAuditLogs(onData, onError) {
  if (!isFirebaseConfigured || !db) {
    onData([]);
    return () => {};
  }

  const q = query(collection(db, AUDIT_LOGS_COL), orderBy("createdAt", "desc"));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map(normalizeAuditDoc));
    },
    (err) => {
      console.error("[ZYVN Firestore] Audit logs sync error:", err?.code, err?.message, err);
      if (onError) onError(formatFirestoreError(err, "load audit history"));
    }
  );
}

export async function adjustProductStockAtomic({
  type = "addition", // "addition" | "deduction"
  productId,
  sizeLabel,
  storeId,
  storeName,
  quantity,
  notes = "",
  actor = {},
}) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }

  const qty = Math.floor(Number(quantity) || 0);
  if (qty <= 0) {
    throw new Error("Quantity must be greater than 0.");
  }
  if (!productId || !String(sizeLabel || "").trim()) {
    throw new Error("Product and shoe size are required.");
  }
  if (!["store-1", "store-2"].includes(storeId)) {
    throw new Error("Please select Store 1 or Store 2.");
  }

  const signedDelta = type === "deduction" ? -qty : qty;

  return withFirestoreTimeout(
    runTransaction(db, async (tx) => {
      const productRef = doc(db, PRODUCTS_COL, productId);
      const productSnap = await tx.get(productRef);
      if (!productSnap.exists()) {
        throw new Error("Selected product could not be found in Firestore.");
      }

      const productData = productSnap.data() || {};
      const nextStockState = applyStoreSizeStockDelta(
        productData.sizes,
        sizeLabel,
        storeId,
        signedDelta,
        productData.name || "Product"
      );

      tx.update(productRef, {
        sizes: nextStockState.sizes,
        totalStock: nextStockState.totalStock,
        storeStockSummary: nextStockState.storeStockSummary,
        updatedAt: serverTimestamp(),
      });

      const movementRef = doc(collection(db, MOVEMENTS_COL));
      tx.set(
        movementRef,
        sanitizeFirestoreData({
          type: type === "deduction" ? "deduction" : "addition",
          productId,
          productName: productData.name || "",
          sku: productData.sku || "",
          size: String(sizeLabel).trim(),
          quantityDelta: signedDelta,
          absQuantity: qty,
          storeId,
          storeName: storeName || (storeId === "store-2" ? "Store 2" : "Store 1"),
          fromStoreId: "",
          fromStoreName: "",
          toStoreId: "",
          toStoreName: "",
          referenceId: "",
          notes: String(notes || "").trim(),
          dateKey: toLocalDateKey(),
          createdByUid: actor.uid || "",
          createdAt: serverTimestamp(),
        })
      );

      const auditRef = doc(collection(db, AUDIT_LOGS_COL));
      tx.set(
        auditRef,
        sanitizeFirestoreData({
          action: type === "deduction" ? "STOCK_DEDUCTED" : "STOCK_ADDED",
          entityType: "product",
          entityId: productId,
          summary: `${type === "deduction" ? "Deducted" : "Added"} ${qty} pair(s) of ${
            productData.name || productId
          } (${sizeLabel}) at ${storeName || storeId}`,
          metadata: { sizeLabel, storeId, quantity: qty, notes },
          actorUid: actor.uid || "",
          actorEmail: actor.email || "",
          createdAt: serverTimestamp(),
        })
      );

      return nextStockState;
    }),
    "update store stock"
  );
}

export async function transferProductStockAtomic({
  productId,
  sizeLabel,
  fromStoreId,
  fromStoreName,
  toStoreId,
  toStoreName,
  quantity,
  notes = "",
  actor = {},
}) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }

  const qty = Math.floor(Number(quantity) || 0);
  if (qty <= 0) {
    throw new Error("Transfer quantity must be greater than 0.");
  }
  if (!productId || !String(sizeLabel || "").trim()) {
    throw new Error("Product and shoe size are required.");
  }
  if (!["store-1", "store-2"].includes(fromStoreId) || !["store-1", "store-2"].includes(toStoreId)) {
    throw new Error("Valid source and destination stores are required.");
  }
  if (fromStoreId === toStoreId) {
    throw new Error("Source and destination stores must be different.");
  }

  return withFirestoreTimeout(
    runTransaction(db, async (tx) => {
      const productRef = doc(db, PRODUCTS_COL, productId);
      const productSnap = await tx.get(productRef);
      if (!productSnap.exists()) {
        throw new Error("Selected product could not be found in Firestore.");
      }

      const productData = productSnap.data() || {};
      const afterDeduction = applyStoreSizeStockDelta(
        productData.sizes,
        sizeLabel,
        fromStoreId,
        -qty,
        productData.name || "Product"
      );
      const afterAddition = applyStoreSizeStockDelta(
        afterDeduction.sizes,
        sizeLabel,
        toStoreId,
        qty,
        productData.name || "Product"
      );

      tx.update(productRef, {
        sizes: afterAddition.sizes,
        totalStock: afterAddition.totalStock,
        storeStockSummary: afterAddition.storeStockSummary,
        updatedAt: serverTimestamp(),
      });

      const movementRef = doc(collection(db, MOVEMENTS_COL));
      tx.set(
        movementRef,
        sanitizeFirestoreData({
          type: "transfer",
          productId,
          productName: productData.name || "",
          sku: productData.sku || "",
          size: String(sizeLabel).trim(),
          quantityDelta: 0,
          absQuantity: qty,
          storeId: toStoreId,
          storeName: toStoreName || (toStoreId === "store-2" ? "Store 2" : "Store 1"),
          fromStoreId,
          fromStoreName: fromStoreName || (fromStoreId === "store-2" ? "Store 2" : "Store 1"),
          toStoreId,
          toStoreName: toStoreName || (toStoreId === "store-2" ? "Store 2" : "Store 1"),
          referenceId: "",
          notes: String(notes || "").trim(),
          dateKey: toLocalDateKey(),
          createdByUid: actor.uid || "",
          createdAt: serverTimestamp(),
        })
      );

      const auditRef = doc(collection(db, AUDIT_LOGS_COL));
      tx.set(
        auditRef,
        sanitizeFirestoreData({
          action: "STOCK_TRANSFERRED",
          entityType: "product",
          entityId: productId,
          summary: `Transferred ${qty} pair(s) of ${productData.name || productId} (${sizeLabel}) from ${
            fromStoreName || fromStoreId
          } to ${toStoreName || toStoreId}`,
          metadata: { sizeLabel, fromStoreId, toStoreId, quantity: qty, notes },
          actorUid: actor.uid || "",
          actorEmail: actor.email || "",
          createdAt: serverTimestamp(),
        })
      );

      return afterAddition;
    }),
    "transfer store stock"
  );
}
