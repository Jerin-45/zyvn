import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "../firebase/config";
import {
  formatFirestoreError,
  sanitizeFirestoreData,
  withFirestoreTimeout,
} from "./firestoreHelpers";

const STORES_COL = "stores";

export const DEFAULT_STORE_TEMPLATES = [
  {
    id: "store-1",
    name: "ZYVN Store 1",
    tagline: "",
    address: "",
    phone: "",
    whatsappNumber: "",
    hours: "",
    mapsUrl: "",
    image: "",
    order: 1,
  },
  {
    id: "store-2",
    name: "ZYVN Store 2",
    tagline: "",
    address: "",
    phone: "",
    whatsappNumber: "",
    hours: "",
    mapsUrl: "",
    image: "",
    order: 2,
  },
];

export function subscribeStores(onData, onError) {
  if (!isFirebaseConfigured || !db) {
    onData([]);
    return () => {};
  }

  const q = query(collection(db, STORES_COL), orderBy("order", "asc"));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((snap) => {
        const data = snap.data() || {};
        return {
          id: snap.id,
          name: data.name || snap.id,
          tagline: data.tagline || "",
          address: data.address || "",
          phone: data.phone || "",
          whatsappNumber: data.whatsappNumber || "",
          hours: data.hours || "",
          mapsUrl: data.mapsUrl || "",
          image: data.image || "",
          order: typeof data.order === "number" ? data.order : 1,
          updatedAt: data.updatedAt || null,
        };
      });
      onData(items);
    },
    (err) => {
      console.error("[ZYVN Firestore] Stores sync error:", err?.code, err?.message, err);
      if (onError) onError(formatFirestoreError(err, "load stores"));
    }
  );
}

export async function saveStore(storeId, data) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }

  const payload = sanitizeFirestoreData({
    name: String(data.name || "").trim(),
    tagline: String(data.tagline || "").trim(),
    address: String(data.address || "").trim(),
    phone: String(data.phone || "").trim(),
    whatsappNumber: String(data.whatsappNumber || "").trim(),
    hours: String(data.hours || "").trim(),
    mapsUrl: String(data.mapsUrl || "").trim(),
    image: String(data.image || "").trim(),
    order: Number(data.order) || (storeId === "store-1" ? 1 : 2),
    updatedAt: serverTimestamp(),
  });

  await withFirestoreTimeout(
    setDoc(doc(db, STORES_COL, storeId), payload, { merge: true }),
    "save store details"
  );
}

export async function initializeDefaultStores(existingStores = []) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  const existingIds = new Set(existingStores.map((s) => s.id));
  for (const tpl of DEFAULT_STORE_TEMPLATES) {
    if (!existingIds.has(tpl.id)) {
      await saveStore(tpl.id, tpl);
    }
  }
}
