import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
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

const OFFERS_COL = "offers";

function parseBoundaryDate(value, endOfDay = false) {
  if (!value) return null;
  if (typeof value?.toDate === "function") return value.toDate();
  const str = String(value).trim();
  if (!str) return null;

  // Date-only format YYYY-MM-DD -> local start or end of day
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [y, m, d] = str.split("-").map(Number);
    return endOfDay
      ? new Date(y, m - 1, d, 23, 59, 59, 999)
      : new Date(y, m - 1, d, 0, 0, 0, 0);
  }

  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Automatically determines whether an offer is Draft, Inactive, Scheduled,
 * Active, or Expired based on its configured status and validity dates.
 */
export function computeOfferEffectiveStatus(offer, now = new Date()) {
  const rawStatus = offer?.status || "draft";
  if (rawStatus === "draft") return "draft";
  if (rawStatus === "inactive") return "inactive";

  const start = parseBoundaryDate(offer?.startDate, false);
  const expiry = parseBoundaryDate(offer?.expiryDate, true);

  if (start && now < start) return "scheduled";
  if (expiry && now > expiry) return "expired";
  if (rawStatus === "scheduled" && (!start || now >= start)) {
    return expiry && now > expiry ? "expired" : "active";
  }

  return rawStatus === "active" ? "active" : rawStatus;
}

export function isOfferPubliclyValid(offer, now = new Date()) {
  return computeOfferEffectiveStatus(offer, now) === "active";
}

function normalizeOfferDoc(snap) {
  const data = snap.data() || {};
  const offer = {
    id: snap.id,
    title: data.title || "",
    description: data.description || "",
    discountType: data.discountType === "fixed" ? "fixed" : "percentage",
    discountValue:
      typeof data.discountValue === "number"
        ? data.discountValue
        : Number(data.discountValue) || 0,
    bannerImage: data.bannerImage || "",
    bannerImagePath: data.bannerImagePath || "",
    applicableProductIds: Array.isArray(data.applicableProductIds)
      ? data.applicableProductIds
      : [],
    startDate: data.startDate || "",
    expiryDate: data.expiryDate || "",
    terms: Array.isArray(data.terms) ? data.terms : [],
    status: data.status || "draft",
    featured: Boolean(data.featured),
    createdAt: data.createdAt || null,
    updatedAt: data.updatedAt || null,
  };

  return {
    ...offer,
    effectiveStatus: computeOfferEffectiveStatus(offer),
  };
}

function sortByCreatedDesc(items) {
  return [...items].sort((a, b) => {
    const aMs = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
    const bMs = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
    return bMs - aMs;
  });
}

export function subscribePublicOffers(onData, onError) {
  if (!isFirebaseConfigured || !db) {
    onData([]);
    return () => {};
  }

  const q = query(collection(db, OFFERS_COL), where("status", "==", "active"));
  return onSnapshot(
    q,
    (snapshot) => {
      const now = new Date();
      const validOffers = sortByCreatedDesc(
        snapshot.docs
          .map(normalizeOfferDoc)
          .filter((offer) => isOfferPubliclyValid(offer, now))
      );
      onData(validOffers);
    },
    (err) => {
      console.error("[ZYVN Firestore] Public offers sync error:", err?.code, err?.message, err);
      if (onError) onError(formatFirestoreError(err, "load active offers"));
    }
  );
}

export function subscribeAllOffers(onData, onError) {
  if (!isFirebaseConfigured || !db) {
    onData([]);
    return () => {};
  }

  return onSnapshot(
    collection(db, OFFERS_COL),
    (snapshot) => {
      const items = sortByCreatedDesc(snapshot.docs.map(normalizeOfferDoc));
      onData(items);
    },
    (err) => {
      console.error("[ZYVN Firestore] All offers sync error:", err?.code, err?.message, err);
      if (onError) onError(formatFirestoreError(err, "load offers"));
    }
  );
}

function buildOfferPayload(input) {
  const start = parseBoundaryDate(input.startDate, false);
  const expiry = parseBoundaryDate(input.expiryDate, true);

  const terms = Array.isArray(input.terms)
    ? input.terms.map((t) => String(t).trim()).filter(Boolean)
    : String(input.termsText || "")
        .split("\n")
        .map((t) => t.trim())
        .filter(Boolean);

  return {
    title: String(input.title || "").trim(),
    description: String(input.description || "").trim(),
    discountType: input.discountType === "fixed" ? "fixed" : "percentage",
    discountValue: Math.max(0, Number(input.discountValue) || 0),
    bannerImage: String(input.bannerImage || ""),
    bannerImagePath: String(input.bannerImagePath || ""),
    applicableProductIds: Array.isArray(input.applicableProductIds)
      ? input.applicableProductIds
      : [],
    startDate: String(input.startDate || "").trim(),
    expiryDate: String(input.expiryDate || "").trim(),
    startAt: start ? Timestamp.fromDate(start) : null,
    expiresAt: expiry ? Timestamp.fromDate(expiry) : null,
    terms,
    status: ["draft", "scheduled", "active", "inactive", "expired"].includes(
      input.status
    )
      ? input.status
      : "draft",
    featured: Boolean(input.featured),
  };
}

export async function createOffer(input) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  const payload = sanitizeFirestoreData({
    ...buildOfferPayload(input),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  const docRef = await withFirestoreTimeout(
    addDoc(collection(db, OFFERS_COL), payload),
    "save the offer"
  );
  return docRef.id;
}

export async function updateOffer(offerId, input, oldBannerPathToDelete = "") {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  const payload = sanitizeFirestoreData({
    ...buildOfferPayload(input),
    updatedAt: serverTimestamp(),
  });
  await withFirestoreTimeout(
    updateDoc(doc(db, OFFERS_COL, offerId), payload),
    "update the offer"
  );

  if (oldBannerPathToDelete) {
    await deleteStorageImage(oldBannerPathToDelete);
  }
}

export async function updateOfferStatus(offerId, status) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  await withFirestoreTimeout(
    updateDoc(doc(db, OFFERS_COL, offerId), {
      status,
      updatedAt: serverTimestamp(),
    }),
    "update offer status"
  );
}

export async function deleteOffer(offer) {
  if (!isFirebaseConfigured || !db || !offer?.id) {
    throw new Error("Firebase is not configured.");
  }
  await withFirestoreTimeout(
    deleteDoc(doc(db, OFFERS_COL, offer.id)),
    "delete the offer"
  );
  if (offer.bannerImagePath) {
    await deleteStorageImage(offer.bannerImagePath);
  }
}
