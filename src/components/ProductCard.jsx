import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { ProductImage } from "./ProductImage";
import { formatProductPrice, normalizeSizes } from "../utils/formatters";

export function ProductCard({ product }) {
  const priceInfo = formatProductPrice(product);
  const sizes = normalizeSizes(product.sizes);
  const availableSizes = sizes.filter((s) => s.available);

  return (
    <article className="group flex flex-col border border-[#1f1f1f] bg-[#141414] transition-colors duration-500 hover:border-[#363636]">
      <Link
        to={`/product/${product.id}`}
        className="relative block overflow-hidden border-b border-[#1f1f1f] bg-[#080808]"
      >
        <ProductImage
          src={product.images?.[0]}
          alt={product.imageAlt || product.name}
          aspectClass="aspect-[4/4.5]"
          imgClassName="group-hover:scale-[1.04]"
        />

        <div className="absolute top-3 left-3 z-20 flex flex-wrap gap-2">
          {product.newArrival && (
            <span className="border border-[#2e2e2e] bg-[#080808]/90 px-2.5 py-1 text-[10px] tracking-[0.2em] text-[#c8bfb0] uppercase backdrop-blur-sm">
              New Arrival
            </span>
          )}
          {product.isSamplePrice && (
            <span className="border border-[#262626] bg-[#141414]/90 px-2.5 py-1 text-[10px] tracking-[0.18em] text-[#a1a1a1] uppercase backdrop-blur-sm">
              Sample Data
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div>
          <p className="text-[11px] tracking-[0.22em] text-[#a1a1a1] uppercase">
            {product.category}
          </p>
          <h3 className="mt-2 font-serif text-xl sm:text-2xl font-normal tracking-wide text-white">
            <Link
              to={`/product/${product.id}`}
              className="transition-colors duration-300 hover:text-[#c8bfb0]"
            >
              {product.name}
            </Link>
          </h3>

          <div className="mt-3">
            <p className="text-sm font-medium tracking-wide text-white">
              {priceInfo.display}
            </p>
            {priceInfo.note && (
              <p className="mt-0.5 text-[11px] text-[#a1a1a1]">{priceInfo.note}</p>
            )}
          </div>

          <div className="mt-4 border-t border-[#222222] pt-3">
            <span className="text-[11px] tracking-[0.16em] text-[#a1a1a1] uppercase">
              Available Sizes:{" "}
            </span>
            {availableSizes.length > 0 ? (
              <span className="text-xs text-white/90">
                {availableSizes.map((s) => s.label).join(", ")}
              </span>
            ) : (
              <span className="text-xs text-[#a1a1a1]">
                To be updated — confirm via WhatsApp
              </span>
            )}
          </div>
        </div>

        <Link
          to={`/product/${product.id}`}
          className="mt-6 inline-flex w-full items-center justify-between border border-[#2c2c2c] bg-[#080808] px-4 py-3 text-xs tracking-[0.2em] text-white uppercase transition-all duration-300 hover:border-[#c8bfb0] hover:bg-[#c8bfb0] hover:text-[#080808]"
        >
          <span>View Product</span>
          <ArrowUpRight className="h-4 w-4 stroke-[1.5]" />
        </Link>
      </div>
    </article>
  );
}
