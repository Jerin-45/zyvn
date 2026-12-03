import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, ShoppingBag, X } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { MobileNavDrawer } from "./MobileNavDrawer";
import { useCart } from "../context/CartContext";

const NAV_LINKS = [
  { label: "Home", to: "/" },
  { label: "Shop", to: "/shop" },
  { label: "Offers", to: "/offers" },
  { label: "Our Stores", to: "/stores" },
  { label: "About Us", to: "/about" },
  { label: "Contact", to: "/contact" },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { totalQuantity, openDrawer } = useCart();
  const location = useLocation();
  const menuTriggerRef = useRef(null);

  const closeMobileMenu = useCallback(() => {
    setMobileOpen(false);
  }, []);

  // Close mobile menu on route navigation
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  // Automatically close drawer when screen switches to desktop layout (>= 1024px)
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const handleViewportChange = (e) => {
      if (e.matches) {
        setMobileOpen(false);
      }
    };
    if (mq.matches) setMobileOpen(false);
    mq.addEventListener("change", handleViewportChange);
    return () => mq.removeEventListener("change", handleViewportChange);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#1d1d1d] bg-[#080808]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:h-20 sm:px-6 lg:px-10">
          {/* Mobile menu trigger */}
          <div className="flex items-center lg:hidden">
            <button
              ref={menuTriggerRef}
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              className="inline-flex h-11 w-11 items-center justify-center text-white transition-colors duration-200 hover:text-[#C5C5C5]"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

          {/* ZYVN Logo */}
          <Link
            to="/"
            className="flex items-center focus:outline-none"
            aria-label="ZYVN Home"
          >
            <BrandLogo size="md" />
          </Link>

          {/* Desktop Horizontal Navigation */}
          <nav aria-label="Primary Navigation" className="hidden lg:flex lg:items-center lg:gap-8">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  `relative py-1.5 text-xs tracking-[0.22em] uppercase transition-colors duration-200 after:absolute after:right-0 after:bottom-0 after:left-0 after:h-[1px] after:origin-left after:transition-transform after:duration-300 after:ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isActive
                      ? "text-white after:scale-x-100 after:bg-white"
                      : "text-[#A1A1A1] hover:text-white after:scale-x-0 after:bg-[#C5C5C5] hover:after:scale-x-100"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Shopping Bag Action */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={openDrawer}
              aria-label={`Open shopping bag (${totalQuantity} items)`}
              className="zyvn-btn group relative inline-flex h-11 min-w-11 items-center justify-center gap-2 border border-transparent px-2.5 text-white hover:border-[#2E2E2E] hover:text-[#C5C5C5]"
            >
              <ShoppingBag className="h-5 w-5 stroke-[1.4]" />
              <span className="hidden text-xs tracking-[0.18em] uppercase sm:inline">
                Bag
              </span>
              <span
                className={`inline-flex h-5 min-w-5 items-center justify-center px-1 text-[10px] font-medium transition-colors duration-200 ${
                  totalQuantity > 0
                    ? "bg-white text-[#080808]"
                    : "border border-[#2e2e2e] bg-[#141414] text-[#A1A1A1]"
                }`}
              >
                {totalQuantity}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Portal-mounted Left Slide-Out Drawer (avoids header stacking/clipping context) */}
      <MobileNavDrawer
        open={mobileOpen}
        onClose={closeMobileMenu}
        triggerRef={menuTriggerRef}
      />
    </>
  );
}
