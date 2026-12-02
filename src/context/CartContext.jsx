import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { products } from "../data/products";

const CART_STORAGE_KEY = "zyvn_shopping_bag_v1";

const CartContext = createContext(null);

function loadStoredCart() {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item.productId === "string" &&
        typeof item.quantity === "number" &&
        item.quantity > 0
    );
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [storedItems, setStoredItems] = useState(loadStoredCart);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(storedItems));
    } catch {
      // Ignore storage quota or private-mode errors gracefully
    }
  }, [storedItems]);

  // Hydrate cart items with live product metadata from products.js
  const items = useMemo(() => {
    return storedItems
      .map((entry) => {
        const product = products.find((p) => p.id === entry.productId);
        if (!product) return null;
        return {
          key: `${entry.productId}::${entry.size || "unselected"}`,
          productId: entry.productId,
          size: entry.size || "",
          quantity: entry.quantity,
          product,
        };
      })
      .filter(Boolean);
  }, [storedItems]);

  const totalQuantity = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(() => {
    return items.reduce((sum, item) => {
      const price =
        typeof item.product.price === "number" &&
        item.product.price > 0 &&
        !item.product.isSamplePrice
          ? item.product.price
          : 0;
      return sum + price * item.quantity;
    }, 0);
  }, [items]);

  const hasUnpricedItems = useMemo(() => {
    return items.some(
      (item) =>
        typeof item.product.price !== "number" ||
        item.product.price <= 0 ||
        item.product.isSamplePrice
    );
  }, [items]);

  function addItem(productId, size = "", quantity = 1) {
    setStoredItems((prev) => {
      const idx = prev.findIndex(
        (item) => item.productId === productId && (item.size || "") === (size || "")
      );
      if (idx > -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
        return next;
      }
      return [...prev, { productId, size: size || "", quantity }];
    });
    setIsDrawerOpen(true);
  }

  function removeItem(productId, size = "") {
    setStoredItems((prev) =>
      prev.filter(
        (item) => !(item.productId === productId && (item.size || "") === (size || ""))
      )
    );
  }

  function updateQuantity(productId, size = "", nextQty) {
    if (nextQty <= 0) {
      removeItem(productId, size);
      return;
    }
    setStoredItems((prev) =>
      prev.map((item) =>
        item.productId === productId && (item.size || "") === (size || "")
          ? { ...item, quantity: nextQty }
          : item
      )
    );
  }

  function updateItemSize(productId, oldSize = "", newSize = "") {
    if (oldSize === newSize) return;
    setStoredItems((prev) => {
      const target = prev.find(
        (item) => item.productId === productId && (item.size || "") === (oldSize || "")
      );
      if (!target) return prev;

      const withoutOld = prev.filter(
        (item) => !(item.productId === productId && (item.size || "") === (oldSize || ""))
      );
      const existingNewIdx = withoutOld.findIndex(
        (item) => item.productId === productId && (item.size || "") === (newSize || "")
      );

      if (existingNewIdx > -1) {
        withoutOld[existingNewIdx] = {
          ...withoutOld[existingNewIdx],
          quantity: withoutOld[existingNewIdx].quantity + target.quantity,
        };
        return withoutOld;
      }

      return [...withoutOld, { ...target, size: newSize }];
    });
  }

  function clearCart() {
    setStoredItems([]);
  }

  const value = {
    items,
    totalQuantity,
    subtotal,
    hasUnpricedItems,
    isDrawerOpen,
    openDrawer: () => setIsDrawerOpen(true),
    closeDrawer: () => setIsDrawerOpen(false),
    addItem,
    removeItem,
    updateQuantity,
    updateItemSize,
    clearCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
