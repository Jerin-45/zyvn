/**
 * Shared Store-Wise & Size-Wise Stock Math
 * --------------------------------------------------------------------------
 * Single source of truth used by productService, salesService, inventoryService,
 * and unit tests so store allocations stay synchronized with public sizes.
 */

export function normalizeStoreStocks(entry = {}) {
  const rawMap =
    entry?.storeStocks && typeof entry.storeStocks === "object"
      ? entry.storeStocks
      : null;

  if (rawMap) {
    const s1 = Math.max(0, Math.floor(Number(rawMap["store-1"]) || 0));
    const s2 = Math.max(0, Math.floor(Number(rawMap["store-2"]) || 0));
    return {
      "store-1": s1,
      "store-2": s2,
    };
  }

  // Legacy size records without explicit store split default stock into Store 1
  const legacyStock = Math.max(0, Math.floor(Number(entry?.stock) || 0));
  return {
    "store-1": legacyStock,
    "store-2": 0,
  };
}

export function normalizeProductSizesWithStores(rawSizes = []) {
  if (!Array.isArray(rawSizes)) return [];
  return rawSizes
    .filter((s) => String(s?.label || s?.size || "").trim())
    .map((s) => {
      const label = String(s.label || s.size).trim();
      const storeStocks = normalizeStoreStocks(s);
      const stock = storeStocks["store-1"] + storeStocks["store-2"];
      return {
        size: label,
        label,
        stock,
        storeStocks,
        available: stock > 0 && s.available !== false,
      };
    });
}

export function summarizeStoreStock(normalizedSizes = []) {
  let store1 = 0;
  let store2 = 0;
  for (const s of normalizedSizes) {
    const map = normalizeStoreStocks(s);
    store1 += map["store-1"];
    store2 += map["store-2"];
  }
  return {
    "store-1": store1,
    "store-2": store2,
  };
}

export function getStoreSizeStock(sizeEntry, storeId = "store-1") {
  const map = normalizeStoreStocks(sizeEntry);
  return Math.max(0, Math.floor(Number(map[storeId]) || 0));
}

/**
 * Applies a signed quantity delta (`+N` addition/return or `-N` sale/deduction)
 * to a specific size + store and recalculates overall product stock cleanly.
 * Throws an explicit Error if the resulting stock would become negative.
 */
export function applyStoreSizeStockDelta(
  rawSizes = [],
  sizeLabel,
  storeId = "store-1",
  delta = 0,
  productName = "Product"
) {
  const cleanLabel = String(sizeLabel || "").trim();
  const normalized = normalizeProductSizesWithStores(rawSizes);
  const idx = normalized.findIndex(
    (s) => s.label.toLowerCase() === cleanLabel.toLowerCase()
  );

  if (idx === -1) {
    if (delta < 0) {
      throw new Error(
        `Size "${cleanLabel}" is not configured for "${productName}".`
      );
    }
    normalized.push({
      size: cleanLabel,
      label: cleanLabel,
      stock: delta,
      storeStocks: {
        "store-1": storeId === "store-1" ? delta : 0,
        "store-2": storeId === "store-2" ? delta : 0,
      },
      available: delta > 0,
    });
  } else {
    const target = normalized[idx];
    const currentStoreQty = getStoreSizeStock(target, storeId);
    const nextStoreQty = currentStoreQty + delta;

    if (nextStoreQty < 0) {
      throw new Error(
        `Insufficient stock for "${productName}" (${cleanLabel}) in ${
          storeId === "store-2" ? "Store 2" : "Store 1"
        }. Available: ${currentStoreQty}, requested: ${Math.abs(delta)}.`
      );
    }

    const updatedMap = {
      ...target.storeStocks,
      [storeId]: nextStoreQty,
    };
    const nextTotal =
      (Number(updatedMap["store-1"]) || 0) + (Number(updatedMap["store-2"]) || 0);

    normalized[idx] = {
      ...target,
      storeStocks: updatedMap,
      stock: nextTotal,
      available: nextTotal > 0,
    };
  }

  const totalStock = normalized.reduce((sum, s) => sum + s.stock, 0);
  const storeStockSummary = summarizeStoreStock(normalized);

  return {
    sizes: normalized,
    totalStock,
    storeStockSummary,
  };
}
