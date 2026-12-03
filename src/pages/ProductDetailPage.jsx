import { useMemo, useState, useEffect, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Minus,
  Plus,
  ShoppingBag,
  Loader2,
} from "lucide-react";
import { useStoreData } from "../context/StoreDataContext";
import { useCart } from "../context/CartContext";
import { getProductById } from "../services/productService";
import { ProductImage } from "../components/ProductImage";
import { ProductCard } from "../components/ProductCard";
import { WhatsAppButton } from "../components/WhatsAppButton";
import { formatProductPrice, normalizeSizes } from "../utils/formatters";
import { createProductEnquiryMessage } from "../utils/whatsapp";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export function ProductDetailPage() {
  const { id } = useParams();
  const { products, publicSettings, loadingProducts } = useStoreData();
  const { addItem } = useCart();

  const liveMatch = products.find((p) => p.id === id) || null;
  const [fetchedProduct, setFetchedProduct] = useState(null);
  const [fetchingSingle, setFetchingSingle] = useState(false);

  useEffect(() => {
    if (liveMatch || loadingProducts) return;
    let active = true;
    (async () => {
      try {
        setFetchingSingle(true);
        const docItem = await getProductById(id);
        if (active) {
          // Only expose published products publicly
          setFetchedProduct(docItem?.status === "published" ? docItem : null);
        }
      } catch {
        if (active) setFetchedProduct(null);
      } finally {
        if (active) setFetchingSingle(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id, liveMatch, loadingProducts]);

  const product = liveMatch || fetchedProduct;

  useDocumentTitle(
    product ? product.name : "Product Details",
    product
      ? `${product.name} — ${product.category} by ZYVN.`
      : "ZYVN footwear product details."
  );

  const sizes = useMemo(() => normalizeSizes(product?.sizes), [product]);
  const hasConfiguredSizes = sizes.length > 0;
  const availableSizes = sizes.filter((s) => s.available);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [sizeRequestNote, setSizeRequestNote] = useState("");
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const touchStartXRef = useRef(null);
  const inlineActionsRef = useRef(null);

  useEffect(() => {
    setActiveImageIndex(0);
    setSelectedSize("");
    setQuantity(1);
    setSizeRequestNote("");
    setAddedFeedback(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [id]);

  useEffect(() => {
    const target = inlineActionsRef.current;
    if (!target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyBar(!entry.isIntersecting);
      },
      { threshold: 0.15 }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [product?.id]);

  if (loadingProducts || fetchingSingle) {
    return (
      <div className="flex min-h-[55vh] flex-col items-center justify-center bg-[#080808] text-white">
        <Loader2 className="h-7 w-7 animate-spin text-[#C5C5C5]" />
        <p className="mt-3 text-xs tracking-[0.22em] text-[#A1A1A1] uppercase">
          Loading Product...
        </p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
        <p className="text-[11px] tracking-[0.26em] text-[#C5C5C5] uppercase">
          404 — Catalogue
        </p>
        <h1 className="mt-3 font-serif text-4xl text-white">Product Not Found</h1>
        <p className="mt-3 text-sm text-[#A1A1A1]">
          The footwear item you requested is unavailable, unpublished, or has been moved.
        </p>
        <Link
          to="/shop"
          className="zyvn-btn mt-8 inline-flex items-center gap-2 border border-white bg-white px-6 py-3 text-xs font-medium tracking-[0.2em] text-[#080808] uppercase hover:bg-[#E5E5E5]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Shop</span>
        </Link>
      </div>
    );
  }

  const priceInfo = formatProductPrice(product, publicSettings);
  const effectiveSize = hasConfiguredSizes ? selectedSize : sizeRequestNote.trim();
  const missingRequiredSize =
    hasConfiguredSizes && availableSizes.length > 0 && !selectedSize;

  const whatsappMessage = createProductEnquiryMessage(
    product,
    effectiveSize,
    publicSettings
  );
  const relatedProducts = products
    .filter((p) => p.id !== product.id)
    .slice(0, 3);
  const images = product.images?.length ? product.images : [""];

  function handleAddToBag() {
    if (!product.available || missingRequiredSize) return;
    addItem(product.id, effectiveSize, quantity);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 2000);
  }

  function handlePrevImage() {
    setActiveImageIndex((prev) => (prev - 1 + images.length) % images.length);
  }

  function handleNextImage() {
    setActiveImageIndex((prev) => (prev + 1) % images.length);
  }

  function handleGalleryTouchStart(e) {
    touchStartXRef.current = e.touches?.[0]?.clientX ?? null;
  }

  function handleGalleryTouchEnd(e) {
    if (touchStartXRef.current === null || images.length <= 1) return;
    const endX = e.changedTouches?.[0]?.clientX;
    if (typeof endX !== "number") return;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) < 40) return;
    if (delta < 0) {
      handleNextImage();
    } else {
      handlePrevImage();
    }
  }

  const purchaseDisabled =
    !product.available ||
    missingRequiredSize ||
    (hasConfiguredSizes && availableSizes.length === 0);

  return (
    <div className="bg-[#080808] py-8 sm:py-14 lg:py-16">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-2 text-xs text-[#A1A1A1] sm:mb-8"
        >
          <Link to="/shop" className="inline-flex min-h-[44px] items-center gap-2 transition-colors hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="tracking-[0.18em] uppercase">Shop</span>
          </Link>
          <span>/</span>
          <Link
            to={`/shop?category=${encodeURIComponent(product.category)}`}
            className="tracking-[0.14em] uppercase transition-colors hover:text-white"
          >
            {product.category}
          </Link>
          <span>/</span>
          <span className="truncate text-white">{product.name}</span>
        </nav>

        {/* Main Product Grid */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-14">
          {/* Left: Swipeable Product Gallery */}
          <div className="space-y-3 sm:space-y-4 lg:sticky lg:top-24 lg:col-span-7 lg:self-start">
            <div
              onTouchStart={handleGalleryTouchStart}
              onTouchEnd={handleGalleryTouchEnd}
              className="relative select-none border border-[#1f1f1f] bg-[#141414]"
            >
              <ProductImage
                src={images[activeImageIndex]}
                alt={product.imageAlt || product.name}
                aspectClass="aspect-[4/4.2]"
                sizes="(max-width: 1023px) 95vw, 55vw"
                priority
              />

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrevImage}
                    aria-label="Previous product image"
                    className="absolute top-1/2 left-2.5 z-20 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center border border-[#2d2d2d] bg-[#080808]/85 text-white backdrop-blur-sm transition-colors hover:border-white"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextImage}
                    aria-label="Next product image"
                    className="absolute top-1/2 right-2.5 z-20 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center border border-[#2d2d2d] bg-[#080808]/85 text-white backdrop-blur-sm transition-colors hover:border-white"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>

                  <div className="absolute right-3 bottom-3 z-20 flex items-center gap-1.5 border border-[#2b2b2b] bg-[#080808]/85 px-2.5 py-1 text-[10px] tracking-[0.16em] text-white uppercase backdrop-blur-sm">
                    <span>
                      {activeImageIndex + 1} / {images.length}
                    </span>
                  </div>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1 sm:grid sm:grid-cols-4 sm:gap-3 sm:overflow-visible sm:pb-0">
                {images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    aria-label={`View image ${idx + 1}`}
                    aria-pressed={activeImageIndex === idx}
                    className={`w-20 shrink-0 border bg-[#141414] transition-colors sm:w-auto ${
                      activeImageIndex === idx
                        ? "border-white"
                        : "border-[#222222] hover:border-[#555555]"
                    }`}
                  >
                    <ProductImage
                      src={img}
                      alt={`${product.name} view ${idx + 1}`}
                      aspectClass="aspect-square"
                      sizes="160px"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Product Info & Actions */}
          <div className="flex flex-col justify-start space-y-6 sm:space-y-7 lg:col-span-5">
            <div className="border-b border-[#1f1f1f] pb-6">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-[11px] tracking-[0.24em] text-[#C5C5C5] uppercase">
                  {product.category}
                </span>
                {product.newArrival && (
                  <span className="border border-[#2E2E2E] bg-[#141414] px-2 py-0.5 text-[10px] tracking-[0.16em] text-white uppercase">
                    New Arrival
                  </span>
                )}
                {priceInfo.discountPercent > 0 && (
                  <span className="border border-white bg-white px-2 py-0.5 text-[10px] font-medium tracking-[0.16em] text-[#080808] uppercase">
                    {priceInfo.discountPercent}% OFF
                  </span>
                )}
              </div>

              <h1 className="mt-3 font-serif text-3xl font-normal text-white sm:text-4xl">
                {product.name}
              </h1>

              <div className="mt-4 flex flex-wrap items-baseline gap-3">
                <p className="text-2xl font-medium tracking-wide text-white">
                  {priceInfo.display}
                </p>
                {priceInfo.originalDisplay && (
                  <p className="text-sm text-[#8A8A8A] line-through">
                    {priceInfo.originalDisplay}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs">
                <span
                  className={`inline-block h-2 w-2 rounded-full ${
                    product.available ? "bg-white" : "bg-[#666666]"
                  }`}
                />
                <span className="tracking-[0.14em] text-[#A1A1A1] uppercase">
                  Status:{" "}
                  <strong className="font-normal text-white">
                    {hasConfiguredSizes && availableSizes.length === 0
                      ? "Out of Stock"
                      : "Available"}
                  </strong>
                </span>
              </div>
            </div>

            {/* Description */}
            <div>
              <h2 className="text-[11px] tracking-[0.22em] text-[#A1A1A1] uppercase">
                Details
              </h2>
              {product.description ? (
                <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-white/85">
                  {product.description}
                </p>
              ) : (
                <p className="mt-2.5 text-sm leading-relaxed text-[#A1A1A1]">
                  Enquire via WhatsApp for detailed specifications, sizing guidance, and in-store availability.
                </p>
              )}
            </div>

            {/* Size Selection */}
            <div className="space-y-3 border-t border-[#1f1f1f] pt-6">
              <div className="flex items-center justify-between">
                <h2 className="text-[11px] tracking-[0.22em] text-[#A1A1A1] uppercase">
                  Select Size
                </h2>
                {hasConfiguredSizes && (
                  <span className="text-xs text-[#A1A1A1]">
                    {availableSizes.length} size(s) in stock
                  </span>
                )}
              </div>

              {hasConfiguredSizes ? (
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                  {sizes.map((sizeObj) => {
                    const isSelected = selectedSize === sizeObj.label;
                    return (
                      <button
                        key={sizeObj.label}
                        type="button"
                        disabled={!sizeObj.available}
                        onClick={() => sizeObj.available && setSelectedSize(sizeObj.label)}
                        aria-disabled={!sizeObj.available}
                        className={`zyvn-btn min-h-[44px] border px-2 py-2.5 text-xs tracking-wider uppercase ${
                          !sizeObj.available
                            ? "cursor-not-allowed border-[#1e1e1e] bg-[#0d0d0d] text-[#555555] line-through"
                            : isSelected
                            ? "border-white bg-white font-medium text-[#080808]"
                            : "border-[#2a2a2a] bg-[#141414] text-white hover:border-[#C5C5C5]"
                        }`}
                      >
                        {sizeObj.label}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3 border border-[#242424] bg-[#141414] p-4">
                  <div className="flex items-start gap-2.5 text-xs leading-relaxed text-[#A1A1A1]">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#C5C5C5]" />
                    <span>
                      Size availability is confirmed directly via WhatsApp. Enter your preferred size below (optional).
                    </span>
                  </div>
                  <input
                    id="requested-size"
                    type="text"
                    value={sizeRequestNote}
                    onChange={(e) => setSizeRequestNote(e.target.value)}
                    placeholder="Optional: Preferred size (e.g., UK 9 / EU 43)"
                    className="min-h-[44px] w-full border border-[#2b2b2b] bg-[#080808] px-3.5 py-2.5 text-xs text-white placeholder-[#737373] focus:border-[#C5C5C5] focus:outline-none"
                  />
                </div>
              )}

              {missingRequiredSize && (
                <p className="text-xs text-[#C5C5C5]">
                  Please select an available size above to continue.
                </p>
              )}
            </div>

            {/* Touch-Friendly Quantity Selector */}
            <div className="flex items-center justify-between border-t border-[#1f1f1f] pt-5">
              <span className="text-[11px] tracking-[0.22em] text-[#A1A1A1] uppercase">
                Quantity
              </span>
              <div className="inline-flex items-center border border-[#2a2a2a] bg-[#141414]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="inline-flex h-11 w-11 items-center justify-center text-[#A1A1A1] transition-colors hover:text-white"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center text-sm font-medium text-white">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  aria-label="Increase quantity"
                  className="inline-flex h-11 w-11 items-center justify-center text-[#A1A1A1] transition-colors hover:text-white"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Primary Actions: Order Through WhatsApp + Add to Bag */}
            <div ref={inlineActionsRef} className="space-y-3 pt-1">
              <WhatsAppButton
                message={whatsappMessage}
                label="Order Through WhatsApp"
                disabledReason={
                  missingRequiredSize
                    ? "Please select an available shoe size before ordering on WhatsApp."
                    : hasConfiguredSizes && availableSizes.length === 0
                    ? "All listed sizes are currently out of stock."
                    : ""
                }
              />

              <button
                type="button"
                onClick={handleAddToBag}
                disabled={purchaseDisabled}
                className={`zyvn-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2.5 border px-6 py-3.5 text-xs tracking-[0.2em] uppercase ${
                  purchaseDisabled
                    ? "cursor-not-allowed border-[#222222] bg-[#141414] text-[#666666]"
                    : "border-[#C5C5C5]/45 bg-[#141414] text-white hover:border-white hover:bg-white hover:text-[#080808]"
                }`}
              >
                {addedFeedback ? (
                  <>
                    <Check className="h-4 w-4 text-current" />
                    <span>Added to Shopping Bag</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4 stroke-[1.5]" />
                    <span>Add to Shopping Bag</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 border-t border-[#1e1e1e] pt-12 sm:mt-20 sm:pt-14">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[11px] tracking-[0.26em] text-[#C5C5C5] uppercase">
                  Explore More
                </p>
                <h2 className="mt-2 font-serif text-3xl text-white">
                  Related Footwear
                </h2>
              </div>
              <Link
                to="/shop"
                className="inline-flex min-h-[44px] items-center text-xs tracking-[0.18em] text-[#A1A1A1] uppercase hover:text-white"
              >
                View All →
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {relatedProducts.map((item) => (
                <ProductCard key={item.id} product={item} variant="dark" />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile Sticky Purchase Bar (Docked cleanly above Bottom Nav when inline CTAs scroll away) */}
      {showStickyBar && (
        <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 border-t border-[#222222] bg-[#080808]/95 px-3 py-2.5 backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-lg items-center gap-2">
            <div className="min-w-0 flex-1 pr-1">
              <p className="truncate font-serif text-sm text-white">{product.name}</p>
              <p className="text-xs text-[#C5C5C5]">{priceInfo.display}</p>
            </div>
            <button
              type="button"
              onClick={handleAddToBag}
              disabled={purchaseDisabled}
              className={`zyvn-btn inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 border px-3.5 py-2 text-[11px] tracking-[0.14em] uppercase ${
                purchaseDisabled
                  ? "cursor-not-allowed border-[#222222] bg-[#141414] text-[#666666]"
                  : "border-white bg-white font-medium text-[#080808]"
              }`}
            >
              {addedFeedback ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>{missingRequiredSize ? "Pick Size" : "Add to Bag"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
