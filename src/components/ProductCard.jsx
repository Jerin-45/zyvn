import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { ProductImage } from "./ProductImage";
import { formatProductPrice, normalizeSizes } from "../utils/formatters";
import { useStoreData } from "../context/StoreDataContext";

export function ProductCard({ product, variant = "dark" }) {
  const { publicSettings } = useStoreData();
  const priceInfo = formatProductPrice(product, publicSettings);
  const sizes = normalizeSizes(product.sizes);
  const availableSizes = sizes.filter((s) => s.available);
  const isLight = variant === "light";

  return (
    <article
      className={`group flex h-full flex-col border transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 ${
        isLight
          ? "border-[#E2E2E2] bg-white shadow-[0_6px_24px_-12px_rgba(0,0,0,0.08)] hover:border-[#C5C5C5] hover:shadow-[0_18px_38px_-14px_rgba(0,0,0,0.16)]"
          : "border-[#1f1f1f] bg-[#141414] hover:border-[#3A3A3A] hover:shadow-[0_20px_40px_-15px_rgba(0,0,0,0.8)]"
      }`}
    >
      <Link
        to={`/product/${product.id}`}
        className={`relative block overflow-hidden border-b bg-[#080808] ${
          isLight ? "border-[#EAEAEA]" : "border-[#1f1f1f]"
        }`}
      >
        <ProductImage
          src={product.images?.[0]}
          alt={product.imageAlt || product.name}
          aspectClass="aspect-[4/4.4]"
          sizes="(max-width: 359px) 92vw, (max-width: 767px) 46vw, (max-width: 1279px) 31vw, 23vw"
          imgClassName="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035]"
        />

        <div className="absolute top-2.5 left-2.5 right-2.5 z-20 flex flex-wrap items-start justify-between gap-1.5 sm:top-3 sm:left-3 sm:right-3">
          {product.newArrival ? (
            <span
              className={`border px-2 py-0.5 text-[9px] tracking-[0.16em] uppercase backdrop-blur-sm sm:px-2.5 sm:py-1 sm:text-[10px] sm:tracking-[0.2em] ${
                isLight
                  ? "border-white/30 bg-white/95 font-medium text-[#111111]"
                  : "border-[#C5C5C5]/30 bg-[#080808]/90 text-white"
              }`}
            >
              New Arrival
            </span>
          ) : (
            <span />
          )}

          {priceInfo.discountPercent > 0 && (
            <span
              className={`border px-2 py-0.5 text-[9px] font-medium tracking-[0.14em] uppercase sm:px-2.5 sm:py-1 sm:text-[10px] ${
                isLight
                  ? "border-[#111111] bg-[#111111] text-white"
                  : "border-white bg-white text-[#080808]"
              }`}
            >
              {priceInfo.discountPercent}% OFF
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-5 lg:p-6">
        <div className="min-w-0">
          <p
            className={`truncate text-[10px] tracking-[0.18em] uppercase sm:text-[11px] sm:tracking-[0.22em] ${
              isLight ? "text-[#5A5A5A]" : "text-[#A1A1A1]"
            }`}
          >
            {product.category}
          </p>
          <h3
            className={`mt-1.5 font-serif text-lg leading-snug font-normal tracking-wide sm:mt-2 sm:text-xl lg:text-2xl ${
              isLight ? "text-[#111111]" : "text-white"
            }`}
          >
            <Link
              to={`/product/${product.id}`}
              className={`line-clamp-2 transition-colors duration-200 ${
                isLight ? "hover:text-[#555555]" : "hover:text-[#C5C5C5]"
              }`}
            >
              {product.name}
            </Link>
          </h3>

          <div className="mt-2.5 flex flex-wrap items-baseline gap-x-2 gap-y-1 sm:mt-3 sm:gap-2.5">
            <p
              className={`text-sm font-medium tracking-wide ${
                isLight ? "text-[#111111]" : "text-white"
              }`}
            >
              {priceInfo.display}
            </p>
            {priceInfo.originalDisplay && (
              <p
                className={`text-xs line-through ${
                  isLight ? "text-[#767676]" : "text-[#8A8A8A]"
                }`}
              >
                {priceInfo.originalDisplay}
              </p>
            )}
          </div>

          <div
            className={`mt-3 border-t pt-2.5 sm:mt-4 sm:pt-3 ${
              isLight ? "border-[#ECECEC]" : "border-[#222222]"
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-[10px] tracking-[0.14em] uppercase sm:text-[11px]">
              <span className={isLight ? "text-[#5A5A5A]" : "text-[#A1A1A1]"}>
                {sizes.length > 0
                  ? availableSizes.length > 0
                    ? `In Stock · ${availableSizes.length} size${availableSizes.length > 1 ? "s" : ""}`
                    : "Out of Stock"
                  : "Available"}
              </span>
            </div>
            {availableSizes.length > 0 ? (
              <p
                className={`mt-1 truncate text-xs ${
                  isLight ? "text-[#111111]" : "text-white/90"
                }`}
              >
                {availableSizes.map((s) => s.label).join(", ")}
              </p>
            ) : sizes.length === 0 ? (
              <p
                className={`mt-1 truncate text-xs ${
                  isLight ? "text-[#5A5A5A]" : "text-[#A1A1A1]"
                }`}
              >
                Size enquiry via WhatsApp
              </p>
            ) : null}
          </div>
        </div>

        <Link
          to={`/product/${product.id}`}
          className={`zyvn-btn mt-4 inline-flex min-h-[44px] w-full items-center justify-between border px-3.5 py-2.5 text-[11px] tracking-[0.16em] uppercase sm:mt-6 sm:px-4 sm:py-3 sm:text-xs sm:tracking-[0.2em] ${
            isLight
              ? "border-[#111111] bg-[#111111] text-white hover:border-[#2A2A2A] hover:bg-[#2A2A2A]"
              : "border-[#C5C5C5]/40 bg-[#080808] text-white hover:border-white hover:bg-white hover:text-[#080808]"
          }`}
        >
          <span>View Product</span>
          <ArrowUpRight className="h-4 w-4 shrink-0 stroke-[1.5] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>
    </article>
  );
}
