import { siteConfig } from "../config/siteConfig";
import { resolveAssetUrl } from "../utils/formatters";

/**
 * Reusable ZYVN Brand Logo
 * --------------------------------------------------------------------------
 * Renders the temporary "ZYVN" typographic wordmark or swaps cleanly to an
 * uploaded SVG/image logo when `siteConfig.logo.type === "image"`.
 */
export function BrandLogo({ className = "", size = "md", tone = "light" }) {
  const { logo } = siteConfig;

  const sizeClasses = {
    sm: "text-lg tracking-[0.28em]",
    md: "text-xl sm:text-2xl tracking-[0.32em]",
    lg: "text-3xl sm:text-4xl tracking-[0.36em]",
  };

  const imgHeights = {
    sm: "h-6",
    md: "h-7 sm:h-8",
    lg: "h-10 sm:h-12",
  };

  if (logo.type === "image" && logo.imageUrl) {
    return (
      <span className={`inline-flex items-center select-none ${className}`}>
        <img
          src={resolveAssetUrl(logo.imageUrl)}
          alt={logo.alt || "ZYVN"}
          className={`${imgHeights[size] || imgHeights.md} w-auto object-contain`}
        />
      </span>
    );
  }

  const toneClass = tone === "dark" ? "text-[#111111]" : "text-white";

  return (
    <span
      className={`inline-flex items-center font-serif font-medium uppercase ${toneClass} select-none transition-opacity duration-300 hover:opacity-80 ${
        sizeClasses[size] || sizeClasses.md
      } ${className}`}
      aria-label="ZYVN"
    >
      {logo.text || "ZYVN"}
    </span>
  );
}
