import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { isFirebaseConfigured } from "../firebase/config";
import { subscribePublishedProducts } from "../services/productService";
import { subscribeCategories } from "../services/categoryService";
import { subscribePublicOffers } from "../services/offerService";
import { subscribeStores } from "../services/storeService";
import {
  DEFAULT_PUBLIC_SETTINGS,
  subscribePublicSettings,
} from "../services/settingsService";

const StoreDataContext = createContext(null);

export function StoreDataProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [offers, setOffers] = useState([]);
  const [stores, setStores] = useState([]);
  const [publicSettings, setPublicSettings] = useState(DEFAULT_PUBLIC_SETTINGS);

  const [loadingProducts, setLoadingProducts] = useState(isFirebaseConfigured);
  const [loadingOffers, setLoadingOffers] = useState(isFirebaseConfigured);
  const [loadingStores, setLoadingStores] = useState(isFirebaseConfigured);
  const [dataError, setDataError] = useState("");

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoadingProducts(false);
      setLoadingOffers(false);
      setLoadingStores(false);
      return () => {};
    }

    const unsubProducts = subscribePublishedProducts(
      (items) => {
        setProducts(items);
        setDataError("");
        setLoadingProducts(false);
      },
      (err) => {
        setDataError(err?.message || "Unable to load products.");
        setLoadingProducts(false);
      }
    );

    const unsubCategories = subscribeCategories(
      (items) => {
        setCategories(items.filter((c) => c.active !== false));
      },
      () => {
        // Categories fallback handled cleanly via published products if needed
      }
    );

    const unsubOffers = subscribePublicOffers(
      (items) => {
        setOffers(items);
        setLoadingOffers(false);
      },
      () => {
        setLoadingOffers(false);
      }
    );

    const unsubStores = subscribeStores(
      (items) => {
        setStores(items);
        setLoadingStores(false);
      },
      () => {
        setLoadingStores(false);
      }
    );

    const unsubSettings = subscribePublicSettings(
      (settings) => {
        setPublicSettings(settings);
      },
      () => {}
    );

    return () => {
      unsubProducts();
      unsubCategories();
      unsubOffers();
      unsubStores();
      unsubSettings();
    };
  }, []);

  const categoryNames = useMemo(() => {
    const names = categories.map((c) => c.name).filter(Boolean);
    const productCats = products.map((p) => p.category).filter(Boolean);
    const merged = Array.from(new Set([...names, ...productCats]));
    return ["All Products", ...merged];
  }, [categories, products]);

  const value = {
    isFirebaseConfigured,
    products,
    categories,
    categoryNames,
    offers,
    stores,
    publicSettings,
    loadingProducts,
    loadingOffers,
    loadingStores,
    dataError,
  };

  return (
    <StoreDataContext.Provider value={value}>
      {children}
    </StoreDataContext.Provider>
  );
}

export function useStoreData() {
  const ctx = useContext(StoreDataContext);
  if (!ctx) {
    throw new Error("useStoreData must be used within a StoreDataProvider");
  }
  return ctx;
}
