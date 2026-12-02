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
export function isWhatsAppConfigured(customNumber) {
  const digits = sanitizeWhatsAppNumber(customNumber || siteConfig.whatsappNumber);
  return digits.length >= 7;
}

/**
 * Builds an official WhatsApp Click-to-Chat URL (https://wa.me/<number>?text=...).
 */
export function buildWhatsAppUrl(message, customNumber) {
  const digits = sanitizeWhatsAppNumber(customNumber || siteConfig.whatsappNumber);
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
 * Includes product price ONLY if a real price (> 0 and not marked sample) is configured.
 */
export function createProductEnquiryMessage(product, selectedSize) {
  const sizePart = selectedSize
    ? ` My selected size is ${selectedSize}.`
    : " I would like to check available sizes.";

  const priceInfo = formatProductPrice(product);
  const includePrice = priceInfo.hasRealPrice && !product.isSamplePrice;
  const pricePart = includePrice ? ` (Listed price: ${priceInfo.display})` : "";

  return `Hello ZYVN, I am interested in ${product.name}${pricePart}.${sizePart} Please share availability and ordering details.`;
}

/**
 * Builds a multi-item WhatsApp order enquiry message from the shopping cart.
 */
export function createCartOrderMessage(items, subtotal, hasUnpricedItems) {
  const lines = [
    "Hello ZYVN, I would like to confirm availability and place an order for the following items:",
    "",
  ];

  items.forEach((item, index) => {
    const sizeText = item.size ? `Size: ${item.size}` : "Size: To be confirmed";
    const priceInfo = formatProductPrice(item.product);
    const includePrice = priceInfo.hasRealPrice && !item.product.isSamplePrice;
    const priceText = includePrice ? ` | ${priceInfo.display} each` : "";

    lines.push(
      `${index + 1}. ${item.product.name} — Qty: ${item.quantity} | ${sizeText}${priceText}`
    );
  });

  lines.push("");
  if (!hasUnpricedItems && subtotal > 0) {
    lines.push(`Estimated Total: ${formatCurrencyAmount(subtotal)}`);
  } else {
    lines.push("Pricing: Please share confirmed pricing and payment/delivery details.");
  }

  lines.push("Please confirm availability and next steps.");
  return lines.join("\n");
}
