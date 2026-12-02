/**
 * ZYVN Product Catalogue Data
 * --------------------------------------------------------------------------
 * Add, edit, or remove footwear products here.
 *
 * HOW TO UPDATE A PRODUCT:
 * 1. Set `price` to the actual numeric price (e.g., 4999) and set `isSamplePrice: false`.
 *    When `price` is 0, the site displays "Price on Enquiry" so placeholder
 *    values are never misrepresented as actual selling prices.
 * 2. Update `sizes` using objects `{ label: "UK 8", available: true }` (or strings
 *    if all listed sizes are available). Unavailable sizes (`available: false`)
 *    cannot be selected by customers.
 * 3. Place product images in `public/images/` and reference them as `/images/filename.jpeg`.
 */

export const PRODUCT_CATEGORIES = [
  "All Products",
  "Chelsea Boots",
  "Casual Sneakers",
  "Formal Shoes",
  "Casual Shoes",
];

export const products = [
  {
    id: "zyvn-001",
    name: "Black Chelsea Boots",
    category: "Chelsea Boots",
    price: 0, // Editable: replace 0 with actual numeric price
    samplePriceLabel: "Sample Placeholder — Price To Be Updated",
    isSamplePrice: true,
    images: ["/images/zyvn-boots.jpeg"],
    /**
     * Leave `sizes: []` until verified size inventory is ready.
     * Example once confirmed:
     * sizes: [
     *   { label: "UK 7", available: true },
     *   { label: "UK 8", available: true },
     *   { label: "UK 9", available: false },
     * ]
     */
    sizes: [],
    description: "", // Editable: add verified product description & specifications here
    available: true,
    featured: true,
    newArrival: true,
    imageAlt: "ZYVN Black Chelsea Boots on dark studio background",
  },
  {
    id: "zyvn-002",
    name: "Brown Casual Sneakers",
    category: "Casual Sneakers",
    price: 0, // Editable: replace 0 with actual numeric price
    samplePriceLabel: "Sample Placeholder — Price To Be Updated",
    isSamplePrice: true,
    images: ["/images/zyvn-sneakers.jpeg"],
    /**
     * Leave `sizes: []` until verified size inventory is ready.
     */
    sizes: [],
    description: "", // Editable: add verified product description & specifications here
    available: true,
    featured: true,
    newArrival: true,
    imageAlt: "ZYVN Brown Casual Sneakers on dark studio background",
  },
];
