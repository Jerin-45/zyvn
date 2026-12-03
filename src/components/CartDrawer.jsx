import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Minus, Plus, ShoppingBag, Trash2, X, ArrowRight } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useStoreData } from "../context/StoreDataContext";
import { ProductImage } from "./ProductImage";
import { WhatsAppButton } from "./WhatsAppButton";
import { formatCurrencyAmount, formatProductPrice } from "../utils/formatters";
import { createCartOrderMessage } from "../utils/whatsapp";

export function CartDrawer() {
  const { publicSettings } = useStoreData();
  const {
    items,
    totalQuantity,
    subtotal,
    hasUnpricedItems,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
  } = useCart();

  useEffect(() => {
    if (!isDrawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (e) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  const whatsappMessage = createCartOrderMessage(
    items,
    subtotal,
    hasUnpricedItems,
    publicSettings
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity"
        onClick={closeDrawer}
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#222222] bg-[#080808] text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1f1f1f] px-6 py-5">
          <div className="flex items-center gap-3">
            <ShoppingBag className="h-4 w-4 text-[#c8bfb0]" />
            <h2 className="text-xs tracking-[0.24em] uppercase">
              Shopping Bag ({totalQuantity})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close shopping bag"
            className="inline-flex h-11 w-11 items-center justify-center text-[#a1a1a1] transition-colors hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-5 flex h-14 w-14 items-center justify-center border border-[#262626] bg-[#141414] text-[#a1a1a1]">
                <ShoppingBag className="h-6 w-6 stroke-[1.25]" />
              </div>
              <p className="font-serif text-2xl text-white">Your bag is empty</p>
              <p className="mt-2 max-w-xs text-sm text-[#a1a1a1]">
                Explore our Chelsea boots and casual sneakers to begin your selection.
              </p>
              <Link
                to="/shop"
                onClick={closeDrawer}
                className="mt-7 inline-flex items-center gap-2 border border-[#c8bfb0] px-6 py-3 text-xs tracking-[0.2em] text-white uppercase transition-colors hover:bg-[#c8bfb0] hover:text-[#080808]"
              >
                <span>Continue Shopping</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#1c1c1c]">
              {items.map((item) => {
                const priceInfo = formatProductPrice(item.product, publicSettings);
                return (
                  <li key={item.key} className="flex gap-4 py-5 first:pt-0">
                    <Link
                      to={`/product/${item.productId}`}
                      onClick={closeDrawer}
                      className="h-24 w-20 shrink-0 border border-[#222222] bg-[#0d0d0d]"
                    >
                      <ProductImage
                        src={item.product.images?.[0]}
                        alt={item.product.name}
                        aspectClass="aspect-[4/5]"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/product/${item.productId}`}
                            onClick={closeDrawer}
                            className="font-serif text-lg leading-snug text-white hover:text-[#c8bfb0]"
                          >
                            {item.product.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeItem(item.productId, item.size)}
                            aria-label={`Remove ${item.product.name}`}
                            className="p-1 text-[#a1a1a1] transition-colors hover:text-white"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <p className="mt-1 text-xs text-[#a1a1a1]">
                          Size:{" "}
                          <span className="text-white">
                            {item.size ? item.size : "To be confirmed"}
                          </span>
                        </p>

                        <p className="mt-1 text-xs text-[#c8bfb0]">
                          {priceInfo.display}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center border border-[#262626] bg-[#141414]">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.productId, item.size, item.quantity - 1)
                            }
                            aria-label="Decrease quantity"
                            className="flex h-10 w-10 items-center justify-center text-[#a1a1a1] hover:text-white"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-8 text-center text-xs text-white">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.productId, item.size, item.quantity + 1)
                            }
                            aria-label="Increase quantity"
                            className="flex h-10 w-10 items-center justify-center text-[#a1a1a1] hover:text-white"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-[#1f1f1f] bg-[#141414] px-5 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-4 sm:px-6">
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-[#a1a1a1]">
                <span>Subtotal</span>
                <span className="text-white">
                  {hasUnpricedItems && subtotal === 0
                    ? "To be confirmed"
                    : formatCurrencyAmount(subtotal, publicSettings)}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm font-medium text-white">
                <span>Estimated Total</span>
                <span>
                  {hasUnpricedItems && subtotal === 0
                    ? "Price on Enquiry"
                    : formatCurrencyAmount(subtotal, publicSettings)}
                </span>
              </div>
              {hasUnpricedItems && (
                <p className="pt-1 text-[11px] leading-relaxed text-[#a1a1a1]">
                  One or more items use placeholder pricing. Final pricing is confirmed via WhatsApp before ordering.
                </p>
              )}
            </div>

            <div className="space-y-2.5">
              <WhatsAppButton
                message={whatsappMessage}
                label="Confirm Order on WhatsApp"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/cart"
                  onClick={closeDrawer}
                  className="inline-flex min-h-[44px] items-center justify-center border border-[#2c2c2c] bg-[#080808] px-3 py-2.5 text-[11px] tracking-[0.16em] text-white uppercase transition-colors hover:border-[#c8bfb0]"
                >
                  View Full Bag
                </Link>
                <Link
                  to="/shop"
                  onClick={closeDrawer}
                  className="inline-flex min-h-[44px] items-center justify-center border border-[#2c2c2c] bg-transparent px-3 py-2.5 text-[11px] tracking-[0.16em] text-[#a1a1a1] uppercase transition-colors hover:border-white hover:text-white"
                >
                  Continue
                </Link>
              </div>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
