import { Link } from "react-router-dom";
import { Calendar, Info, Tag, ArrowUpRight } from "lucide-react";
import { offers } from "../data/offers";
import { products } from "../data/products";
import { siteConfig } from "../config/siteConfig";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export function OffersPage() {
  useDocumentTitle(
    "Offers",
    "Explore ZYVN seasonal edits and opening offer previews."
  );

  const { offersBanner } = siteConfig.homepage;

  return (
    <div className="bg-[#080808] py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        {/* Offer Banner */}
        <section className="border border-[#242424] bg-[#141414] px-6 py-12 text-center sm:px-12 sm:py-16">
          <p className="text-[11px] tracking-[0.28em] text-[#c8bfb0] uppercase">
            {offersBanner.eyebrow}
          </p>
          <h1 className="mt-3 font-serif text-4xl font-normal text-white sm:text-5xl">
            {offersBanner.heading}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#a1a1a1] sm:text-base">
            {offersBanner.supportingText}
          </p>

          <div className="mx-auto mt-7 inline-flex max-w-2xl items-start gap-3 border border-[#2a2a2a] bg-[#080808] px-5 py-3.5 text-left text-xs leading-relaxed text-[#a1a1a1]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#c8bfb0]" />
            <span>
              The offers listed below are <strong className="font-medium text-white">inactive sample entries</strong> for preview purposes. No discounts are currently live until official promotional dates and terms are confirmed in{" "}
              <code className="text-[#c8bfb0]">src/data/offers.js</code>.
            </span>
          </div>
        </section>

        {/* Offers List */}
        <section className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
          {offers.map((offer) => {
            const applicableProducts = products.filter((p) =>
              offer.applicableProductIds?.includes(p.id)
            );

            return (
              <article
                key={offer.id}
                className="flex flex-col justify-between border border-[#222222] bg-[#141414] p-6 sm:p-8"
              >
                <div className="space-y-5">
                  {/* Status Badge */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#222222] pb-4">
                    <span
                      className={`inline-flex items-center gap-1.5 border px-3 py-1 text-[10px] tracking-[0.2em] uppercase ${
                        offer.active
                          ? "border-[#c8bfb0] bg-[#c8bfb0] text-[#080808] font-medium"
                          : "border-[#2e2e2e] bg-[#080808] text-[#a1a1a1]"
                      }`}
                    >
                      <Tag className="h-3 w-3" />
                      <span>{offer.active ? "Active Offer" : offer.badge || "Inactive Sample"}</span>
                    </span>
                  </div>

                  <h2 className="font-serif text-2xl text-white sm:text-3xl">
                    {offer.title}
                  </h2>

                  <p className="text-sm leading-relaxed text-[#a1a1a1]">
                    {offer.discountDetails}
                  </p>

                  {/* Dates */}
                  <div className="grid grid-cols-1 gap-3 border border-[#222222] bg-[#080808] p-4 sm:grid-cols-2">
                    <div className="flex items-start gap-2.5 text-xs">
                      <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c8bfb0]" />
                      <div>
                        <span className="block tracking-[0.14em] text-[#a1a1a1] uppercase">
                          Start Date
                        </span>
                        <span className="mt-0.5 block text-white">{offer.startDate}</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5 text-xs">
                      <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c8bfb0]" />
                      <div>
                        <span className="block tracking-[0.14em] text-[#a1a1a1] uppercase">
                          Expiry Date
                        </span>
                        <span className="mt-0.5 block text-white">{offer.expiryDate}</span>
                      </div>
                    </div>
                  </div>

                  {/* Applicable Products */}
                  <div>
                    <h3 className="text-[11px] tracking-[0.2em] text-[#c8bfb0] uppercase">
                      Applicable Products
                    </h3>
                    <p className="mt-1 text-xs text-[#a1a1a1]">{offer.applicableNote}</p>
                    {applicableProducts.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {applicableProducts.map((product) => (
                          <Link
                            key={product.id}
                            to={`/product/${product.id}`}
                            className="inline-flex items-center gap-1.5 border border-[#2a2a2a] bg-[#080808] px-3 py-1.5 text-xs text-white transition-colors hover:border-[#c8bfb0] hover:text-[#c8bfb0]"
                          >
                            <span>{product.name}</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Terms */}
                  <div className="border-t border-[#222222] pt-4">
                    <h3 className="text-[11px] tracking-[0.2em] text-[#a1a1a1] uppercase">
                      Terms & Conditions
                    </h3>
                    <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[#a1a1a1]">
                      {offer.terms.map((term, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#c8bfb0]" />
                          <span>{term}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      </div>
    </div>
  );
}
