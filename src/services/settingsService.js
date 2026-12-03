import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db, isFirebaseConfigured } from "../firebase/config";
import { siteConfig } from "../config/siteConfig";
import {
  formatFirestoreError,
  sanitizeFirestoreData,
  withFirestoreTimeout,
} from "./firestoreHelpers";

const SETTINGS_COL = "settings";

export const DEFAULT_PUBLIC_SETTINGS = {
  brandName: siteConfig.brandName,
  tagline: siteConfig.tagline,
  whatsappNumber: "",
  defaultEnquiryMessage:
    "Hello ZYVN, I would like to know more about your footwear collection.",
  orderEnquiryMessage:
    "Hello ZYVN,\n\nI am interested in:\nProduct: {product}\nSelected Size: {size}\nProduct Price: {price}\n\nPlease confirm availability and ordering details.",
  currencySymbol: siteConfig.currency.symbol,
  currencyCode: siteConfig.currency.code,
  currencyLocale: siteConfig.currency.locale,
  contactEmail: "",
  contactPhone: "",
  instagramUrl: "",
  instagramHandle: "@zyvn",
};

export const DEFAULT_ADMIN_SETTINGS = {
  lowStockThreshold: 3,
  businessNotes: "",
};

export function subscribePublicSettings(onData, onError) {
  if (!isFirebaseConfigured || !db) {
    onData(DEFAULT_PUBLIC_SETTINGS);
    return () => {};
  }

  return onSnapshot(
    doc(db, SETTINGS_COL, "public"),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_PUBLIC_SETTINGS);
        return;
      }
      onData({
        ...DEFAULT_PUBLIC_SETTINGS,
        ...snap.data(),
      });
    },
    (err) => {
      console.error("[ZYVN Firestore] Public settings sync error:", err?.code, err?.message, err);
      if (onError) onError(formatFirestoreError(err, "load public settings"));
    }
  );
}

export function subscribeAdminSettings(onData, onError) {
  if (!isFirebaseConfigured || !db) {
    onData(DEFAULT_ADMIN_SETTINGS);
    return () => {};
  }

  return onSnapshot(
    doc(db, SETTINGS_COL, "admin"),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_ADMIN_SETTINGS);
        return;
      }
      onData({
        ...DEFAULT_ADMIN_SETTINGS,
        ...snap.data(),
      });
    },
    (err) => {
      console.error("[ZYVN Firestore] Admin settings sync error:", err?.code, err?.message, err);
      if (onError) onError(formatFirestoreError(err, "load admin settings"));
    }
  );
}

export async function savePublicSettings(data) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }

  const payload = sanitizeFirestoreData({
    brandName: String(data.brandName || "ZYVN").trim(),
    tagline: String(data.tagline || "").trim(),
    whatsappNumber: String(data.whatsappNumber || "").trim(),
    defaultEnquiryMessage: String(data.defaultEnquiryMessage || "").trim(),
    orderEnquiryMessage: String(data.orderEnquiryMessage || "").trim(),
    currencySymbol: String(data.currencySymbol || "₹").trim(),
    currencyCode: String(data.currencyCode || "INR").trim(),
    currencyLocale: String(data.currencyLocale || "en-IN").trim(),
    contactEmail: String(data.contactEmail || "").trim(),
    contactPhone: String(data.contactPhone || "").trim(),
    instagramUrl: String(data.instagramUrl || "").trim(),
    instagramHandle: String(data.instagramHandle || "@zyvn").trim(),
    updatedAt: serverTimestamp(),
  });

  await withFirestoreTimeout(
    setDoc(doc(db, SETTINGS_COL, "public"), payload, { merge: true }),
    "save public settings"
  );
}

export async function saveAdminSettings(data) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }

  const payload = sanitizeFirestoreData({
    lowStockThreshold: Math.max(0, Number(data.lowStockThreshold) || 3),
    businessNotes: String(data.businessNotes || "").trim(),
    updatedAt: serverTimestamp(),
  });

  await withFirestoreTimeout(
    setDoc(doc(db, SETTINGS_COL, "admin"), payload, { merge: true }),
    "save admin settings"
  );
}
