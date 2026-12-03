import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { siteConfig } from "../config/siteConfig";
import { useStoreData } from "../context/StoreDataContext";
import { ProductImage } from "../components/ProductImage";
import { RevealOnScroll } from "../components/RevealOnScroll";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export function AboutPage() {
  useDocumentTitle(
    "About Us",
    "Discover the story and minimal dark aesthetic behind ZYVN footwear."
  );

  const { brandIntro } = siteConfig.homepage;
  const { products } = useStoreData();
  const heroBoot = products[0];

  return (
    <div className="bg-[#080808] py-10 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        {/* Top Editorial Split */}
        <div className="grid grid-cols-1 items-center gap-8 border-b border-[#1d1d1d] pb-12 sm:gap-12 sm:pb-16 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-[11px] tracking-[0.28em] text-[#C5C5C5] uppercase">
              About ZYVN
            </p>
            <h1 className="font-serif text-4xl font-normal leading-tight text-white sm:text-5xl">
              {brandIntro.heading}
            </h1>
            <p className="text-base leading-relaxed text-[#A1A1A1] sm:text-lg">
              {brandIntro.supportingText}
            </p>
            <p className="text-sm leading-relaxed text-[#A1A1A1]">
              Rooted in a restrained monochrome palette, ZYVN focuses on clean footwear silhouettes — from structured Chelsea boots to understated everyday sneakers — paired with direct personal service across our two physical retail locations.
            </p>
            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap sm:gap-4">
              <Link
                to="/shop"
                className="zyvn-btn inline-flex min-h-[44px] items-center justify-center gap-2.5 border border-white bg-white px-7 py-3.5 text-xs font-medium tracking-[0.2em] text-[#080808] uppercase hover:bg-[#E5E5E5]"
              >
                <span>Explore Collection</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/stores"
                className="zyvn-btn inline-flex min-h-[44px] items-center justify-center gap-2.5 border border-[#C5C5C5]/45 px-7 py-3.5 text-xs tracking-[0.2em] text-white uppercase hover:border-white hover:bg-white hover:text-[#080808]"
              >
                <span>Visit Our Stores</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="border border-[#1f1f1f] bg-[#141414]">
              <ProductImage
                src={heroBoot?.images?.[0] || "/images/zyvn-boots.jpeg"}
                alt={heroBoot?.imageAlt || "ZYVN Footwear"}
                aspectClass="aspect-[4/4.3]"
              />
            </div>
          </div>
        </div>

        {/* Brand Pillars */}
        <section className="pt-16">
          <RevealOnScroll>
            <h2 className="font-serif text-3xl text-white sm:text-4xl">
              Our Principles
            </h2>
          </RevealOnScroll>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {brandIntro.pillars.map((pillar, idx) => (
              <RevealOnScroll key={pillar.title} delay={idx * 90}>
                <div className="h-full border border-[#222222] bg-[#141414] p-7">
                  <span className="text-[11px] tracking-[0.24em] text-[#C5C5C5]">
                    0{idx + 1}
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
        </section>
      </div>
    </div>
  );
}
