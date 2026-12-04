import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "../firebase/config";
import {
  formatFirestoreError,
  sanitizeFirestoreData,
  withFirestoreTimeout,
} from "./firestoreHelpers";
import { deleteStorageImage } from "./storageService";
import { toLocalDateKey, toMonthKey, toPaise } from "../utils/money";
import { EXPENSE_CATEGORIES } from "../utils/analytics";

const EXPENSES_COL = "expenses";
const AUDIT_LOGS_COL = "auditLogs";

function normalizeExpenseDoc(snap) {
  const data = snap.data() || {};
  const dateKey = data.dateKey || toLocalDateKey(data.expenseTimestamp?.toDate?.() || new Date());
  return {
    id: snap.id,
    amountPaise: Math.max(0, Math.round(Number(data.amountPaise) || 0)),
    dateKey,
    monthKey: data.monthKey || toMonthKey(dateKey),
    expenseTimestamp: data.expenseTimestamp || null,
    storeId: data.storeId || "all",
    storeName: data.storeName || (data.storeId === "store-2" ? "Store 2" : data.storeId === "store-1" ? "Store 1" : "All Stores"),
    category: EXPENSE_CATEGORIES.includes(data.category)
      ? data.category
      : "Other expenses",
    description: data.description || "",
    receiptUrl: data.receiptUrl || "",
    receiptPath: data.receiptPath || "",
    createdAt: data.createdAt || null,
    updatedAt: data.updatedAt || null,
  };
}

export function subscribeExpenses(onData, onError) {
  if (!isFirebaseConfigured || !db) {
    onData([]);
    return () => {};
  }

  const q = query(collection(db, EXPENSES_COL), orderBy("expenseTimestamp", "desc"));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map(normalizeExpenseDoc));
    },
    (err) => {
      console.error("[ZYVN Firestore] Expenses sync error:", err?.code, err?.message, err);
      if (onError) onError(formatFirestoreError(err, "load business expenses"));
    }
  );
}

function buildExpensePayload(input) {
  const amountPaise =
    typeof input.amountPaise === "number"
      ? Math.max(0, Math.round(input.amountPaise))
      : Math.max(0, toPaise(input.amountRupees));

  if (amountPaise <= 0) {
    throw new Error("Expense amount must be greater than ₹0.");
  }

  const dateKey = String(input.dateKey || toLocalDateKey()).trim();
  const parsedDate = new Date(`${dateKey}T12:00:00`);
  const validDate = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;

  const storeId = ["store-1", "store-2", "all"].includes(input.storeId)
    ? input.storeId
    : "all";
  const storeName =
    input.storeName ||
    (storeId === "store-1" ? "Store 1" : storeId === "store-2" ? "Store 2" : "All Stores");

  return sanitizeFirestoreData({
    amountPaise,
    dateKey,
    monthKey: toMonthKey(dateKey),
    expenseTimestamp: Timestamp.fromDate(validDate),
    storeId,
    storeName,
    category: EXPENSE_CATEGORIES.includes(input.category)
      ? input.category
      : "Other expenses",
    description: String(input.description || "").trim(),
    receiptUrl: String(input.receiptUrl || "").trim(),
    receiptPath: String(input.receiptPath || "").trim(),
  });
}

export async function createExpense(input, actor = {}) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }

  const payload = {
    ...buildExpensePayload(input),
    createdByUid: actor.uid || "",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docRef = await withFirestoreTimeout(
    addDoc(collection(db, EXPENSES_COL), payload),
    "save expense"
  );

  addDoc(
    collection(db, AUDIT_LOGS_COL),
    sanitizeFirestoreData({
      action: "EXPENSE_CREATED",
      entityType: "expense",
      entityId: docRef.id,
      summary: `Recorded ${payload.category} expense for ${payload.storeName} (${payload.dateKey})`,
      metadata: { amountPaise: payload.amountPaise, category: payload.category },
      actorUid: actor.uid || "",
      actorEmail: actor.email || "",
      createdAt: serverTimestamp(),
    })
  ).catch(() => {});

  return docRef.id;
}

export async function updateExpense(expenseId, input, oldReceiptPath = "", actor = {}) {
  if (!isFirebaseConfigured || !db || !expenseId) {
    throw new Error("Firebase is not configured.");
  }

  const payload = {
    ...buildExpensePayload(input),
    updatedAt: serverTimestamp(),
  };

  await withFirestoreTimeout(
    updateDoc(doc(db, EXPENSES_COL, expenseId), payload),
    "update expense"
  );

  if (oldReceiptPath) {
    await deleteStorageImage(oldReceiptPath);
  }

  addDoc(
    collection(db, AUDIT_LOGS_COL),
    sanitizeFirestoreData({
      action: "EXPENSE_UPDATED",
      entityType: "expense",
      entityId: expenseId,
      summary: `Updated ${payload.category} expense (${payload.dateKey})`,
      metadata: { amountPaise: payload.amountPaise, category: payload.category },
      actorUid: actor.uid || "",
      actorEmail: actor.email || "",
      createdAt: serverTimestamp(),
    })
  ).catch(() => {});
}

export async function deleteExpense(expense, actor = {}) {
  if (!isFirebaseConfigured || !db || !expense?.id) {
    throw new Error("Firebase is not configured.");
  }

  await withFirestoreTimeout(
    deleteDoc(doc(db, EXPENSES_COL, expense.id)),
    "delete expense"
  );

  if (expense.receiptPath) {
    await deleteStorageImage(expense.receiptPath);
  }

  addDoc(
    collection(db, AUDIT_LOGS_COL),
    sanitizeFirestoreData({
      action: "EXPENSE_DELETED",
      entityType: "expense",
      entityId: expense.id,
      summary: `Deleted ${expense.category} expense (${expense.dateKey})`,
      metadata: { amountPaise: expense.amountPaise || 0 },
      actorUid: actor.uid || "",
      actorEmail: actor.email || "",
      createdAt: serverTimestamp(),
    })
  ).catch(() => {});
}
