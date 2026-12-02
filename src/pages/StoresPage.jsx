import { MapPin, Phone, Clock, ExternalLink, Building2 } from "lucide-react";
import { stores } from "../data/stores";
import { WhatsAppButton } from "../components/WhatsAppButton";
import { resolveAssetUrl } from "../utils/formatters";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export function StoresPage() {
  useDocumentTitle(
    "Our Stores",
    "Locate ZYVN physical retail stores, opening hours, directions, and WhatsApp store concierge."
  );

  return (
    <div className="bg-[#080808] py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        {/* Header */}
        <header className="border-b border-[#1e1e1e] pb-8">
          <p className="text-[11px] tracking-[0.28em] text-[#c8bfb0] uppercase">
            Store Locator
          </p>
          <div className="mt-2 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h1 className="font-serif text-4xl font-normal text-white sm:text-5xl">
              Our Physical Stores
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-[#a1a1a1]">
              Visit either of our two retail locations for personal sizing assistance. Store details below are editable in{" "}
              <code className="text-[#c8bfb0]">src/data/stores.js</code>.
            </p>
          </div>
        </header>

        {/* Store Cards */}
        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-2">
          {stores.map((store, index) => {
            const storeWhatsAppMessage = `Hello ZYVN, I would like to enquire about visiting ${store.name} and checking footwear availability.`;

            return (
              <article
                key={store.id}
                className="flex flex-col border border-[#222222] bg-[#141414]"
              >
                {/* Store Image / Placeholder */}
                <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[#222222] bg-[#0b0b0b]">
                  {store.image ? (
                    <img
                      src={resolveAssetUrl(store.image)}
                      alt={store.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
                      <div className="mb-3 flex h-12 w-12 items-center justify-center border border-[#282828] bg-[#141414] text-[#c8bfb0]">
                        <Building2 className="h-5 w-5 stroke-[1.35]" />
                      </div>
                      <span className="font-serif text-xl tracking-[0.26em] text-white uppercase">
                        {store.name}
                      </span>
                      <span className="mt-1.5 text-[11px] tracking-[0.16em] text-[#a1a1a1] uppercase">
                        Store Interior Photo Placeholder
                      </span>
                    </div>
                  )}

                  <span className="absolute top-4 left-4 border border-[#2c2c2c] bg-[#080808]/90 px-3 py-1 text-[10px] tracking-[0.22em] text-[#c8bfb0] uppercase backdrop-blur-sm">
                    Location 0{index + 1}
                  </span>
                </div>

                {/* Store Details */}
                <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
                  <div className="space-y-6">
                    <div>
                      <h2 className="font-serif text-3xl text-white">{store.name}</h2>
                      {store.tagline && (
                        <p className="mt-1 text-xs tracking-[0.14em] text-[#a1a1a1] uppercase">
                          {store.tagline}
                        </p>
                      )}
                    </div>

                    <dl className="space-y-4 border-t border-[#222222] pt-5 text-sm">
                      <div className="flex items-start gap-3.5">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#c8bfb0]" />
                        <div>
                          <dt className="text-[10px] tracking-[0.2em] text-[#a1a1a1] uppercase">
                            Address
                          </dt>
                          <dd className="mt-1 text-white/90">{store.address}</dd>
                        </div>
                      </div>

                      <div className="flex items-start gap-3.5">
                        <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#c8bfb0]" />
                        <div>
                          <dt className="text-[10px] tracking-[0.2em] text-[#a1a1a1] uppercase">
                            Phone Number
                          </dt>
                          <dd className="mt-1">
                            {store.phone ? (
                              <a
                                href={`tel:${store.phone.replace(/\s+/g, "")}`}
                                className="text-white transition-colors hover:text-[#c8bfb0]"
                              >
                                {store.phone}
                              </a>
                            ) : (
                              <span className="text-[#a1a1a1]">
                                Phone number placeholder — to be updated
                              </span>
                            )}
                          </dd>
                        </div>
                      </div>

                      <div className="flex items-start gap-3.5">
                        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#c8bfb0]" />
                        <div>
                          <dt className="text-[10px] tracking-[0.2em] text-[#a1a1a1] uppercase">
                            Opening Hours
                          </dt>
                          <dd className="mt-1 text-white/90">{store.hours}</dd>
                        </div>
                      </div>
                    </dl>
                  </div>

                  {/* Store Actions */}
                  <div className="mt-8 space-y-3 border-t border-[#222222] pt-6">
                    {store.mapsUrl ? (
                      <a
                        href={store.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-full items-center justify-center gap-2 border border-[#2f2f2f] bg-[#080808] px-6 py-3.5 text-xs tracking-[0.2em] text-white uppercase transition-colors hover:border-[#c8bfb0] hover:text-[#c8bfb0]"
                      >
                        <span>Google Maps Directions</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        className="inline-flex w-full cursor-not-allowed items-center justify-center gap-2 border border-[#242424] bg-[#0d0d0d] px-6 py-3.5 text-xs tracking-[0.18em] text-[#737373] uppercase"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        <span>Google Maps Directions (Link Pending)</span>
                      </button>
                    )}

                    <WhatsAppButton
                      message={storeWhatsAppMessage}
                      customNumber={store.whatsappNumber}
                      label={`WhatsApp ${store.name}`}
                      variant="outline"
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
