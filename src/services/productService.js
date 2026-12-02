import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "../firebase/config";
import { deleteStorageImage } from "./storageService";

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
      if (onError) onError(err);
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
      if (onError) onError(err);
    }
  );
}

export async function getProductById(productId) {
  if (!isFirebaseConfigured || !db || !productId) return null;
  const snap = await getDoc(doc(db, PRODUCTS_COL, productId));
  if (!snap.exists()) return null;
  return normalizeProductDoc(snap);
}

function buildProductPayload(input) {
  const sizes = Array.isArray(input.sizes)
    ? input.sizes
        .filter((s) => String(s?.label || s?.size || "").trim())
        .map((s) => {
          const label = String(s.label || s.size).trim();
          const stock = Math.max(0, Number(s.stock) || 0);
          return {
            size: label,
            label,
            stock,
            available: stock > 0 && s.available !== false,
          };
        })
    : [];

  const totalStock = sizes.reduce((sum, s) => sum + s.stock, 0);
  const price = Math.max(0, Number(input.price) || 0);
  const originalPrice =
    input.originalPrice && Number(input.originalPrice) > 0
      ? Number(input.originalPrice)
      : null;

  return {
    name: String(input.name || "").trim(),
    category: String(input.category || "Other Footwear").trim(),
    description: String(input.description || "").trim(),
    price,
    originalPrice,
    images: Array.isArray(input.images) ? input.images : [],
    imagePaths: Array.isArray(input.imagePaths) ? input.imagePaths : [],
    sizes,
    totalStock,
    status: ["published", "draft", "unpublished"].includes(input.status)
      ? input.status
      : "draft",
    featured: Boolean(input.featured),
    newArrival: input.newArrival !== false,
    imageAlt: String(input.imageAlt || input.name || "ZYVN Footwear").trim(),
  };
}

export async function createProduct(input) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  const payload = {
    ...buildProductPayload(input),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const docRef = await addDoc(collection(db, PRODUCTS_COL), payload);
  return docRef.id;
}

export async function updateProduct(productId, input, removedImagePaths = []) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  const payload = {
    ...buildProductPayload(input),
    updatedAt: serverTimestamp(),
  };
  await updateDoc(doc(db, PRODUCTS_COL, productId), payload);

  // Clean up removed Storage images ONLY after Firestore update succeeds
  if (removedImagePaths.length > 0) {
    await Promise.all(removedImagePaths.map((path) => deleteStorageImage(path)));
  }
}

export async function updateProductStatus(productId, status) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  await updateDoc(doc(db, PRODUCTS_COL, productId), {
    status,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteProduct(product) {
  if (!isFirebaseConfigured || !db || !product?.id) {
    throw new Error("Firebase is not configured.");
  }
  await deleteDoc(doc(db, PRODUCTS_COL, product.id));

  if (Array.isArray(product.imagePaths) && product.imagePaths.length > 0) {
    await Promise.all(product.imagePaths.map((path) => deleteStorageImage(path)));
  }
}
