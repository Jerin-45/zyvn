import { siteConfig } from "../config/siteConfig";
import { formatProductPrice, formatCurrencyAmount } from "./formatters";

/**
 * Cleans a configured phone/WhatsApp string down to digits only.
 */
export function sanitizeWhatsAppNumber(rawNumber) {
  if (!rawNumber || typeof rawNumber !== "string") return "";
  return rawNumber.replace(/\D/g, "");
}

/**
 * Returns whether a valid WhatsApp business number is configured.
 */
export function isWhatsAppConfigured(customNumber, publicSettings = null) {
  const configured =
    customNumber || publicSettings?.whatsappNumber || siteConfig.whatsappNumber;
  const digits = sanitizeWhatsAppNumber(configured);
  return digits.length >= 7;
}

/**
 * Builds an official WhatsApp Click-to-Chat URL (https://wa.me/<number>?text=...).
 */
export function buildWhatsAppUrl(message, customNumber, publicSettings = null) {
  const raw =
    customNumber || publicSettings?.whatsappNumber || siteConfig.whatsappNumber;
  const digits = sanitizeWhatsAppNumber(raw);
  if (digits.length < 7) {
    return {
      configured: false,
      url: null,
      message,
    };
  }

  return {
    configured: true,
    url: `https://wa.me/${digits}?text=${encodeURIComponent(message)}`,
    message,
  };
}

/**
 * Builds the prefilled single-product WhatsApp enquiry message.
 * Uses admin-configured template tokens `{product}`, `{size}`, `{price}` if present.
 */
export function createProductEnquiryMessage(
  product,
  selectedSize,
  publicSettings = null
) {
  const priceInfo = formatProductPrice(product, publicSettings);
  const priceText = priceInfo.hasRealPrice
    ? priceInfo.display
    : "To be confirmed";
  const sizeText = selectedSize || "To be confirmed";

  const template = publicSettings?.orderEnquiryMessage;
  if (template && typeof template === "string" && template.trim()) {
    return template
      .replace(/\{product\}/gi, product.name)
      .replace(/\{size\}/gi, sizeText)
      .replace(/\{price\}/gi, priceText);
  }

  return [
    "Hello ZYVN,",
    "",
    "I am interested in:",
    `Product: ${product.name}`,
    `Selected Size: ${sizeText}`,
    `Product Price: ${priceText}`,
    "",
    "Please confirm availability and ordering details.",
  ].join("\n");
}

/**
 * Builds a multi-item WhatsApp order enquiry message from the shopping cart.
 */
export function createCartOrderMessage(
  items,
  subtotal,
  hasUnpricedItems,
  publicSettings = null
) {
  const lines = [
    "Hello ZYVN, I would like to confirm availability and place an order for the following items:",
    "",
  ];

  items.forEach((item, index) => {
    const sizeText = item.size ? `Size: ${item.size}` : "Size: To be confirmed";
    const priceInfo = formatProductPrice(item.product, publicSettings);
    const priceText = priceInfo.hasRealPrice ? ` | ${priceInfo.display} each` : "";

    lines.push(
      `${index + 1}. ${item.product.name} — Qty: ${item.quantity} | ${sizeText}${priceText}`
    );
  });

  lines.push("");
  if (!hasUnpricedItems && subtotal > 0) {
    lines.push(
      `Estimated Total: ${formatCurrencyAmount(subtotal, publicSettings)}`
    );
  } else {
    lines.push("Pricing: Please share confirmed pricing and delivery details.");
  }

  lines.push("Please confirm availability and next steps.");
  return lines.join("\n");
}
