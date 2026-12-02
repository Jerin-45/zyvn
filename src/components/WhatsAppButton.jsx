import { useState } from "react";
import { MessageCircle, AlertCircle, Copy, Check } from "lucide-react";
import { buildWhatsAppUrl } from "../utils/whatsapp";

/**
 * Official WhatsApp Click-to-Chat Action
 * --------------------------------------------------------------------------
 * Opens WhatsApp with a prefilled enquiry/order message when a valid business
 * number is configured in `src/config/siteConfig.js`.
 * If unconfigured, informs the user clearly and provides a Copy Message fallback
 * without ever inventing a phone number.
 */
export function WhatsAppButton({
  message,
  customNumber,
  label = "Order / Enquire via WhatsApp",
  variant = "primary",
  fullWidth = true,
  className = "",
}) {
  const [copied, setCopied] = useState(false);
  const { configured, url } = buildWhatsAppUrl(message, customNumber);

  const baseStyles =
    "inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-xs tracking-[0.2em] uppercase transition-all duration-300";

  const variantStyles = {
    primary:
      "border border-[#c8bfb0] bg-[#c8bfb0] text-[#080808] font-medium hover:bg-white hover:border-white",
    outline:
      "border border-[#333333] bg-transparent text-white hover:border-[#c8bfb0] hover:text-[#c8bfb0]",
  };

  async function handleCopyMessage() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore clipboard permission errors
    }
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
        className={`${baseStyles} w-full cursor-not-allowed border border-[#2a2a2a] bg-[#141414] text-[#a1a1a1] opacity-80`}
      >
        <MessageCircle className="h-4 w-4 stroke-[1.5]" />
        <span>{label}</span>
      </button>

      <div className="border border-[#2a2a2a] bg-[#0d0d0d] p-3.5 text-xs leading-relaxed text-[#a1a1a1]">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#c8bfb0]" />
          <div className="space-y-2">
            <p className="text-white/90">
              WhatsApp Business number is not configured yet.
            </p>
            <p>
              To activate direct WhatsApp ordering, add your number in{" "}
              <code className="text-[#c8bfb0]">src/config/siteConfig.js</code>.
            </p>
            <button
              type="button"
              onClick={handleCopyMessage}
              className="inline-flex items-center gap-1.5 border border-[#2c2c2c] bg-[#141414] px-3 py-1.5 text-[11px] tracking-[0.14em] text-white uppercase transition-colors hover:border-[#c8bfb0]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#c8bfb0]" />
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
