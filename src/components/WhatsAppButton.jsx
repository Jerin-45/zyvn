import { useState } from "react";
import { MessageCircle, AlertCircle, Copy, Check } from "lucide-react";
import { buildWhatsAppUrl } from "../utils/whatsapp";
import { useStoreData } from "../context/StoreDataContext";

/**
 * Official WhatsApp Click-to-Chat Action
 * --------------------------------------------------------------------------
 * Uses live Firestore `settings/public.whatsappNumber` (or custom store number).
 * If unconfigured or blocked by size validation, informs the user clearly
 * without ever inventing a phone number.
 */
export function WhatsAppButton({
  message,
  customNumber,
  label = "Order Through WhatsApp",
  variant = "primary",
  fullWidth = true,
  disabledReason = "",
  className = "",
}) {
  const [copied, setCopied] = useState(false);
  const { publicSettings } = useStoreData();
  const { configured, url } = buildWhatsAppUrl(
    message,
    customNumber,
    publicSettings
  );

  const baseStyles =
    "zyvn-btn inline-flex min-h-[44px] items-center justify-center gap-2.5 px-5 py-3.5 text-xs tracking-[0.18em] uppercase sm:px-6 sm:tracking-[0.2em]";

  const variantStyles = {
    primary:
      "border border-white bg-white text-[#080808] font-medium hover:bg-[#E5E5E5] hover:border-[#E5E5E5]",
    outline:
      "border border-[#C5C5C5]/40 bg-transparent text-white hover:border-white hover:bg-white hover:text-[#080808]",
    lightSolid:
      "border border-[#111111] bg-[#111111] text-white font-medium hover:bg-[#2A2A2A] hover:border-[#2A2A2A]",
    lightOutline:
      "border border-[#111111] bg-transparent text-[#111111] hover:bg-[#111111] hover:text-white",
  };

  const isLightVariant = variant === "lightSolid" || variant === "lightOutline";

  async function handleCopyMessage() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  if (disabledReason) {
    return (
      <div className={`${fullWidth ? "w-full" : ""} space-y-2 ${className}`}>
        <button
          type="button"
          disabled
          aria-disabled="true"
          className={`${baseStyles} w-full cursor-not-allowed border opacity-75 ${
            isLightVariant
              ? "border-[#D4D4D4] bg-[#EFEFEF] text-[#666666]"
              : "border-[#2a2a2a] bg-[#141414] text-[#a1a1a1]"
          }`}
        >
          <MessageCircle className="h-4 w-4 stroke-[1.5]" />
          <span>{label}</span>
        </button>
        <p
          className={`text-xs ${
            isLightVariant ? "text-[#555555]" : "text-[#C5C5C5]"
          }`}
        >
          {disabledReason}
        </p>
      </div>
    );
  }

  if (configured && url) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={`${baseStyles} ${variantStyles[variant] || variantStyles.primary} ${
          fullWidth ? "w-full" : ""
        } ${className}`}
      >
        <MessageCircle className="h-4 w-4 stroke-[1.75]" />
        <span>{label}</span>
      </a>
    );
  }

  return (
    <div className={`${fullWidth ? "w-full" : ""} space-y-2.5 ${className}`}>
      <button
        type="button"
        disabled
        aria-disabled="true"
        className={`${baseStyles} w-full cursor-not-allowed border opacity-80 ${
          isLightVariant
            ? "border-[#D4D4D4] bg-[#EFEFEF] text-[#666666]"
            : "border-[#2a2a2a] bg-[#141414] text-[#a1a1a1]"
        }`}
      >
        <MessageCircle className="h-4 w-4 stroke-[1.5]" />
        <span>{label}</span>
      </button>

      <div
        className={`border p-3.5 text-xs leading-relaxed ${
          isLightVariant
            ? "border-[#E0E0E0] bg-[#FAFAFA] text-[#555555]"
            : "border-[#2a2a2a] bg-[#0d0d0d] text-[#a1a1a1]"
        }`}
      >
        <div className="flex items-start gap-2.5">
          <AlertCircle
            className={`mt-0.5 h-4 w-4 shrink-0 ${
              isLightVariant ? "text-[#111111]" : "text-[#C5C5C5]"
            }`}
          />
          <div className="space-y-2">
            <p className={isLightVariant ? "text-[#111111] font-medium" : "text-white/90"}>
              WhatsApp Business number is not configured yet.
            </p>
            <p>
              Please contact our retail stores directly or ask an administrator to set the WhatsApp number in WhatsApp Settings.
            </p>
            <button
              type="button"
              onClick={handleCopyMessage}
              className={`zyvn-btn inline-flex items-center gap-1.5 border px-3 py-1.5 text-[11px] tracking-[0.14em] uppercase ${
                isLightVariant
                  ? "border-[#111111] bg-[#111111] text-white hover:bg-[#2A2A2A]"
                  : "border-[#2c2c2c] bg-[#141414] text-white hover:border-[#C5C5C5]"
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#C5C5C5]" />
                  <span>Enquiry Message Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Prepared Message</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
