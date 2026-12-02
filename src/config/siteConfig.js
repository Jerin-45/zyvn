/**
 * ZYVN Central Site Configuration
 * --------------------------------------------------------------------------
 * Edit this single file to update your WhatsApp business number, official logo,
 * social links, currency formatting, homepage editorial copy, and future
 * payment gateway settings.
 */

export const siteConfig = {
  brandName: "ZYVN",
  tagline: "Timeless Footwear — Designed For Every Step.",
  shortDescription:
    "A modern footwear house defined by dark minimalism, understated silhouettes, and everyday confidence across two physical retail destinations.",

  /**
   * LOGO CONFIGURATION
   * Currently uses the temporary text mark "ZYVN".
   * When your official logo is ready:
   * 1. Place the logo file in `public/images/` (e.g., `/images/zyvn-logo.svg` or `.png`).
   * 2. Set `type: "image"` and `imageUrl: "/images/zyvn-logo.svg"`.
   * The BrandLogo component will swap seamlessly without altering the layout.
   */
  logo: {
    type: "text", // "text" | "image"
    text: "ZYVN",
    imageUrl: "",
    alt: "ZYVN Official Logo",
  },

  /**
   * WHATSAPP BUSINESS ORDERING
   * Enter your WhatsApp number in international format WITHOUT '+' or spaces.
   * Example: "919876543210" or "447700900123"
   * Leave empty ("") if not configured yet — the UI will show a clear notice
   * instead of inventing a fake number.
   */
  whatsappNumber: "",

  /**
   * CONTACT & SOCIAL LINKS
   * Leave empty ("") until your official channels are ready.
   */
  contact: {
    email: "", // e.g., "concierge@zyvn.com"
    phone: "", // e.g., "+91 00000 00000"
    instagramUrl: "", // e.g., "https://instagram.com/zyvn"
    instagramHandle: "@zyvn", // Editable display handle
  },

  /**
   * CONTACT FORM BACKEND CONFIGURATION
   * Set `configured: true` and supply an endpoint (e.g., Formspree / Web3Forms / API)
   * when an email service is connected. While `configured: false`, the form
   * informs visitors clearly instead of simulating a fake submission.
   */
  contactForm: {
    configured: false,
    endpoint: "",
  },

  /**
   * CURRENCY SETTINGS
   * Used only when a product has a real price greater than 0 configured.
   */
  currency: {
    symbol: "₹",
    code: "INR",
    locale: "en-IN",
  },

  /**
   * PAYMENT GATEWAY ARCHITECTURE (FUTURE READY)
   * Currently uses WhatsApp confirmation (`checkoutMode: "whatsapp"`).
   * Do not enable online payments without verified server-side order & webhook verification.
   */
  payment: {
    checkoutMode: "whatsapp", // "whatsapp" | "online_gateway"
    onlinePaymentsEnabled: false,
    gatewayProvider: null, // Future options: "razorpay" | "stripe" | null
    publicKeyConfigured: false,
    statusMessage:
      "Orders are confirmed directly via WhatsApp. Online card & UPI payments are prepared for future integration.",
  },

  /**
   * EDITABLE HOMEPAGE CONTENT
   */
  homepage: {
    hero: {
      eyebrow: "ZYVN FOOTWEAR HOUSE",
      headline: "STEP INTO YOUR STYLE.",
      supportingText:
        "Discover timeless footwear designed for everyday confidence.",
      primaryCta: "Shop Collection",
      secondaryCta: "Explore Our Stores",
    },
    brandIntro: {
      eyebrow: "THE PHILOSOPHY",
      heading: "DESIGNED FOR EVERY STEP.",
      supportingText:
        "Explore footwear that brings together everyday comfort, modern style, and timeless design.",
      pillars: [
        {
          title: "Intentional Form",
          description:
            "Stripped-back silhouettes shaped to move effortlessly from morning commitments to evening occasions.",
        },
        {
          title: "Two Physical Houses",
          description:
            "Experience ZYVN footwear in person across our two retail stores with tailored sizing assistance.",
        },
        {
          title: "Direct Concierge",
          description:
            "Every enquiry and order is confirmed personally via WhatsApp to ensure accurate sizing and availability.",
        },
      ],
    },
    offersBanner: {
      eyebrow: "SEASONAL EDIT",
      heading: "THE ZYVN LAUNCH EDIT.",
      supportingText:
        "Discover our latest collection and opening offers.",
      ctaLabel: "EXPLORE OFFERS",
      disclaimer:
        "Preview banner — active promotional terms are published on our Offers page once finalized.",
    },
  },

  /**
   * SEO DEFAULTS
   */
  seo: {
    siteUrl: "https://example.com",
    defaultTitle: "ZYVN | Timeless Footwear — Designed For Every Step",
    defaultDescription:
      "Discover ZYVN — timeless footwear designed for everyday confidence. Explore Black Chelsea Boots, Brown Casual Sneakers, and our two retail stores.",
  },
};
