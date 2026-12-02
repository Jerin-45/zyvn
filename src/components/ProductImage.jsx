import { useState } from "react";
import { ImageOff } from "lucide-react";
import { resolveAssetUrl } from "../utils/formatters";

/**
 * Reusable Product Image Frame
 * --------------------------------------------------------------------------
 * Uses `object-contain` on a deep-black studio ground so dark-background
 * footwear photography never distorts or clashes with the layout.
 */
export function ProductImage({
  src,
  alt,
  aspectClass = "aspect-[4/5]",
  className = "",
  imgClassName = "",
  loading = "lazy",
  priority = false,
}) {
  const [failed, setFailed] = useState(false);

  const resolvedSrc = resolveAssetUrl(src);
  const fileName = src ? src.split("/").pop() : "image";

  return (
    <div
      className={`relative overflow-hidden bg-[#080808] ${aspectClass} flex items-center justify-center ${className}`}
    >
      {/* Subtle radial studio vignette */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.03)_0%,rgba(8,8,8,0.95)_78%)]"
        aria-hidden="true"
      />

      {resolvedSrc && !failed ? (
        <img
          src={resolvedSrc}
          alt={alt || "ZYVN Footwear"}
          loading={priority ? "eager" : loading}
          decoding="async"
          onError={() => setFailed(true)}
          className={`relative z-10 h-full w-full object-contain p-3 sm:p-5 transition-transform duration-700 ease-out ${imgClassName}`}
        />
      ) : (
        <div className="relative z-10 flex flex-col items-center justify-center px-6 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center border border-[#262626] bg-[#141414] text-[#a1a1a1]">
            <ImageOff className="h-5 w-5 stroke-[1.25]" />
          </div>
          <span className="font-serif text-lg tracking-[0.3em] text-white/80 uppercase">
            ZYVN
          </span>
          <p className="mt-2 max-w-[220px] text-[11px] leading-relaxed tracking-wider text-[#a1a1a1] uppercase">
            Add photo at <span className="text-[#c8bfb0]">public/images/{fileName}</span>
          </p>
        </div>
      )}
    </div>
  );
}
