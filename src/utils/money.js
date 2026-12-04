/**
 * Integer Paise Monetary Utilities (1 INR = 100 Paise)
 * --------------------------------------------------------------------------
 * Prevents IEEE-754 floating-point rounding drift across revenue, COGS,
 * discounts, returns, expenses, and net profit calculations.
 */

export function toPaise(rupeesValue) {
  if (rupeesValue === null || rupeesValue === undefined || rupeesValue === "") {
    return 0;
  }
  const num = Number(rupeesValue);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

export function fromPaise(paiseValue) {
  const num = Number(paiseValue);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num) / 100;
}

export function formatInrFromPaise(paiseValue, options = {}) {
  const { forceDecimals = false, compact = false } = options;
  const paise = Math.round(Number(paiseValue) || 0);
  const rupees = paise / 100;
  const hasFractional = paise % 100 !== 0;

  if (compact && Math.abs(rupees) >= 100000) {
    return `₹${(rupees / 100000).toFixed(2)}L`;
  }

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: forceDecimals || hasFractional ? 2 : 0,
      maximumFractionDigits: forceDecimals || hasFractional ? 2 : 0,
    }).format(rupees);
  } catch {
    return `₹${rupees.toFixed(forceDecimals || hasFractional ? 2 : 0)}`;
  }
}

/**
 * Formats INR cleanly for built-in PDF Helvetica fonts where Unicode `₹`
 * is unavailable, avoiding broken glyph boxes in exported PDF tables.
 */
export function formatPdfInrFromPaise(paiseValue) {
  const paise = Math.round(Number(paiseValue) || 0);
  const rupees = paise / 100;
  const hasFractional = paise % 100 !== 0;
  const sign = rupees < 0 ? "-" : "";
  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: hasFractional ? 2 : 0,
    maximumFractionDigits: hasFractional ? 2 : 0,
  }).format(Math.abs(rupees));
  return `${sign}INR ${formatted}`;
}

export function calculateExpectedMarginPct(sellingPaise, costPaise) {
  const sell = Math.round(Number(sellingPaise) || 0);
  const cost = Math.round(Number(costPaise) || 0);
  if (sell <= 0) return 0;
  return Math.round(((sell - cost) / sell) * 10000) / 100;
}

export function toLocalDateKey(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function toMonthKey(dateInput = new Date()) {
  const key = typeof dateInput === "string" && /^\d{4}-\d{2}/.test(dateInput)
    ? dateInput
    : toLocalDateKey(dateInput);
  return key ? key.slice(0, 7) : "";
}
