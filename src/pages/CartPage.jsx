import { Link } from "react-router-dom";
import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useStoreData } from "../context/StoreDataContext";
import { ProductImage } from "../components/ProductImage";
import { WhatsAppButton } from "../components/WhatsAppButton";
import { CheckoutPaymentNotice } from "../components/CheckoutPaymentNotice";
import {
  formatCurrencyAmount,
  formatProductPrice,
  normalizeSizes,
} from "../utils/formatters";
import { createCartOrderMessage } from "../utils/whatsapp";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export function CartPage() {
  useDocumentTitle(
    "Shopping Bag",
    "Review your selected ZYVN footwear and confirm your order via WhatsApp."
  );

  const { publicSettings } = useStoreData();
  const {
    items,
    totalQuantity,
    subtotal,
    hasUnpricedItems,
    updateQuantity,
    updateItemSize,
    removeItem,
    clearCart,
  } = useCart();

  const whatsappMessage = createCartOrderMessage(
    items,
    subtotal,
    hasUnpricedItems,
    publicSettings
  );

  return (
    <div className="bg-[#080808] py-10 sm:py-16">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <header className="flex flex-col justify-between gap-4 border-b border-[#1e1e1e] pb-6 sm:flex-row sm:items-end sm:pb-8">
          <div>
            <p className="text-[11px] tracking-[0.28em] text-[#c8bfb0] uppercase">
              Your Selection
            </p>
            <h1 className="mt-2 font-serif text-3xl font-normal text-white sm:text-4xl md:text-5xl">
              Shopping Bag ({totalQuantity})
            </h1>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="inline-flex min-h-[44px] items-center self-start text-xs tracking-[0.18em] text-[#a1a1a1] uppercase underline underline-offset-4 hover:text-white sm:self-auto"
            >
              Clear Bag
            </button>
          )}
        </header>

        {items.length === 0 ? (
          <div className="mt-12 border border-[#222222] bg-[#141414] px-6 py-20 text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center border border-[#2a2a2a] bg-[#080808] text-[#a1a1a1]">
              <ShoppingBag className="h-7 w-7 stroke-[1.25]" />
            </div>
            <h2 className="font-serif text-3xl text-white">Your shopping bag is empty</h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-[#a1a1a1]">
              Browse our curated Chelsea boots and casual sneakers to add items to your bag.
            </p>
            <Link
              to="/shop"
              className="mt-8 inline-flex items-center gap-2 border border-[#c8bfb0] bg-[#c8bfb0] px-7 py-3.5 text-xs font-medium tracking-[0.2em] text-[#080808] uppercase transition-colors hover:bg-white hover:border-white"
            >
              <span>Continue Shopping</span>
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Cart Items */}
            <div className="lg:col-span-7 space-y-4">
              {items.map((item) => {
                const priceInfo = formatProductPrice(item.product, publicSettings);
                const configuredSizes = normalizeSizes(item.product.sizes);
                const availableSizes = configuredSizes.filter((s) => s.available);

                return (
                  <article
                    key={item.key}
                    className="flex flex-col gap-5 border border-[#222222] bg-[#141414] p-5 sm:flex-row"
                  >
                    <Link
                      to={`/product/${item.productId}`}
                      className="h-36 w-full shrink-0 border border-[#222222] bg-[#080808] sm:w-32"
                    >
                      <ProductImage
                        src={item.product.images?.[0]}
                        alt={item.product.name}
                        aspectClass="aspect-square sm:aspect-[4/5]"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col justify-between gap-4">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-[10px] tracking-[0.2em] text-[#a1a1a1] uppercase">
                            {item.product.category}
                          </p>
                          <h2 className="mt-1 font-serif text-2xl text-white">
                            <Link
                              to={`/product/${item.productId}`}
                              className="hover:text-[#c8bfb0]"
                            >
                              {item.product.name}
                            </Link>
                          </h2>
                          <p className="mt-1 text-sm text-[#c8bfb0]">
                            {priceInfo.display}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(item.productId, item.size)}
                          aria-label={`Remove ${item.product.name}`}
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center text-[#a1a1a1] transition-colors hover:text-white"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#222222] pt-4">
                        {/* Size selector or editable size request */}
                        <div className="flex items-center gap-2.5 text-xs">
                          <span className="tracking-[0.14em] text-[#a1a1a1] uppercase">
                            Size:
                          </span>
                          {availableSizes.length > 0 ? (
                            <select
                              aria-label={`Size for ${item.product.name}`}
                              value={item.size}
                              onChange={(e) =>
                                updateItemSize(item.productId, item.size, e.target.value)
                              }
                              className="min-h-[44px] border border-[#2b2b2b] bg-[#080808] px-3 py-1.5 text-xs text-white focus:border-[#c8bfb0] focus:outline-none"
                            >
                              {availableSizes.map((s) => (
                                <option key={s.label} value={s.label}>
                                  {s.label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              aria-label={`Requested size for ${item.product.name}`}
                              value={item.size}
                              onChange={(e) =>
                                updateItemSize(item.productId, item.size, e.target.value)
                              }
                              placeholder="To be confirmed"
                              className="min-h-[44px] w-36 border border-[#2b2b2b] bg-[#080808] px-2.5 py-1.5 text-xs text-white placeholder-[#737373] focus:border-[#c8bfb0] focus:outline-none"
                            />
                          )}
                        </div>

                        {/* Quantity control */}
                        <div className="inline-flex items-center border border-[#2b2b2b] bg-[#080808]">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.productId, item.size, item.quantity - 1)
                            }
                            aria-label="Decrease quantity"
                            className="flex h-11 w-11 items-center justify-center text-[#a1a1a1] hover:text-white"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-9 text-center text-xs text-white">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.productId, item.size, item.quantity + 1)
                            }
                            aria-label="Increase quantity"
                            className="flex h-11 w-11 items-center justify-center text-[#a1a1a1] hover:text-white"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}

              <div className="pt-2">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 text-xs tracking-[0.2em] text-[#a1a1a1] uppercase transition-colors hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Continue Shopping</span>
                </Link>
              </div>
            </div>

            {/* Order Summary & WhatsApp Confirmation */}
            <aside className="lg:col-span-5 space-y-6">
              <div className="border border-[#222222] bg-[#141414] p-6 sm:p-7 space-y-5">
                <h2 className="border-b border-[#222222] pb-4 font-serif text-2xl text-white">
                  Order Summary
                </h2>

                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between text-[#a1a1a1]">
                    <span>Items</span>
                    <span className="text-white">{totalQuantity}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#a1a1a1]">
                    <span>Subtotal</span>
                    <span className="text-white">
                      {hasUnpricedItems && subtotal === 0
                        ? "To be confirmed"
                        : formatCurrencyAmount(subtotal, publicSettings)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#222222] pt-3 text-base font-medium text-white">
                    <span>Estimated Total</span>
                    <span>
                      {hasUnpricedItems && subtotal === 0
                        ? "Price on Enquiry"
                        : formatCurrencyAmount(subtotal, publicSettings)}
                    </span>
                  </div>
                </div>

                {hasUnpricedItems && (
                  <p className="border border-[#242424] bg-[#080808] p-3.5 text-xs leading-relaxed text-[#a1a1a1]">
                    Sample placeholder prices are present. Final pricing and stock availability are confirmed personally on WhatsApp — no fake checkout is performed.
                  </p>
                )}

                <WhatsAppButton
                  message={whatsappMessage}
                  label="Confirm Order via WhatsApp"
                />
              </div>

              <CheckoutPaymentNotice />
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
