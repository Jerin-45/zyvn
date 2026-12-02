import { siteConfig } from "../config/siteConfig";

/**
 * Formats a product price cleanly using siteConfig.currency.
 * When price <= 0, returns a transparent placeholder label instead of faking a price.
 */
export function formatProductPrice(product) {
  if (!product || typeof product.price !== "number" || product.price <= 0) {
    return {
      hasRealPrice: false,
      display: "Price on Enquiry",
      note: product?.samplePriceLabel || "Sample Placeholder — Price To Be Updated",
    };
  }

  const formatted = new Intl.NumberFormat(siteConfig.currency.locale, {
    style: "currency",
    currency: siteConfig.currency.code,
    maximumFractionDigits: 0,
  }).format(product.price);

  return {
    hasRealPrice: true,
    display: formatted,
    note: product.isSamplePrice ? "Sample Price (Subject to Update)" : null,
  };
}

/**
 * Formats a raw numeric amount in the configured currency.
 */
export function formatCurrencyAmount(amount) {
  return new Intl.NumberFormat(siteConfig.currency.locale, {
    style: "currency",
    currency: siteConfig.currency.code,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Resolves a public asset path (e.g., "/images/zyvn-boots.jpeg") against
 * Vite's configured BASE_URL so both root ("/") and subpath ("/zyvn/")
 * deployments resolve assets accurately.
 */
export function resolveAssetUrl(path) {
  if (!path || typeof path !== "string") return "";
  if (/^https?:\/\//i.test(path) || path.startsWith("data:") || path.startsWith("blob:")) {
    return path;
  }
  const base = import.meta.env.BASE_URL || "/";
  const normalizedBase = base.endsWith("/") ? base : `${base}/`;
  const normalizedPath = path.startsWith("/") ? path.slice(1) : path;
  return `${normalizedBase}${normalizedPath}`;
}

/**
 * Normalizes product sizes so products.js can use either strings ("UK 8")
 * or objects ({ label: "UK 8", available: true }).
 */
export function normalizeSizes(sizes = []) {
  if (!Array.isArray(sizes)) return [];
  return sizes
    .map((entry) => {
      if (typeof entry === "string") {
        return { label: entry, available: true };
      }
      if (entry && typeof entry === "object" && entry.label) {
        return {
          label: String(entry.label),
          available: entry.available !== false,
        };
      }
      return null;
    })
    .filter(Boolean);
}
