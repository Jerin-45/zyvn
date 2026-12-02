import { useEffect } from "react";
import { siteConfig } from "../config/siteConfig";

/**
 * Updates page title and meta description per route for clean SEO.
 */
export function useDocumentTitle(title, description) {
  useEffect(() => {
    document.title = title ? `${title} | ${siteConfig.brandName}` : siteConfig.seo.defaultTitle;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute("content", description || siteConfig.seo.defaultDescription);
    }
  }, [title, description]);
}
