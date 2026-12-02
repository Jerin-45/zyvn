import { Lock, MessageCircle } from "lucide-react";
import { siteConfig } from "../config/siteConfig";

/**
 * Payment Architecture Notice
 * --------------------------------------------------------------------------
 * Clearly separates the active WhatsApp order confirmation flow from the
 * future-ready online payment gateway integration without collecting card
 * details or simulating fake payment confirmation.
 */
export function CheckoutPaymentNotice() {
  const { payment } = siteConfig;

  return (
    <div className="border border-[#242424] bg-[#141414] p-5 sm:p-6 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] tracking-[0.22em] text-[#c8bfb0] uppercase">
            Order Confirmation Method
          </p>
          <h3 className="mt-1 font-serif text-xl text-white">
            WhatsApp Concierge Checkout
          </h3>
        </div>
        <MessageCircle className="h-5 w-5 shrink-0 text-[#c8bfb0]" />
      </div>

      <p className="text-xs leading-relaxed text-[#a1a1a1]">
        {payment.statusMessage}
      </p>

      <div className="border-t border-[#222222] pt-4">
        <div className="flex items-center gap-2 text-xs text-white/90">
          <Lock className="h-3.5 w-3.5 text-[#a1a1a1]" />
          <span className="tracking-[0.14em] uppercase text-[11px]">
            Online Payment Integration: Prepared (Inactive)
          </span>
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-[#a1a1a1]">
          No card or UPI details are collected on this website yet. Online checkout will only go live once a verified payment gateway is configured in{" "}
          <code className="text-[#c8bfb0]">src/config/siteConfig.js</code>.
        </p>
      </div>
    </div>
  );
}
