/**
 * ZYVN Promotional Offers Data
 * --------------------------------------------------------------------------
 * IMPORTANT:
 * Sample offers below have `active: false` so no unverified discount is
 * misrepresented as live. Set `active: true` and update real dates, discount
 * terms, and applicable product IDs when launching an official campaign.
 */

export const offers = [
  {
    id: "offer-launch-edit",
    title: "The ZYVN Launch Edit — Sample Preview",
    badge: "Sample Offer (Inactive)",
    active: false,
    discountDetails:
      "Placeholder discount details — actual promotional terms will be announced here prior to launch.",
    applicableProductIds: ["zyvn-001", "zyvn-002"],
    applicableNote: "All initial ZYVN footwear releases (sample preview)",
    startDate: "TBD (Sample Start Date)",
    expiryDate: "TBD (Sample Expiry Date)",
    terms: [
      "This is an inactive sample offer preview for layout and planning purposes.",
      "No discount is currently active until official offer terms and dates are published.",
      "Final applicability across ZYVN Store 1, Store 2, and WhatsApp enquiries will be confirmed at launch.",
    ],
  },
  {
    id: "offer-in-store-preview",
    title: "In-Store Styling & Fitting Privilege — Sample Preview",
    badge: "Sample Offer (Inactive)",
    active: false,
    discountDetails:
      "Placeholder privilege — opening store benefits to be updated once store launch dates are finalized.",
    applicableProductIds: ["zyvn-001"],
    applicableNote: "Chelsea Boots & select seasonal releases (sample preview)",
    startDate: "TBD (Sample Start Date)",
    expiryDate: "TBD (Sample Expiry Date)",
    terms: [
      "Inactive sample entry — provided so offers can be easily added, edited, or removed.",
      "Subject to official confirmation by ZYVN management prior to activation.",
    ],
  },
];
