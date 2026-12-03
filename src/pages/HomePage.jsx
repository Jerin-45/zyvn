import { Link } from "react-router-dom";
import { ArrowRight, MapPin, Clock, Phone, ExternalLink, Loader2 } from "lucide-react";
import { siteConfig } from "../config/siteConfig";
import { useStoreData } from "../context/StoreDataContext";
import { ProductImage } from "../components/ProductImage";
import { ProductCard } from "../components/ProductCard";
import { RevealOnScroll } from "../components/RevealOnScroll";
import { formatOfferDiscount } from "../utils/formatters";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export function HomePage() {
  useDocumentTitle(null, siteConfig.seo.defaultDescription);

  const {
    products,
    offers,
    stores,
    publicSettings,
    loadingProducts,
    loadingStores,
    isFirebaseConfigured,
  } = useStoreData();

  const { hero, brandIntro, offersBanner } = siteConfig.homepage;
  const featuredProducts = products.filter((p) => p.featured);
  const newArrivals = products.filter((p) => p.newArrival);

  const heroPrimary = featuredProducts[0] || products[0] || null;
  const heroSecondary = featuredProducts[1] || products[1] || null;

  const activeFeaturedOffer =
    offers.find((o) => o.featured) || offers[0] || null;

  return (
    <div>
      {/* A. HERO SECTION (DARK #080808) */}
      <section className="relative overflow-hidden border-b border-[#1c1c1c] bg-[#080808]">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-8 px-4 py-10 sm:gap-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-10 lg:px-10 lg:py-24">
          {/* Editorial Copy with Sequenced Entrance */}
          <div className="lg:col-span-6 space-y-5 sm:space-y-7">
            <div className="animate-zyvn-fade-up inline-flex items-center gap-3">
              <span className="h-[1px] w-8 bg-[#C5C5C5]" aria-hidden="true" />
              <span className="text-[11px] tracking-[0.28em] text-[#C5C5C5] uppercase">
                {hero.eyebrow}
              </span>
            </div>

            <h1 className="animate-zyvn-fade-up zyvn-delay-1 font-serif text-4xl leading-[1.06] font-normal tracking-tight text-white sm:text-5xl md:text-6xl lg:text-[4.25rem]">
              {hero.headline}
            </h1>

            <p className="animate-zyvn-fade-up zyvn-delay-2 max-w-lg text-sm leading-relaxed text-[#A1A1A1] sm:text-base md:text-lg">
              {hero.supportingText}
            </p>

            <div className="animate-zyvn-fade-up zyvn-delay-3 flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:gap-3.5 sm:pt-2">
              <Link
                to="/shop"
                className="zyvn-btn inline-flex min-h-[44px] items-center justify-center gap-3 border border-white bg-white px-7 py-3.5 text-xs font-medium tracking-[0.22em] text-[#080808] uppercase hover:border-[#E5E5E5] hover:bg-[#E5E5E5]"
              >
                <span>{hero.primaryCta}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/stores"
                className="zyvn-btn inline-flex min-h-[44px] items-center justify-center gap-3 border border-[#C5C5C5]/45 bg-transparent px-7 py-3.5 text-xs tracking-[0.22em] text-white uppercase hover:border-white hover:bg-white hover:text-[#080808]"
              >
                <span>{hero.secondaryCta}</span>
              </Link>
            </div>
          </div>

          {/* Campaign Imagery Showcase */}
          <div className="lg:col-span-6">
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <Link
                to={heroPrimary ? `/product/${heroPrimary.id}` : "/shop"}
                className="animate-zyvn-fade-in zyvn-delay-2 group relative border border-[#242424] bg-[#141414] transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#C5C5C5]/55 hover:shadow-[0_20px_40px_-15px_rgba(0,0,0,0.8)]"
              >
                <ProductImage
                  src={heroPrimary?.images?.[0] || "/images/zyvn-boots.jpeg"}
                  alt={heroPrimary?.imageAlt || heroPrimary?.name || "ZYVN Chelsea Boots"}
                  aspectClass="aspect-[4/5]"
                  sizes="(max-width: 1023px) 46vw, 24vw"
                  priority
                  imgClassName="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035]"
                />
                <div className="flex items-center justify-between gap-2 border-t border-[#1f1f1f] bg-[#0c0c0c] px-3 py-2.5 sm:px-4 sm:py-3">
                  <span className="truncate text-[10px] tracking-[0.14em] text-white uppercase sm:text-xs sm:tracking-[0.16em]">
                    {heroPrimary?.name || "Chelsea Boots"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#A1A1A1] transition-transform duration-200 group-hover:translate-x-1 group-hover:text-white" />
                </div>
              </Link>

              <Link
                to={heroSecondary ? `/product/${heroSecondary.id}` : "/shop"}
                className="animate-zyvn-fade-in zyvn-delay-3 group relative mt-4 border border-[#242424] bg-[#141414] transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#C5C5C5]/55 hover:shadow-[0_20px_40px_-15px_rgba(0,0,0,0.8)] sm:mt-8"
              >
                <ProductImage
                  src={heroSecondary?.images?.[0] || "/images/zyvn-sneakers.jpeg"}
                  alt={heroSecondary?.imageAlt || heroSecondary?.name || "ZYVN Casual Sneakers"}
                  aspectClass="aspect-[4/5]"
                  sizes="(max-width: 1023px) 46vw, 24vw"
                  priority
                  imgClassName="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035]"
                />
                <div className="flex items-center justify-between gap-2 border-t border-[#1f1f1f] bg-[#0c0c0c] px-3 py-2.5 sm:px-4 sm:py-3">
                  <span className="truncate text-[10px] tracking-[0.14em] text-white uppercase sm:text-xs sm:tracking-[0.16em]">
                    {heroSecondary?.name || "Casual Sneakers"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#A1A1A1] transition-transform duration-200 group-hover:translate-x-1 group-hover:text-white" />
                </div>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* B. FEATURED COLLECTION (WHITE/LIGHT-GREY SECTION #F5F5F5) */}
      <section className="border-b border-[#E2E2E2] bg-[#F5F5F5] py-12 text-[#111111] sm:py-20 lg:py-24">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <RevealOnScroll>
            <div className="flex flex-col justify-between gap-4 border-b border-[#DCDCDC] pb-6 sm:flex-row sm:items-end sm:pb-8">
              <div>
                <p className="text-[11px] tracking-[0.26em] text-[#555555] uppercase">
                  Curated Selection
                </p>
                <h2 className="mt-2 font-serif text-3xl font-normal text-[#111111] sm:text-4xl">
                  Featured Collection
                </h2>
              </div>
              <Link
                to="/shop"
                className="group inline-flex min-h-[44px] items-center gap-2 text-xs tracking-[0.2em] text-[#111111] uppercase transition-colors duration-200 hover:text-[#555555]"
              >
                <span>View Full Catalogue</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </RevealOnScroll>

          {loadingProducts ? (
            <div className="mt-12 flex flex-col items-center justify-center py-12 text-[#555555]">
              <Loader2 className="h-6 w-6 animate-spin text-[#111111]" />
              <p className="mt-3 text-xs tracking-[0.2em] uppercase">
                Loading Featured Footwear...
              </p>
            </div>
          ) : featuredProducts.length > 0 ? (
            <div className="mt-8 grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 sm:mt-10 sm:gap-6 md:grid-cols-3 xl:grid-cols-4 lg:gap-7">
              {featuredProducts.map((product, index) => (
                <RevealOnScroll key={product.id} delay={(index % 4) * 80}>
                  <ProductCard product={product} variant="light" />
                </RevealOnScroll>
              ))}
            </div>
          ) : (
            <div className="mt-10 border border-[#E0E0E0] bg-white px-6 py-14 text-center">
              <p className="font-serif text-2xl text-[#111111]">
                Featured footwear coming soon
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#555555]">
                {isFirebaseConfigured
                  ? "No featured products are published yet. Visit the Shop page or check back shortly."
                  : "Connect your Firebase configuration in .env.local and publish products from the ZYVN Admin Dashboard."}
              </p>
              <Link
                to="/shop"
                className="zyvn-btn mt-6 inline-flex items-center gap-2 border border-[#111111] bg-[#111111] px-6 py-3 text-xs tracking-[0.18em] text-white uppercase hover:bg-[#2A2A2A]"
              >
                <span>Browse Shop</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* C. BRAND INTRODUCTION (DARK CHARCOAL STORYTELLING #141414) */}
      <section className="border-b border-[#1b1b1b] bg-[#141414] py-12 text-white sm:py-20 lg:py-24">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <RevealOnScroll>
            <div className="mx-auto max-w-3xl text-center">
              <p className="text-[11px] tracking-[0.28em] text-[#C5C5C5] uppercase">
                {brandIntro.eyebrow}
              </p>
              <h2 className="mt-3 font-serif text-3xl font-normal tracking-wide text-white sm:text-5xl">
                {brandIntro.heading}
              </h2>
              <p className="mt-5 text-base leading-relaxed text-[#A1A1A1] sm:text-lg">
                {brandIntro.supportingText}
              </p>
            </div>
          </RevealOnScroll>

          <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
            {brandIntro.pillars.map((pillar, index) => (
              <RevealOnScroll key={pillar.title} delay={index * 90}>
                <div className="h-full border border-[#242424] bg-[#080808] p-7 transition-[transform,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C5C5C5]/40">
                  <span className="text-[11px] tracking-[0.25em] text-[#C5C5C5]">
                    0{index + 1}
                  </span>
                  <h3 className="mt-4 font-serif text-2xl text-white">
                    {pillar.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#A1A1A1]">
                    {pillar.description}
                  </p>
                </div>
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* D. NEW ARRIVALS (DARK #080808) */}
      <section className="border-b border-[#1b1b1b] bg-[#080808] py-12 text-white sm:py-20 lg:py-24">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <RevealOnScroll>
            <div className="flex flex-col justify-between gap-4 border-b border-[#1c1c1c] pb-6 sm:flex-row sm:items-end sm:pb-8">
              <div>
                <p className="text-[11px] tracking-[0.26em] text-[#C5C5C5] uppercase">
                  Latest Releases
                </p>
                <h2 className="mt-2 font-serif text-3xl font-normal text-white sm:text-4xl">
                  New Arrivals
                </h2>
              </div>
              <Link
                to="/shop"
                className="inline-flex min-h-[44px] items-center text-xs tracking-[0.2em] text-[#A1A1A1] uppercase transition-colors hover:text-white"
              >
                Explore All →
              </Link>
            </div>
          </RevealOnScroll>

          {loadingProducts ? (
            <div className="mt-12 flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-[#C5C5C5]" />
            </div>
          ) : newArrivals.length > 0 ? (
            <div className="mt-8 grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 sm:mt-10 sm:gap-6 md:grid-cols-3 xl:grid-cols-4 lg:gap-7">
              {newArrivals.slice(0, 4).map((product, index) => (
                <RevealOnScroll key={`arrival-${product.id}`} delay={(index % 4) * 80}>
                  <ProductCard product={product} variant="dark" />
                </RevealOnScroll>
              ))}
            </div>
          ) : (
            <div className="mt-10 border border-[#222222] bg-[#141414] px-6 py-14 text-center">
              <p className="font-serif text-2xl text-white">New arrivals updating soon</p>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#A1A1A1]">
                Published footwear releases appear here automatically in real time.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* E. OFFERS SECTION (LIVE FIRESTORE FEATURED OFFER OR EDITORIAL PREVIEW) */}
      <section className="border-b border-[#1b1b1b] bg-[#141414] py-12 text-white sm:py-20 lg:py-24">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <RevealOnScroll>
            <div className="relative overflow-hidden border border-[#2B2B2B] bg-[#080808] px-6 py-12 text-center sm:px-12 sm:py-16">
              {activeFeaturedOffer ? (
                <>
                  {activeFeaturedOffer.bannerImage && (
                    <div className="mx-auto mb-8 max-w-3xl overflow-hidden border border-[#262626]">
                      <img
                        src={activeFeaturedOffer.bannerImage}
                        alt={activeFeaturedOffer.title}
                        className="max-h-72 w-full object-cover"
                      />
                    </div>
                  )}
                  <p className="text-[11px] tracking-[0.3em] text-[#C5C5C5] uppercase">
                    {formatOfferDiscount(activeFeaturedOffer, publicSettings) ||
                      "LIVE OFFER"}
                  </p>
                  <h2 className="mt-3 font-serif text-3xl font-normal tracking-wide text-white sm:text-5xl">
                    {activeFeaturedOffer.title}
                  </h2>
                  {activeFeaturedOffer.description && (
                    <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#A1A1A1] sm:text-base">
                      {activeFeaturedOffer.description}
                    </p>
                  )}
                  {(activeFeaturedOffer.startDate || activeFeaturedOffer.expiryDate) && (
                    <p className="mt-4 text-xs tracking-[0.16em] text-[#C5C5C5] uppercase">
                      Valid {activeFeaturedOffer.startDate || "Now"} —{" "}
                      {activeFeaturedOffer.expiryDate || "Limited Time"}
                    </p>
                  )}
                  <div className="mt-8">
                    <Link
                      to="/offers"
                      className="zyvn-btn inline-flex items-center gap-3 border border-white bg-white px-8 py-3.5 text-xs font-medium tracking-[0.24em] text-[#080808] uppercase hover:border-[#E5E5E5] hover:bg-[#E5E5E5]"
                    >
                      <span>{offersBanner.ctaLabel}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-[11px] tracking-[0.3em] text-[#C5C5C5] uppercase">
                    {offersBanner.eyebrow}
                  </p>
                  <h2 className="mt-3 font-serif text-3xl font-normal tracking-wide text-white sm:text-5xl">
                    {offersBanner.heading}
                  </h2>
                  <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#A1A1A1] sm:text-base">
                    {offersBanner.supportingText}
                  </p>
                  <div className="mt-8">
                    <Link
                      to="/offers"
                      className="zyvn-btn inline-flex items-center gap-3 border border-white bg-white px-8 py-3.5 text-xs font-medium tracking-[0.24em] text-[#080808] uppercase hover:border-[#E5E5E5] hover:bg-[#E5E5E5]"
                    >
                      <span>{offersBanner.ctaLabel}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </>
              )}
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* F. OUR STORES (WHITE/LIGHT-GREY SECTION #F5F5F5) */}
      <section className="bg-[#F5F5F5] py-12 text-[#111111] sm:py-20 lg:py-24">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <RevealOnScroll>
            <div className="flex flex-col justify-between gap-4 border-b border-[#DCDCDC] pb-8 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] tracking-[0.26em] text-[#555555] uppercase">
                  Physical Retail
                </p>
                <h2 className="mt-2 font-serif text-3xl font-normal text-[#111111] sm:text-4xl">
                  Our Stores
                </h2>
              </div>
              <Link
                to="/stores"
                className="group inline-flex items-center gap-2 text-xs tracking-[0.2em] text-[#111111] uppercase transition-colors duration-200 hover:text-[#555555]"
              >
                <span>Explore Store Details</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </RevealOnScroll>

          {loadingStores ? (
            <div className="mt-12 flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-[#111111]" />
            </div>
          ) : stores.length > 0 ? (
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
              {stores.map((store, index) => (
                <RevealOnScroll key={store.id} delay={index * 100}>
                  <div className="flex h-full flex-col justify-between border border-[#E2E2E2] bg-white p-6 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.08)] transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#C5C5C5] hover:shadow-[0_18px_38px_-14px_rgba(0,0,0,0.16)] sm:p-8">
                    <div className="space-y-5">
                      <div className="flex items-start justify-between gap-4 border-b border-[#ECECEC] pb-4">
                        <div>
                          <span className="text-[10px] tracking-[0.24em] text-[#555555] uppercase">
                            Location 0{index + 1}
                          </span>
                          <h3 className="mt-1 font-serif text-2xl text-[#111111]">
                            {store.name}
                          </h3>
                        </div>
                      </div>

                      <div className="space-y-3 text-sm text-[#4A4A4A]">
                        <div className="flex items-start gap-3">
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#111111]" />
                          <span>{store.address || "Address to be updated"}</span>
                        </div>
                        <div className="flex items-start gap-3">
                          <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#111111]" />
                          <span>
                            {store.phone || "Contact number to be updated"}
                          </span>
                        </div>
                        <div className="flex items-start gap-3">
                          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#111111]" />
                          <span>{store.hours || "Opening hours to be updated"}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-7 border-t border-[#ECECEC] pt-4">
                      {store.mapsUrl ? (
                        <a
                          href={store.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="zyvn-btn inline-flex w-full items-center justify-center gap-2 border border-[#111111] bg-[#111111] px-5 py-3 text-xs tracking-[0.2em] text-white uppercase hover:border-[#2A2A2A] hover:bg-[#2A2A2A]"
                        >
                          <span>Google Maps Directions</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ) : (
                        <Link
                          to="/stores"
                          className="zyvn-btn inline-flex w-full items-center justify-center gap-2 border border-[#111111] bg-[#111111] px-5 py-3 text-xs tracking-[0.18em] text-white uppercase hover:border-[#2A2A2A] hover:bg-[#2A2A2A]"
                        >
                          <span>View Store Details</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                </RevealOnScroll>
              ))}
            </div>
          ) : (
            <div className="mt-10 border border-[#E0E0E0] bg-white px-6 py-14 text-center">
              <p className="font-serif text-2xl text-[#111111]">
                Store directory coming soon
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#555555]">
                Our two physical retail store addresses and hours can be configured via Store Management in the ZYVN Admin Dashboard.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
