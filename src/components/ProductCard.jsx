import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { ProductImage } from "./ProductImage";
import { formatProductPrice, normalizeSizes } from "../utils/formatters";

export function ProductCard({ product, variant = "dark" }) {
  const priceInfo = formatProductPrice(product);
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
          aspectClass="aspect-[4/4.5]"
          imgClassName="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035]"
        />

        <div className="absolute top-3 left-3 z-20 flex flex-wrap gap-2">
          {product.newArrival && (
            <span
              className={`border px-2.5 py-1 text-[10px] tracking-[0.2em] uppercase backdrop-blur-sm ${
                isLight
                  ? "border-white/30 bg-white/95 text-[#111111] font-medium"
                  : "border-[#C5C5C5]/30 bg-[#080808]/90 text-white"
              }`}
            >
              New Arrival
            </span>
          )}
          {product.isSamplePrice && (
            <span className="border border-[#2e2e2e] bg-[#141414]/90 px-2.5 py-1 text-[10px] tracking-[0.18em] text-[#C5C5C5] uppercase backdrop-blur-sm">
              Sample Data
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div>
          <p
            className={`text-[11px] tracking-[0.22em] uppercase ${
              isLight ? "text-[#5A5A5A]" : "text-[#A1A1A1]"
            }`}
          >
            {product.category}
          </p>
          <h3
            className={`mt-2 font-serif text-xl sm:text-2xl font-normal tracking-wide ${
              isLight ? "text-[#111111]" : "text-white"
            }`}
          >
            <Link
              to={`/product/${product.id}`}
              className={`transition-colors duration-200 ${
                isLight ? "hover:text-[#555555]" : "hover:text-[#C5C5C5]"
              }`}
            >
              {product.name}
            </Link>
          </h3>

          <div className="mt-3">
            <p
              className={`text-sm font-medium tracking-wide ${
                isLight ? "text-[#111111]" : "text-white"
              }`}
            >
              {priceInfo.display}
            </p>
            {priceInfo.note && (
              <p
                className={`mt-0.5 text-[11px] ${
                  isLight ? "text-[#666666]" : "text-[#A1A1A1]"
                }`}
              >
                {priceInfo.note}
              </p>
            )}
          </div>

          <div
            className={`mt-4 border-t pt-3 ${
              isLight ? "border-[#ECECEC]" : "border-[#222222]"
            }`}
          >
            <span
              className={`text-[11px] tracking-[0.16em] uppercase ${
                isLight ? "text-[#5A5A5A]" : "text-[#A1A1A1]"
              }`}
            >
              Available Sizes:{" "}
            </span>
            {availableSizes.length > 0 ? (
              <span
                className={`text-xs ${
                  isLight ? "text-[#111111]" : "text-white/90"
                }`}
              >
                {availableSizes.map((s) => s.label).join(", ")}
              </span>
            ) : (
              <span
                className={`text-xs ${
                  isLight ? "text-[#5A5A5A]" : "text-[#A1A1A1]"
                }`}
              >
                To be updated — confirm via WhatsApp
              </span>
            )}
          </div>
        </div>

        <Link
          to={`/product/${product.id}`}
          className={`zyvn-btn mt-6 inline-flex w-full items-center justify-between border px-4 py-3 text-xs tracking-[0.2em] uppercase ${
            isLight
              ? "border-[#111111] bg-[#111111] text-white hover:bg-[#2A2A2A] hover:border-[#2A2A2A]"
              : "border-[#C5C5C5]/40 bg-[#080808] text-white hover:border-white hover:bg-white hover:text-[#080808]"
          }`}
        >
          <span>View Product</span>
          <ArrowUpRight className="h-4 w-4 stroke-[1.5] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>
    </article>
  );
}
