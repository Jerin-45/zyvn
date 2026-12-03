import { siteConfig } from "../config/siteConfig";
import { optimizeCloudinaryUrl } from "../services/storageService";

/**
 * Formats a raw numeric amount using live settings or siteConfig defaults.
 */
export function formatCurrencyAmount(amount, currencySettings = null) {
  const locale = currencySettings?.currencyLocale || siteConfig.currency.locale;
  const code = currencySettings?.currencyCode || siteConfig.currency.code;

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: code,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    const symbol = currencySettings?.currencySymbol || siteConfig.currency.symbol;
    return `${symbol}${Number(amount || 0).toLocaleString()}`;
  }
}

/**
 * Formats a product selling price and optional original price.
 */
export function formatProductPrice(product, currencySettings = null) {
  if (!product || typeof product.price !== "number" || product.price <= 0) {
    return {
      hasRealPrice: false,
      display: "Price on Enquiry",
      originalDisplay: null,
      note: null,
    };
  }

  const display = formatCurrencyAmount(product.price, currencySettings);
  const hasDiscount =
    typeof product.originalPrice === "number" &&
    product.originalPrice > product.price;
  const originalDisplay = hasDiscount
    ? formatCurrencyAmount(product.originalPrice, currencySettings)
    : null;
  const discountPercent = hasDiscount
    ? Math.max(
        1,
        Math.round(
          ((product.originalPrice - product.price) / product.originalPrice) * 100
        )
      )
    : 0;

  return {
    hasRealPrice: true,
    display,
    originalDisplay,
    discountPercent,
    note: null,
  };
}

/**
 * Resolves a public asset path (e.g., "/images/zyvn-boots.jpeg") against
 * Vite's configured BASE_URL so both root ("/") and subpath ("/zyvn/")
 * deployments resolve assets accurately, while optimizing Cloudinary URLs.
 */
export function resolveAssetUrl(path, width = null) {
  if (!path || typeof path !== "string") return "";
  if (/^https?:\/\//i.test(path)) {
    return optimizeCloudinaryUrl(path, width);
  }
  if (path.startsWith("data:") || path.startsWith("blob:")) {
    return path;
  }
  const base = import.meta.env.BASE_URL || "/";
  const normalizedBase = base.endsWith("/") ? base : `${base}/`;
  const normalizedPath = path.startsWith("/") ? path.slice(1) : path;
  return `${normalizedBase}${normalizedPath}`;
}

/**
 * Normalizes product sizes across string arrays or Firestore `{ size, label, stock, available }` entries.
 */
export function normalizeSizes(sizes = []) {
  if (!Array.isArray(sizes)) return [];
  return sizes
    .map((entry) => {
      if (typeof entry === "string") {
        return { label: entry, stock: null, available: true };
      }
      if (entry && typeof entry === "object" && (entry.label || entry.size)) {
        const label = String(entry.label || entry.size).trim();
        const stock = typeof entry.stock === "number" ? entry.stock : null;
        const available =
          entry.available === false
            ? false
            : stock !== null
            ? stock > 0
            : true;
        return { label, stock, available };
      }
      return null;
    })
    .filter(Boolean);
}

export function formatOfferDiscount(offer, currencySettings = null) {
  if (!offer || !offer.discountValue) return "";
  if (offer.discountType === "fixed") {
    return `${formatCurrencyAmount(offer.discountValue, currencySettings)} OFF`;
  }
  return `${offer.discountValue}% OFF`;
}
