import { Link } from "react-router-dom";
import { Calendar, Tag, ArrowUpRight, Loader2 } from "lucide-react";
import { useStoreData } from "../context/StoreDataContext";
import { siteConfig } from "../config/siteConfig";
import { formatOfferDiscount } from "../utils/formatters";
import { RevealOnScroll } from "../components/RevealOnScroll";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export function OffersPage() {
  useDocumentTitle(
    "Offers",
    "Explore live promotional offers from ZYVN footwear."
  );

  const { offers, products, publicSettings, loadingOffers } = useStoreData();
  const { offersBanner } = siteConfig.homepage;

  return (
    <div className="bg-[#080808] py-10 sm:py-16">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        {/* Offer Banner */}
        <section className="animate-zyvn-fade-up border border-[#242424] bg-[#141414] px-5 py-10 text-center sm:px-12 sm:py-16">
          <p className="text-[11px] tracking-[0.28em] text-[#C5C5C5] uppercase">
            {offersBanner.eyebrow}
          </p>
          <h1 className="mt-3 font-serif text-3xl font-normal text-white sm:text-4xl md:text-5xl">
            {offersBanner.heading}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#A1A1A1] sm:text-base">
            {offersBanner.supportingText}
          </p>
        </section>

        {/* Live Active Offers List */}
        {loadingOffers ? (
          <div className="mt-16 flex flex-col items-center justify-center py-12 text-[#A1A1A1]">
            <Loader2 className="h-7 w-7 animate-spin text-white" />
            <p className="mt-3 text-xs tracking-[0.2em] uppercase">
              Loading Active Offers...
            </p>
          </div>
        ) : offers.length === 0 ? (
          <div className="mt-12 border border-[#222222] bg-[#141414] px-6 py-16 text-center">
            <p className="font-serif text-3xl text-white">
              No active offers at the moment
            </p>
            <p className="mx-auto mt-3 max-w-md text-sm text-[#A1A1A1]">
              New seasonal privileges and promotional offers published by ZYVN will appear here automatically.
            </p>
            <Link
              to="/shop"
              className="zyvn-btn mt-8 inline-flex items-center gap-2 border border-white bg-white px-7 py-3 text-xs font-medium tracking-[0.2em] text-[#080808] uppercase hover:bg-[#E5E5E5]"
            >
              <span>Shop Collection</span>
            </Link>
          </div>
        ) : (
          <section className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
            {offers.map((offer, index) => {
              const applicableProducts =
                offer.applicableProductIds?.length > 0
                  ? products.filter((p) => offer.applicableProductIds.includes(p.id))
                  : [];
              const discountText = formatOfferDiscount(offer, publicSettings);

              return (
                <RevealOnScroll key={offer.id} delay={index * 100}>
                  <article className="flex h-full flex-col justify-between border border-[#242424] bg-[#141414] p-6 sm:p-8">
                    <div className="space-y-5">
                      {offer.bannerImage && (
                        <div className="overflow-hidden border border-[#262626] bg-[#080808]">
                          <img
                            src={offer.bannerImage}
                            alt={offer.title}
                            className="aspect-[16/8] w-full object-cover"
                          />
                        </div>
                      )}

                      {/* Status & Discount Badge */}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#222222] pb-4">
                        <span className="inline-flex items-center gap-1.5 border border-white bg-white px-3 py-1 text-[10px] font-medium tracking-[0.2em] text-[#080808] uppercase">
                          <Tag className="h-3 w-3" />
                          <span>Active Offer</span>
                        </span>
                        {discountText && (
                          <span className="border border-[#C5C5C5]/40 px-3 py-1 text-xs font-medium tracking-[0.16em] text-white uppercase">
                            {discountText}
                          </span>
                        )}
                      </div>

                      <h2 className="font-serif text-2xl text-white sm:text-3xl">
                        {offer.title}
                      </h2>

                      {offer.description && (
                        <p className="text-sm leading-relaxed text-[#A1A1A1]">
                          {offer.description}
                        </p>
                      )}

                      {/* Validity Dates */}
                      {(offer.startDate || offer.expiryDate) && (
                        <div className="grid grid-cols-1 gap-3 border border-[#222222] bg-[#080808] p-4 sm:grid-cols-2">
                          <div className="flex items-start gap-2.5 text-xs">
                            <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C5C5C5]" />
                            <div>
                              <span className="block tracking-[0.14em] text-[#A1A1A1] uppercase">
                                Start Date
                              </span>
                              <span className="mt-0.5 block text-white">
                                {offer.startDate || "Active Now"}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-start gap-2.5 text-xs">
                            <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C5C5C5]" />
                            <div>
                              <span className="block tracking-[0.14em] text-[#A1A1A1] uppercase">
                                Expiry Date
                              </span>
                              <span className="mt-0.5 block text-white">
                                {offer.expiryDate || "Limited Time"}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Applicable Products */}
                      <div>
                        <h3 className="text-[11px] tracking-[0.2em] text-[#C5C5C5] uppercase">
                          Applicable Products
                        </h3>
                        {applicableProducts.length > 0 ? (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {applicableProducts.map((product) => (
                              <Link
                                key={product.id}
                                to={`/product/${product.id}`}
                                className="inline-flex items-center gap-1.5 border border-[#2a2a2a] bg-[#080808] px-3 py-1.5 text-xs text-white transition-colors hover:border-white"
                              >
                                <span>{product.name}</span>
                                <ArrowUpRight className="h-3 w-3" />
                              </Link>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-1.5 text-xs text-[#A1A1A1]">
                            Applicable across our ZYVN footwear collection.{" "}
                            <Link to="/shop" className="text-white underline">
                              Browse Shop
                            </Link>
                          </p>
                        )}
                      </div>

                      {/* Terms */}
                      {offer.terms?.length > 0 && (
                        <div className="border-t border-[#222222] pt-4">
                          <h3 className="text-[11px] tracking-[0.2em] text-[#A1A1A1] uppercase">
                            Terms & Conditions
                          </h3>
                          <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[#A1A1A1]">
                            {offer.terms.map((term, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#C5C5C5]" />
                                <span>{term}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </article>
                </RevealOnScroll>
              );
            })}
          </section>
        )}
      </div>
    </div>
  );
}
