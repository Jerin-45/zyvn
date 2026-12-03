import { MapPin, Phone, Clock, ExternalLink, Building2, Loader2 } from "lucide-react";
import { useStoreData } from "../context/StoreDataContext";
import { WhatsAppButton } from "../components/WhatsAppButton";
import { RevealOnScroll } from "../components/RevealOnScroll";
import { resolveAssetUrl } from "../utils/formatters";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export function StoresPage() {
  useDocumentTitle(
    "Our Stores",
    "Locate ZYVN physical retail stores, opening hours, directions, and WhatsApp store concierge."
  );

  const { stores, loadingStores } = useStoreData();

  return (
    <div>
      {/* Dark Header */}
      <section className="border-b border-[#1e1e1e] bg-[#080808] py-10 text-white sm:py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <header className="animate-zyvn-fade-up">
            <p className="text-[11px] tracking-[0.28em] text-[#C5C5C5] uppercase">
              Store Locator
            </p>
            <div className="mt-2 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <h1 className="font-serif text-3xl font-normal text-white sm:text-4xl md:text-5xl">
                Our Physical Stores
              </h1>
              <p className="max-w-md text-sm leading-relaxed text-[#A1A1A1]">
                Visit either of our two physical retail locations for personal sizing assistance and direct store pickup.
              </p>
            </div>
          </header>
        </div>
      </section>

      {/* Light-Grey Store Cards Section (#F5F5F5) */}
      <section className="bg-[#F5F5F5] py-10 text-[#111111] sm:py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          {loadingStores ? (
            <div className="flex flex-col items-center justify-center py-20 text-[#555555]">
              <Loader2 className="h-7 w-7 animate-spin text-[#111111]" />
              <p className="mt-3 text-xs tracking-[0.2em] uppercase">
                Loading Store Directory...
              </p>
            </div>
          ) : stores.length === 0 ? (
            <div className="border border-[#E0E0E0] bg-white px-6 py-16 text-center">
              <p className="font-serif text-2xl text-[#111111]">
                Store directory pending setup
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#555555]">
                Store 1 and Store 2 addresses, opening hours, and Google Maps links can be added anytime via the ZYVN Admin Dashboard.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
              {stores.map((store, index) => {
                const storeWhatsAppMessage = `Hello ZYVN, I would like to enquire about visiting ${store.name} and checking footwear availability.`;

                return (
                  <RevealOnScroll key={store.id} delay={index * 100}>
                    <article className="flex h-full flex-col border border-[#E2E2E2] bg-white shadow-[0_6px_24px_-12px_rgba(0,0,0,0.08)] transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#C5C5C5] hover:shadow-[0_18px_38px_-14px_rgba(0,0,0,0.16)]">
                      {/* Store Image / Placeholder */}
                      <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[#EAEAEA] bg-[#0B0B0B]">
                        {store.image ? (
                          <img
                            src={resolveAssetUrl(store.image)}
                            alt={store.name}
                            className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
                            <div className="mb-3 flex h-12 w-12 items-center justify-center border border-[#282828] bg-[#141414] text-[#C5C5C5]">
                              <Building2 className="h-5 w-5 stroke-[1.35]" />
                            </div>
                            <span className="font-serif text-xl tracking-[0.26em] text-white uppercase">
                              {store.name}
                            </span>
                            <span className="mt-1.5 text-[11px] tracking-[0.16em] text-[#A1A1A1] uppercase">
                              ZYVN Retail Location
                            </span>
                          </div>
                        )}

                        <span className="absolute top-4 left-4 border border-white/25 bg-white/95 px-3 py-1 text-[10px] font-medium tracking-[0.22em] text-[#111111] uppercase backdrop-blur-sm">
                          Location 0{index + 1}
                        </span>
                      </div>

                      {/* Store Details */}
                      <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
                        <div className="space-y-6">
                          <div>
                            <h2 className="font-serif text-3xl text-[#111111]">
                              {store.name}
                            </h2>
                            {store.tagline && (
                              <p className="mt-1 text-xs tracking-[0.14em] text-[#555555] uppercase">
                                {store.tagline}
                              </p>
                            )}
                          </div>

                          <dl className="space-y-4 border-t border-[#ECECEC] pt-5 text-sm">
                            <div className="flex items-start gap-3.5">
                              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#111111]" />
                              <div>
                                <dt className="text-[10px] tracking-[0.2em] text-[#555555] uppercase">
                                  Address
                                </dt>
                                <dd className="mt-1 text-[#222222]">
                                  {store.address || "Address to be updated"}
                                </dd>
                              </div>
                            </div>

                            <div className="flex items-start gap-3.5">
                              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#111111]" />
                              <div>
                                <dt className="text-[10px] tracking-[0.2em] text-[#555555] uppercase">
                                  Phone Number
                                </dt>
                                <dd className="mt-1">
                                  {store.phone ? (
                                    <a
                                      href={`tel:${store.phone.replace(/\s+/g, "")}`}
                                      className="text-[#111111] transition-colors hover:text-[#555555]"
                                    >
                                      {store.phone}
                                    </a>
                                  ) : (
                                    <span className="text-[#555555]">
                                      Phone number to be updated
                                    </span>
                                  )}
                                </dd>
                              </div>
                            </div>

                            <div className="flex items-start gap-3.5">
                              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#111111]" />
                              <div>
                                <dt className="text-[10px] tracking-[0.2em] text-[#555555] uppercase">
                                  Opening Hours
                                </dt>
                                <dd className="mt-1 text-[#222222]">
                                  {store.hours || "Opening hours to be updated"}
                                </dd>
                              </div>
                            </div>
                          </dl>
                        </div>

                        {/* Store Actions */}
                        <div className="mt-8 space-y-3 border-t border-[#ECECEC] pt-6">
                          {store.mapsUrl ? (
                            <a
                              href={store.mapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="zyvn-btn inline-flex w-full items-center justify-center gap-2 border border-[#111111] bg-[#111111] px-6 py-3.5 text-xs tracking-[0.2em] text-white uppercase hover:border-[#2A2A2A] hover:bg-[#2A2A2A]"
                            >
                              <span>Google Maps Directions</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          ) : (
                            <button
                              type="button"
                              disabled
                              aria-disabled="true"
                              className="inline-flex w-full cursor-not-allowed items-center justify-center gap-2 border border-[#D4D4D4] bg-[#EFEFEF] px-6 py-3.5 text-xs tracking-[0.18em] text-[#666666] uppercase"
                            >
                              <MapPin className="h-3.5 w-3.5" />
                              <span>Google Maps Directions (Link Pending)</span>
                            </button>
                          )}

                          <WhatsAppButton
                            message={storeWhatsAppMessage}
                            customNumber={store.whatsappNumber}
                            label={`WhatsApp ${store.name}`}
                            variant="lightOutline"
                          />
                        </div>
                      </div>
                    </article>
                  </RevealOnScroll>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
