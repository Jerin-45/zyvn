import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "../firebase/config";
import { deleteStorageImage } from "./storageService";
import {
  formatFirestoreError,
  sanitizeFirestoreData,
  withFirestoreTimeout,
} from "./firestoreHelpers";

const PRODUCTS_COL = "products";

function normalizeProductDoc(snap) {
  const data = snap.data() || {};
  const sizes = Array.isArray(data.sizes)
    ? data.sizes.map((entry) => {
        const label = String(entry?.label || entry?.size || "").trim();
        const stock =
          typeof entry?.stock === "number" && entry.stock >= 0 ? entry.stock : 0;
        const available =
          entry?.available === false ? false : stock > 0 || entry?.stock === undefined;
        return {
          label,
          size: label,
          stock,
          available,
        };
      })
    : [];

  const totalStock = sizes.reduce((sum, s) => sum + (Number(s.stock) || 0), 0);

  return {
    id: snap.id,
    name: data.name || "",
    category: data.category || "Other Footwear",
    description: data.description || "",
    price: typeof data.price === "number" ? data.price : Number(data.price) || 0,
    originalPrice:
      typeof data.originalPrice === "number" && data.originalPrice > 0
        ? data.originalPrice
        : null,
    images: Array.isArray(data.images) ? data.images : [],
    imagePaths: Array.isArray(data.imagePaths) ? data.imagePaths : [],
    sizes,
    totalStock,
    status: data.status || "draft",
    available: data.status === "published",
    featured: Boolean(data.featured),
    newArrival: data.newArrival !== false,
    isSamplePrice: false,
    imageAlt: data.imageAlt || data.name || "ZYVN Footwear",
    createdAt: data.createdAt || null,
    updatedAt: data.updatedAt || null,
  };
}

function sortByCreatedDesc(items) {
  return [...items].sort((a, b) => {
    const aMs = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
    const bMs = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
    return bMs - aMs;
  });
}

export function subscribePublishedProducts(onData, onError) {
  if (!isFirebaseConfigured || !db) {
    onData([]);
    return () => {};
  }

  const q = query(collection(db, PRODUCTS_COL), where("status", "==", "published"));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = sortByCreatedDesc(snapshot.docs.map(normalizeProductDoc));
      onData(items);
    },
    (err) => {
      console.error("[ZYVN Firestore] Published products sync error:", err?.code, err?.message, err);
      if (onError) onError(formatFirestoreError(err, "load published products"));
    }
  );
}

export function subscribeAllProducts(onData, onError) {
  if (!isFirebaseConfigured || !db) {
    onData([]);
    return () => {};
  }

  return onSnapshot(
    collection(db, PRODUCTS_COL),
    (snapshot) => {
      const items = sortByCreatedDesc(snapshot.docs.map(normalizeProductDoc));
      onData(items);
    },
    (err) => {
      console.error("[ZYVN Firestore] All products sync error:", err?.code, err?.message, err);
      if (onError) onError(formatFirestoreError(err, "load products"));
    }
  );
}

export async function getProductById(productId) {
  if (!isFirebaseConfigured || !db || !productId) return null;
  const snap = await withFirestoreTimeout(
    getDoc(doc(db, PRODUCTS_COL, productId)),
    "load product"
  );
  if (!snap.exists()) return null;
  return normalizeProductDoc(snap);
}

/**
 * Generates a deterministic Firestore document ID so retrying a timed-out
 * product creation writes to the same document without creating duplicates.
 */
export function allocateProductId() {
  if (!isFirebaseConfigured || !db) return "";
  return doc(collection(db, PRODUCTS_COL)).id;
}

function buildProductPayload(input) {
  const sizes = Array.isArray(input.sizes)
    ? input.sizes
        .filter((s) => String(s?.label || s?.size || "").trim())
        .map((s) => {
          const label = String(s.label || s.size).trim();
          const stock = Math.max(0, Math.floor(Number(s.stock) || 0));
          return {
            size: label,
            label,
            stock,
            available: stock > 0 && s.available !== false,
          };
        })
    : [];

  const totalStock = sizes.reduce((sum, s) => sum + s.stock, 0);
  const numericPrice = Number(input.price);
  const price = Number.isFinite(numericPrice) && numericPrice >= 0 ? numericPrice : 0;

  const numericOriginal = Number(input.originalPrice);
  const originalPrice =
    Number.isFinite(numericOriginal) && numericOriginal > price
      ? numericOriginal
      : null;

  const cleanImages = Array.isArray(input.images)
    ? input.images.filter((url) => typeof url === "string" && url.trim())
    : [];
  const cleanPaths = Array.isArray(input.imagePaths)
    ? input.imagePaths.map((p) => (typeof p === "string" ? p : ""))
    : [];

  return sanitizeFirestoreData({
    name: String(input.name || "").trim(),
    category: String(input.category || "Other Footwear").trim(),
    description: String(input.description || "").trim(),
    price,
    originalPrice,
    images: cleanImages,
    imagePaths: cleanPaths,
    sizes,
    totalStock,
    status: ["published", "draft", "unpublished"].includes(input.status)
      ? input.status
      : "draft",
    featured: Boolean(input.featured),
    newArrival: input.newArrival !== false,
    imageAlt: String(input.imageAlt || input.name || "ZYVN Footwear").trim(),
  });
}

export async function saveNewProduct(productId, input) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }

  const targetId = productId || allocateProductId();
  const payload = {
    ...buildProductPayload(input),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await withFirestoreTimeout(
    setDoc(doc(db, PRODUCTS_COL, targetId), payload),
    "save product"
  );
  return targetId;
}

export async function createProduct(input) {
  return saveNewProduct(null, input);
}

export async function updateProduct(productId, input, removedImagePaths = []) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  const payload = {
    ...buildProductPayload(input),
    updatedAt: serverTimestamp(),
  };

  await withFirestoreTimeout(
    updateDoc(doc(db, PRODUCTS_COL, productId), payload),
    "update product"
  );

  if (removedImagePaths.length > 0) {
    await Promise.all(removedImagePaths.map((path) => deleteStorageImage(path)));
  }
}

export async function updateProductStatus(productId, status) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  await withFirestoreTimeout(
    updateDoc(doc(db, PRODUCTS_COL, productId), {
      status,
      updatedAt: serverTimestamp(),
    }),
    "update product status"
  );
}

export async function deleteProduct(product) {
  if (!isFirebaseConfigured || !db || !product?.id) {
    throw new Error("Firebase is not configured.");
  }
  await withFirestoreTimeout(
    deleteDoc(doc(db, PRODUCTS_COL, product.id)),
    "delete product"
  );

  if (Array.isArray(product.imagePaths) && product.imagePaths.length > 0) {
    await Promise.all(product.imagePaths.map((path) => deleteStorageImage(path)));
  }
}
