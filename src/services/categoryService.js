import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "../firebase/config";
import {
  formatFirestoreError,
  sanitizeFirestoreData,
  withFirestoreTimeout,
} from "./firestoreHelpers";

const CATEGORIES_COL = "categories";

export const DEFAULT_CATEGORY_NAMES = [
  "Chelsea Boots",
  "Casual Sneakers",
  "Formal Shoes",
  "Casual Shoes",
  "Other Footwear",
];

function slugify(name) {
  return String(name || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function subscribeCategories(onData, onError) {
  if (!isFirebaseConfigured || !db) {
    onData([]);
    return () => {};
  }

  const q = query(collection(db, CATEGORIES_COL), orderBy("order", "asc"));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((snap) => ({
        id: snap.id,
        name: snap.data().name || "",
        slug: snap.data().slug || "",
        order: typeof snap.data().order === "number" ? snap.data().order : 0,
        active: snap.data().active !== false,
      }));
      onData(items);
    },
    (err) => {
      console.error("[ZYVN Firestore] Categories sync error:", err?.code, err?.message, err);
      if (onError) onError(formatFirestoreError(err, "load categories"));
    }
  );
}

export async function createCategory({ name, order = 0, active = true }) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  const cleanName = String(name || "").trim();
  if (!cleanName) throw new Error("Category name is required.");

  const payload = sanitizeFirestoreData({
    name: cleanName,
    slug: slugify(cleanName),
    order: Number(order) || 0,
    active: Boolean(active),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const docRef = await withFirestoreTimeout(
    addDoc(collection(db, CATEGORIES_COL), payload),
    "create category"
  );
  return docRef.id;
}

export async function updateCategory(categoryId, { name, order, active }) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  const cleanName = String(name || "").trim();
  const payload = sanitizeFirestoreData({
    name: cleanName,
    slug: slugify(cleanName),
    order: Number(order) || 0,
    active: Boolean(active),
    updatedAt: serverTimestamp(),
  });

  await withFirestoreTimeout(
    updateDoc(doc(db, CATEGORIES_COL, categoryId), payload),
    "update category"
  );
}

export async function deleteCategory(categoryId) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  await withFirestoreTimeout(
    deleteDoc(doc(db, CATEGORIES_COL, categoryId)),
    "delete category"
  );
}

export async function seedDefaultCategories(existingCategories = []) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  const existingNames = new Set(
    existingCategories.map((c) => c.name.toLowerCase().trim())
  );

  let createdCount = 0;
  for (let i = 0; i < DEFAULT_CATEGORY_NAMES.length; i += 1) {
    const name = DEFAULT_CATEGORY_NAMES[i];
    if (!existingNames.has(name.toLowerCase())) {
      await createCategory({ name, order: i + 1, active: true });
      createdCount += 1;
    }
  }
  return createdCount;
}
