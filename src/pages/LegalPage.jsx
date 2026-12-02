import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export function LegalPage({ type }) {
  const isPrivacy = type === "privacy";
  const title = isPrivacy ? "Privacy Policy" : "Terms and Conditions";

  useDocumentTitle(title, `${title} for ZYVN footwear.`);

  return (
    <div className="bg-[#080808] py-12 sm:py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs tracking-[0.2em] text-[#a1a1a1] uppercase hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Home</span>
        </Link>

        <header className="mt-6 border-b border-[#1e1e1e] pb-6">
          <p className="text-[11px] tracking-[0.24em] text-[#c8bfb0] uppercase">
            Legal Notice (Editable Draft)
          </p>
          <h1 className="mt-2 font-serif text-4xl text-white">{title}</h1>
        </header>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#a1a1a1]">
          {isPrivacy ? (
            <>
              <p>
                This Privacy Policy is a placeholder template for ZYVN. Review and replace with your finalized legal policy prior to public launch.
              </p>
              <section className="space-y-2">
                <h2 className="font-serif text-xl text-white">1. Information We Handle</h2>
                <p>
                  Your shopping bag selections are stored locally in your browser using <code className="text-[#c8bfb0]">localStorage</code> so your selected items remain available between visits. No payment card details are collected or stored on this website.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="font-serif text-xl text-white">2. WhatsApp Enquiries</h2>
                <p>
                  When you choose to enquire or place an order via WhatsApp, your selected product and size details are prefilled into a WhatsApp message that you explicitly choose to send.
                </p>
              </section>
            </>
          ) : (
            <>
              <p>
                These Terms and Conditions serve as an editable placeholder for ZYVN. Update them with your finalized store, return, and ordering terms prior to launch.
              </p>
              <section className="space-y-2">
                <h2 className="font-serif text-xl text-white">1. Product Availability & Pricing</h2>
                <p>
                  Items marked as sample listings or awaiting pricing are shown for preview purposes. Final availability, sizing, and pricing are confirmed directly through ZYVN WhatsApp concierge or at our physical retail stores.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="font-serif text-xl text-white">2. Offers & Promotions</h2>
                <p>
                  Promotional banners or sample offers marked as inactive are not redeemable until officially launched with confirmed start and expiry dates.
                </p>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
