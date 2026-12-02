import { Link } from "react-router-dom";
import { ArrowRight, MapPin, Clock, Phone, ExternalLink } from "lucide-react";
import { siteConfig } from "../config/siteConfig";
import { products } from "../data/products";
import { stores } from "../data/stores";
import { ProductImage } from "../components/ProductImage";
import { ProductCard } from "../components/ProductCard";
import { RevealOnScroll } from "../components/RevealOnScroll";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export function HomePage() {
  useDocumentTitle(null, siteConfig.seo.defaultDescription);

  const { hero, brandIntro, offersBanner } = siteConfig.homepage;
  const featuredProducts = products.filter((p) => p.featured);
  const newArrivals = products.filter((p) => p.newArrival);

  const bootsProduct = products.find((p) => p.id === "zyvn-001") || products[0];
  const sneakersProduct = products.find((p) => p.id === "zyvn-002") || products[1];

  return (
    <div>
      {/* A. HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[#1c1c1c] bg-[#080808]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:px-10 lg:py-24">
          {/* Editorial Copy */}
          <div className="animate-zyvn-fade-up lg:col-span-6 space-y-7">
            <div className="inline-flex items-center gap-3">
              <span className="h-[1px] w-8 bg-[#c8bfb0]" aria-hidden="true" />
              <span className="text-[11px] tracking-[0.3em] text-[#c8bfb0] uppercase">
                {hero.eyebrow}
              </span>
            </div>

            <h1 className="font-serif text-4xl leading-[1.06] font-normal tracking-tight text-white sm:text-6xl lg:text-[4.25rem]">
              {hero.headline}
            </h1>

            <p className="max-w-lg text-base leading-relaxed text-[#a1a1a1] sm:text-lg">
              {hero.supportingText}
            </p>

            <div className="flex flex-col gap-3.5 pt-2 sm:flex-row sm:items-center">
              <Link
                to="/shop"
                className="inline-flex items-center justify-center gap-3 border border-[#c8bfb0] bg-[#c8bfb0] px-7 py-3.5 text-xs font-medium tracking-[0.22em] text-[#080808] uppercase transition-all duration-300 hover:border-white hover:bg-white"
              >
                <span>{hero.primaryCta}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/stores"
                className="inline-flex items-center justify-center gap-3 border border-[#2f2f2f] bg-transparent px-7 py-3.5 text-xs tracking-[0.22em] text-white uppercase transition-all duration-300 hover:border-[#c8bfb0] hover:text-[#c8bfb0]"
              >
                <span>{hero.secondaryCta}</span>
              </Link>
            </div>
          </div>

          {/* Campaign Imagery Showcase */}
          <div className="animate-zyvn-fade-in lg:col-span-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {bootsProduct && (
                <Link
                  to={`/product/${bootsProduct.id}`}
                  className="group relative border border-[#1f1f1f] bg-[#141414] transition-colors duration-500 hover:border-[#3a3a3a]"
                >
                  <ProductImage
                    src={bootsProduct.images?.[0]}
                    alt={bootsProduct.imageAlt || bootsProduct.name}
                    aspectClass="aspect-[4/5]"
                    priority
                    imgClassName="group-hover:scale-[1.03]"
                  />
                  <div className="flex items-center justify-between border-t border-[#1f1f1f] bg-[#0c0c0c] px-4 py-3">
                    <span className="text-xs tracking-[0.16em] text-white uppercase">
                      {bootsProduct.name}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#a1a1a1] transition-transform duration-300 group-hover:translate-x-1 group-hover:text-[#c8bfb0]" />
                  </div>
                </Link>
              )}

              {sneakersProduct && (
                <Link
                  to={`/product/${sneakersProduct.id}`}
                  className="group relative border border-[#1f1f1f] bg-[#141414] transition-colors duration-500 hover:border-[#3a3a3a] sm:mt-8"
                >
                  <ProductImage
                    src={sneakersProduct.images?.[0]}
                    alt={sneakersProduct.imageAlt || sneakersProduct.name}
                    aspectClass="aspect-[4/5]"
                    priority
                    imgClassName="group-hover:scale-[1.03]"
                  />
                  <div className="flex items-center justify-between border-t border-[#1f1f1f] bg-[#0c0c0c] px-4 py-3">
                    <span className="text-xs tracking-[0.16em] text-white uppercase">
                      {sneakersProduct.name}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#a1a1a1] transition-transform duration-300 group-hover:translate-x-1 group-hover:text-[#c8bfb0]" />
                  </div>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* B. FEATURED COLLECTION */}
      <section className="border-b border-[#1b1b1b] bg-[#080808] py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <RevealOnScroll>
            <div className="flex flex-col justify-between gap-4 border-b border-[#1c1c1c] pb-8 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] tracking-[0.26em] text-[#c8bfb0] uppercase">
                  Curated Selection
                </p>
                <h2 className="mt-2 font-serif text-3xl font-normal text-white sm:text-4xl">
                  Featured Collection
                </h2>
              </div>
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 text-xs tracking-[0.2em] text-[#a1a1a1] uppercase transition-colors hover:text-white"
              >
                <span>View Full Catalogue</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </RevealOnScroll>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
            {featuredProducts.map((product, index) => (
              <RevealOnScroll key={product.id} delay={index * 100}>
                <ProductCard product={product} />
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* C. BRAND INTRODUCTION */}
      <section className="border-b border-[#1b1b1b] bg-[#141414] py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <RevealOnScroll>
            <div className="mx-auto max-w-3xl text-center">
              <p className="text-[11px] tracking-[0.28em] text-[#c8bfb0] uppercase">
                {brandIntro.eyebrow}
              </p>
              <h2 className="mt-3 font-serif text-3xl font-normal tracking-wide text-white sm:text-5xl">
                {brandIntro.heading}
              </h2>
              <p className="mt-5 text-base leading-relaxed text-[#a1a1a1] sm:text-lg">
                {brandIntro.supportingText}
              </p>
            </div>
          </RevealOnScroll>

          <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
            {brandIntro.pillars.map((pillar, index) => (
              <RevealOnScroll key={pillar.title} delay={index * 90}>
                <div className="h-full border border-[#242424] bg-[#080808] p-7 transition-colors duration-300 hover:border-[#363636]">
                  <span className="text-[11px] tracking-[0.25em] text-[#c8bfb0]">
                    0{index + 1}
                  </span>
                  <h3 className="mt-4 font-serif text-2xl text-white">
                    {pillar.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#a1a1a1]">
                    {pillar.description}
                  </p>
                </div>
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* D. NEW ARRIVALS */}
      <section className="border-b border-[#1b1b1b] bg-[#080808] py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <RevealOnScroll>
            <div className="flex flex-col justify-between gap-4 border-b border-[#1c1c1c] pb-8 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] tracking-[0.26em] text-[#c8bfb0] uppercase">
                  Latest Releases
                </p>
                <h2 className="mt-2 font-serif text-3xl font-normal text-white sm:text-4xl">
                  New Arrivals
                </h2>
              </div>
              <p className="text-xs tracking-wide text-[#a1a1a1]">
                Sample product previews — easily expandable via{" "}
                <code className="text-[#c8bfb0]">products.js</code>
              </p>
            </div>
          </RevealOnScroll>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
            {newArrivals.map((product, index) => (
              <RevealOnScroll key={`arrival-${product.id}`} delay={index * 100}>
                <ProductCard product={product} />
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* E. OFFERS SECTION */}
      <section className="border-b border-[#1b1b1b] bg-[#141414] py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <RevealOnScroll>
            <div className="relative overflow-hidden border border-[#282828] bg-[#080808] px-6 py-12 text-center sm:px-12 sm:py-16">
              <p className="text-[11px] tracking-[0.3em] text-[#c8bfb0] uppercase">
                {offersBanner.eyebrow}
              </p>
              <h2 className="mt-3 font-serif text-3xl font-normal tracking-wide text-white sm:text-5xl">
                {offersBanner.heading}
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#a1a1a1] sm:text-base">
                {offersBanner.supportingText}
              </p>

              <div className="mt-8">
                <Link
                  to="/offers"
                  className="inline-flex items-center gap-3 border border-[#c8bfb0] bg-transparent px-8 py-3.5 text-xs tracking-[0.24em] text-white uppercase transition-all duration-300 hover:bg-[#c8bfb0] hover:text-[#080808]"
                >
                  <span>{offersBanner.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <p className="mx-auto mt-6 max-w-lg text-[11px] text-[#a1a1a1]/80">
                {offersBanner.disclaimer}
              </p>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* F. OUR STORES */}
      <section className="bg-[#080808] py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <RevealOnScroll>
            <div className="flex flex-col justify-between gap-4 border-b border-[#1c1c1c] pb-8 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] tracking-[0.26em] text-[#c8bfb0] uppercase">
                  Physical Retail
                </p>
                <h2 className="mt-2 font-serif text-3xl font-normal text-white sm:text-4xl">
                  Our Stores
                </h2>
              </div>
              <Link
                to="/stores"
                className="inline-flex items-center gap-2 text-xs tracking-[0.2em] text-[#a1a1a1] uppercase transition-colors hover:text-white"
              >
                <span>Explore Store Details</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </RevealOnScroll>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
            {stores.map((store, index) => (
              <RevealOnScroll key={store.id} delay={index * 100}>
                <div className="flex h-full flex-col justify-between border border-[#222222] bg-[#141414] p-6 sm:p-8">
                  <div className="space-y-5">
                    <div className="flex items-start justify-between gap-4 border-b border-[#222222] pb-4">
                      <div>
                        <span className="text-[10px] tracking-[0.24em] text-[#c8bfb0] uppercase">
                          Location 0{index + 1}
                        </span>
                        <h3 className="mt-1 font-serif text-2xl text-white">
                          {store.name}
                        </h3>
                      </div>
                      {store.isPlaceholder && (
                        <span className="border border-[#2b2b2b] bg-[#080808] px-2.5 py-1 text-[10px] tracking-[0.16em] text-[#a1a1a1] uppercase">
                          Placeholder
                        </span>
                      )}
                    </div>

                    <div className="space-y-3 text-sm text-[#a1a1a1]">
                      <div className="flex items-start gap-3">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#c8bfb0]" />
                        <span>{store.address}</span>
                      </div>
                      <div className="flex items-start gap-3">
                        <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#c8bfb0]" />
                        <span>
                          {store.phone || "Contact number to be updated"}
                        </span>
                      </div>
                      <div className="flex items-start gap-3">
                        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#c8bfb0]" />
                        <span>{store.hours}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-7 pt-4 border-t border-[#222222]">
                    {store.mapsUrl ? (
                      <a
                        href={store.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-full items-center justify-center gap-2 border border-[#2e2e2e] bg-[#080808] px-5 py-3 text-xs tracking-[0.2em] text-white uppercase transition-colors hover:border-[#c8bfb0] hover:text-[#c8bfb0]"
                      >
                        <span>Google Maps Directions</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <Link
                        to="/stores"
                        className="inline-flex w-full items-center justify-center gap-2 border border-[#262626] bg-[#080808] px-5 py-3 text-xs tracking-[0.18em] text-[#a1a1a1] uppercase transition-colors hover:border-[#c8bfb0] hover:text-white"
                      >
                        <span>Google Maps Link Pending</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
