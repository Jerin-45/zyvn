import { NavLink } from "react-router-dom";
import { Home, ShoppingBag, Store, Tag } from "lucide-react";
import { useCart } from "../context/CartContext";

const MOBILE_TABS = [
  { label: "Home", to: "/", icon: Home, end: true },
  { label: "Shop", to: "/shop", icon: Store },
  { label: "Offers", to: "/offers", icon: Tag },
  { label: "Bag", to: "/cart", icon: ShoppingBag },
];

/**
 * Mobile Fixed Bottom Navigation Bar (< lg)
 * --------------------------------------------------------------------------
 * Gives thumb-friendly access to Home, Shop, Offers, and Shopping Bag
 * with 44px+ hit targets and safe-area inset padding.
 */
export function MobileBottomNav() {
  const { totalQuantity } = useCart();

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[#1d1d1d] bg-[#080808]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto grid h-16 max-w-lg grid-cols-4">
        {MOBILE_TABS.map((item) => {
          const Icon = item.icon;
          const isBag = item.to === "/cart";

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={Boolean(item.end)}
              className={({ isActive }) =>
                `relative flex min-h-[44px] flex-col items-center justify-center gap-1 px-1 text-[10px] tracking-[0.14em] uppercase transition-colors ${
                  isActive
                    ? "text-white font-medium"
                    : "text-[#A1A1A1] hover:text-white"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`absolute top-0 inset-x-6 h-[2px] transition-opacity ${
                      isActive ? "bg-white opacity-100" : "opacity-0"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="relative inline-flex items-center justify-center">
                    <Icon className="h-5 w-5 stroke-[1.5]" />
                    {isBag && totalQuantity > 0 && (
                      <span className="absolute -top-1.5 -right-2.5 inline-flex h-4 min-w-4 items-center justify-center bg-white px-1 text-[9px] font-semibold text-[#080808]">
                        {totalQuantity > 99 ? "99+" : totalQuantity}
                      </span>
                    )}
                  </span>
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
