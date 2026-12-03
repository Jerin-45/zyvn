import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Home,
  Info,
  Mail,
  MapPin,
  MessageCircle,
  ShoppingBag,
  Tag,
  X,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { useStoreData } from "../context/StoreDataContext";
import { buildWhatsAppUrl } from "../utils/whatsapp";

const DRAWER_LINKS = [
  { label: "Home", to: "/", icon: Home, end: true },
  { label: "Shop Collection", to: "/shop", icon: ShoppingBag },
  { label: "Offers", to: "/offers", icon: Tag },
  { label: "Our Stores", to: "/stores", icon: MapPin },
  { label: "About Us", to: "/about", icon: Info },
  { label: "Contact Us", to: "/contact", icon: Mail },
];

/**
 * Left Slide-Out Mobile Navigation Drawer (Portal)
 * --------------------------------------------------------------------------
 * Rendered directly into `document.body` via `createPortal` so ancestor
 * `sticky` / `backdrop-filter` rules on `<header>` never trap its z-index
 * or collapse its `fixed` viewport bounds.
 */
export function MobileNavDrawer({ open, onClose, triggerRef }) {
  const [rendered, setRendered] = useState(open);
  const [visible, setVisible] = useState(false);

  const drawerRef = useRef(null);
  const closeBtnRef = useRef(null);
  const prevOpenRef = useRef(open);
  const navigate = useNavigate();
  const { publicSettings } = useStoreData();

  const whatsapp = buildWhatsAppUrl(
    publicSettings.defaultEnquiryMessage ||
      "Hello ZYVN, I would like to know more about your footwear collection.",
    null,
    publicSettings
  );

  // Manage smooth mount -> slide-in -> slide-out -> unmount lifecycle
  useEffect(() => {
    if (open) {
      setRendered(true);
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setVisible(true));
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }

    setVisible(false);
    const timer = setTimeout(() => setRendered(false), 280);
    return () => clearTimeout(timer);
  }, [open]);

  // Body scroll lock, Escape closing, focus initialization & Tab trap
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 30);

    function handleKeyDown(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  // Return focus cleanly to the hamburger trigger when closing from open state
  useEffect(() => {
    if (prevOpenRef.current && !open) {
      triggerRef?.current?.focus();
    }
    prevOpenRef.current = open;
  }, [open, triggerRef]);

  if (!rendered || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      id="mobile-nav-drawer"
      role="dialog"
      aria-modal="true"
      aria-label="ZYVN mobile navigation menu"
      className="fixed inset-0 z-[100] flex lg:hidden"
    >
      {/* Dark Backdrop Overlay */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 bg-black/80 backdrop-blur-xs transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Left Slide-Out Panel (~82% width, max 340px, full dynamic height) */}
      <aside
        ref={drawerRef}
        className={`relative z-10 flex h-dvh w-[82vw] max-w-[340px] flex-col border-r border-[#222222] bg-[#080808] text-white shadow-[12px_0_40px_rgba(0,0,0,0.85)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Top Brand + Close Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#1d1d1d] px-5 sm:h-20">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="md" />
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="inline-flex h-11 w-11 items-center justify-center border border-[#262626] bg-[#111111] text-white transition-colors hover:border-white hover:bg-[#1a1a1a]"
          >
            <X className="h-5 w-5 stroke-[1.6]" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav
          aria-label="Mobile Navigation"
          className="flex-1 overflow-y-auto px-4 py-5"
        >
          <p className="mb-3 px-2 text-[10px] tracking-[0.26em] text-[#8E8E8E] uppercase">
            Explore ZYVN
          </p>
          <ul className="space-y-1">
            {DRAWER_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={Boolean(item.end)}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `group flex min-h-[48px] items-center gap-3.5 border-l-2 px-3.5 py-3 text-xs tracking-[0.2em] uppercase transition-colors duration-200 ${
                        isActive
                          ? "border-white bg-[#141414] font-medium text-white"
                          : "border-transparent text-[#B5B5B5] hover:border-[#555555] hover:bg-[#111111] hover:text-white"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={`h-4 w-4 shrink-0 stroke-[1.6] transition-colors ${
                            isActive
                              ? "text-white"
                              : "text-[#8C8C8C] group-hover:text-white"
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Bottom WhatsApp Contact Action */}
        <div className="shrink-0 space-y-3 border-t border-[#1d1d1d] bg-[#0c0c0c] px-5 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          {whatsapp.configured && whatsapp.url ? (
            <a
              href={whatsapp.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="zyvn-btn inline-flex min-h-[46px] w-full items-center justify-center gap-2.5 border border-white bg-white px-4 py-3 text-xs font-medium tracking-[0.18em] text-[#080808] uppercase hover:bg-[#E5E5E5]"
            >
              <MessageCircle className="h-4 w-4 stroke-[1.75]" />
              <span>Contact via WhatsApp</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate("/contact");
              }}
              className="zyvn-btn inline-flex min-h-[46px] w-full items-center justify-center gap-2.5 border border-white bg-white px-4 py-3 text-xs font-medium tracking-[0.18em] text-[#080808] uppercase hover:bg-[#E5E5E5]"
            >
              <MessageCircle className="h-4 w-4 stroke-[1.75]" />
              <span>Contact via WhatsApp</span>
            </button>
          )}
          <p className="text-center text-[10px] tracking-[0.18em] text-[#8E8E8E] uppercase">
            Timeless Footwear · Direct Concierge
          </p>
        </div>
      </aside>
    </div>,
    document.body
  );
}
