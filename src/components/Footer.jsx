import { Link } from "react-router-dom";
import { Instagram, MessageCircle, MapPin } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { siteConfig } from "../config/siteConfig";
import { useStoreData } from "../context/StoreDataContext";
import { buildWhatsAppUrl } from "../utils/whatsapp";

export function Footer() {
  const { stores, publicSettings } = useStoreData();
  const whatsappLink = buildWhatsAppUrl(
    publicSettings.defaultEnquiryMessage ||
      "Hello ZYVN, I would like to know more about your footwear collection.",
    null,
    publicSettings
  );

  return (
    <footer className="border-t border-[#1e1e1e] bg-[#080808] pb-[calc(4rem+env(safe-area-inset-bottom))] text-white lg:pb-0">
      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 sm:py-16 lg:px-10">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-block">
              <BrandLogo size="md" />
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-[#a1a1a1]">
              {siteConfig.shortDescription}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {publicSettings.instagramUrl ? (
                <a
                  href={publicSettings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-[#262626] bg-[#141414] px-3.5 py-2 text-xs tracking-[0.16em] text-white uppercase transition-colors hover:border-[#C5C5C5] hover:text-[#C5C5C5]"
                >
                  <Instagram className="h-3.5 w-3.5" />
                  <span>{publicSettings.instagramHandle || "Instagram"}</span>
                </a>
              ) : (
                <span className="inline-flex items-center gap-2 border border-[#222222] bg-[#141414] px-3.5 py-2 text-xs tracking-[0.14em] text-[#a1a1a1]">
                  <Instagram className="h-3.5 w-3.5" />
                  <span>Instagram (Link pending)</span>
                </span>
              )}

              {whatsappLink.configured ? (
                <a
                  href={whatsappLink.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-[#262626] bg-[#141414] px-3.5 py-2 text-xs tracking-[0.16em] text-white uppercase transition-colors hover:border-[#C5C5C5] hover:text-[#C5C5C5]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp</span>
                </a>
              ) : (
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 border border-[#222222] bg-[#141414] px-3.5 py-2 text-xs tracking-[0.14em] text-[#a1a1a1] transition-colors hover:border-[#333333] hover:text-white"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp (Pending config)</span>
                </Link>
              )}
            </div>
          </div>

          {/* Shop Links */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-[11px] tracking-[0.24em] text-[#C5C5C5] uppercase">
              Shop
            </h3>
            <ul className="space-y-2.5 text-sm text-[#a1a1a1]">
              <li>
                <Link to="/shop" className="transition-colors hover:text-white">
                  All Products
                </Link>
              </li>
              <li>
                <Link
                  to="/shop?category=Chelsea%20Boots"
                  className="transition-colors hover:text-white"
                >
                  Chelsea Boots
                </Link>
              </li>
              <li>
                <Link
                  to="/shop?category=Casual%20Sneakers"
                  className="transition-colors hover:text-white"
                >
                  Casual Sneakers
                </Link>
              </li>
              <li>
                <Link to="/offers" className="transition-colors hover:text-white">
                  Offers
                </Link>
              </li>
              <li>
                <Link to="/cart" className="transition-colors hover:text-white">
                  Shopping Bag
                </Link>
              </li>
            </ul>
          </div>

          {/* Store Links */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-[11px] tracking-[0.24em] text-[#C5C5C5] uppercase">
              Our Stores
            </h3>
            <ul className="space-y-3 text-sm text-[#a1a1a1]">
              {stores.length > 0 ? (
                stores.map((store) => (
                  <li key={store.id} className="flex items-start gap-2">
                    <MapPin className="mt-1 h-3.5 w-3.5 shrink-0 text-[#C5C5C5]" />
                    <div>
                      <Link
                        to="/stores"
                        className="block text-white transition-colors hover:text-[#C5C5C5]"
                      >
                        {store.name}
                      </Link>
                      <span className="text-xs text-[#a1a1a1]">
                        {store.address || "Address pending update"}
                      </span>
                    </div>
                  </li>
                ))
              ) : (
                <li className="text-xs text-[#a1a1a1]">
                  Store locations managed via ZYVN Admin.
                </li>
              )}
              <li>
                <Link
                  to="/stores"
                  className="inline-block pt-1 text-xs tracking-[0.18em] text-[#C5C5C5] uppercase transition-colors hover:text-white"
                >
                  Store Locator →
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Info */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-[11px] tracking-[0.24em] text-[#C5C5C5] uppercase">
              Contact & House
            </h3>
            <ul className="space-y-2.5 text-sm text-[#a1a1a1]">
              <li>
                <Link to="/about" className="transition-colors hover:text-white">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="transition-colors hover:text-white">
                  Contact Concierge
                </Link>
              </li>
              <li className="pt-1 text-xs">
                Email:{" "}
                <span className="text-white/80">
                  {publicSettings.contactEmail || "To be updated"}
                </span>
              </li>
              <li className="text-xs">
                Phone:{" "}
                <span className="text-white/80">
                  {publicSettings.contactPhone || "To be updated"}
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#1b1b1b] pt-8 text-xs text-[#a1a1a1] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} ZYVN. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-6">
            <Link to="/privacy-policy" className="transition-colors hover:text-white">
              Privacy Policy
            </Link>
            <Link to="/terms" className="transition-colors hover:text-white">
              Terms and Conditions
            </Link>
            <Link to="/admin/login" className="transition-colors hover:text-white">
              Admin Login
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
