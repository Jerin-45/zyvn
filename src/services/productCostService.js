import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "../firebase/config";
import {
  formatFirestoreError,
  sanitizeFirestoreData,
  withFirestoreTimeout,
} from "./firestoreHelpers";
import { calculateExpectedMarginPct } from "../utils/money";

const PRODUCT_COSTS_COL = "productCosts";
const AUDIT_LOGS_COL = "auditLogs";

function normalizeCostDoc(snap) {
  const data = snap.data() || {};
  const purchaseCostPaise = Math.max(0, Math.round(Number(data.purchaseCostPaise) || 0));
  const regularPricePaise = Math.max(0, Math.round(Number(data.regularPricePaise) || 0));
  const discountedPricePaise = Math.max(
    0,
    Math.round(Number(data.discountedPricePaise) || 0)
  );
  const effectiveSellingPricePaise =
    discountedPricePaise > 0 ? discountedPricePaise : regularPricePaise;
  const expectedProfitPaise = effectiveSellingPricePaise - purchaseCostPaise;

  return {
    id: snap.id,
    productId: data.productId || snap.id,
    sku: data.sku || "",
    productName: data.productName || "",
    purchaseCostPaise,
    regularPricePaise,
    discountedPricePaise,
    effectiveSellingPricePaise,
    expectedProfitPaise,
    expectedMarginPct:
      typeof data.expectedMarginPct === "number"
        ? data.expectedMarginPct
        : calculateExpectedMarginPct(effectiveSellingPricePaise, purchaseCostPaise),
    updatedAt: data.updatedAt || null,
  };
}

export function subscribeProductCosts(onData, onError) {
  if (!isFirebaseConfigured || !db) {
    onData({});
    return () => {};
  }

  return onSnapshot(
    collection(db, PRODUCT_COSTS_COL),
    (snapshot) => {
      const map = {};
      snapshot.docs.forEach((snap) => {
        const normalized = normalizeCostDoc(snap);
        map[normalized.productId] = normalized;
      });
      onData(map);
    },
    (err) => {
      console.error("[ZYVN Firestore] Product costs sync error:", err?.code, err?.message, err);
      if (onError) onError(formatFirestoreError(err, "load product costs"));
    }
  );
}

export async function getProductCostById(productId) {
  if (!isFirebaseConfigured || !db || !productId) return null;
  const snap = await withFirestoreTimeout(
    getDoc(doc(db, PRODUCT_COSTS_COL, productId)),
    "load product purchase cost"
  );
  if (!snap.exists()) return null;
  return normalizeCostDoc(snap);
}

export async function saveProductCost(productId, input, actor = {}) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  if (!productId) {
    throw new Error("Product ID is required to save cost data.");
  }

  const purchaseCostPaise = Math.max(0, Math.round(Number(input.purchaseCostPaise) || 0));
  const regularPricePaise = Math.max(0, Math.round(Number(input.regularPricePaise) || 0));
  const discountedPricePaise = Math.max(
    0,
    Math.round(Number(input.discountedPricePaise) || 0)
  );
  const effectiveSellingPricePaise =
    discountedPricePaise > 0 ? discountedPricePaise : regularPricePaise;
  const expectedProfitPaise = effectiveSellingPricePaise - purchaseCostPaise;
  const expectedMarginPct = calculateExpectedMarginPct(
    effectiveSellingPricePaise,
    purchaseCostPaise
  );

  const payload = sanitizeFirestoreData({
    productId,
    sku: String(input.sku || "").trim().toUpperCase(),
    productName: String(input.productName || "").trim(),
    purchaseCostPaise,
    regularPricePaise,
    discountedPricePaise,
    effectiveSellingPricePaise,
    expectedProfitPaise,
    expectedMarginPct,
    updatedByUid: actor.uid || "",
    updatedAt: serverTimestamp(),
  });

  await withFirestoreTimeout(
    setDoc(doc(db, PRODUCT_COSTS_COL, productId), payload, { merge: true }),
    "save product cost"
  );

  // Best-effort audit log entry
  addDoc(
    collection(db, AUDIT_LOGS_COL),
    sanitizeFirestoreData({
      action: "PRODUCT_COST_SAVED",
      entityType: "productCost",
      entityId: productId,
      summary: `Updated private cost snapshot for ${payload.productName || productId}`,
      metadata: {
        purchaseCostPaise,
        effectiveSellingPricePaise,
        expectedProfitPaise,
      },
      actorUid: actor.uid || "",
      actorEmail: actor.email || "",
      createdAt: serverTimestamp(),
    })
  ).catch(() => {});
}
