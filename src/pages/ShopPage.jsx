import { useMemo, useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { PRODUCT_CATEGORIES, products } from "../data/products";
import { ProductCard } from "../components/ProductCard";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export function ShopPage() {
  useDocumentTitle(
    "Shop Footwear",
    "Browse the ZYVN footwear catalogue — Chelsea boots, casual sneakers, and upcoming releases."
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get("category");
  const validInitialCategory = PRODUCT_CATEGORIES.includes(initialCategory)
    ? initialCategory
    : "All Products";

  const [selectedCategory, setSelectedCategory] = useState(validInitialCategory);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("featured");

  useEffect(() => {
    const paramCat = searchParams.get("category");
    if (paramCat && PRODUCT_CATEGORIES.includes(paramCat)) {
      setSelectedCategory(paramCat);
    } else if (!paramCat) {
      setSelectedCategory("All Products");
    }
  }, [searchParams]);

  function handleCategoryChange(category) {
    setSelectedCategory(category);
    if (category === "All Products") {
      searchParams.delete("category");
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ category }, { replace: true });
    }
  }

  const categoryCounts = useMemo(() => {
    const counts = { "All Products": products.length };
    PRODUCT_CATEGORIES.forEach((cat) => {
      if (cat !== "All Products") {
        counts[cat] = products.filter((p) => p.category === cat).length;
      }
    });
    return counts;
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = products.filter((product) => {
      const matchesCat =
        selectedCategory === "All Products" || product.category === selectedCategory;
      const matchesSearch =
        !q ||
        product.name.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q) ||
        (product.description && product.description.toLowerCase().includes(q));
      return matchesCat && matchesSearch;
    });

    const sorted = [...list];
    if (sortBy === "price-asc") {
      sorted.sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (sortBy === "price-desc") {
      sorted.sort((a, b) => (b.price || 0) - (a.price || 0));
    } else if (sortBy === "name-asc") {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      sorted.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    }

    return sorted;
  }, [selectedCategory, searchQuery, sortBy]);

  return (
    <div className="bg-[#080808] py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        {/* Page Header */}
        <header className="border-b border-[#1e1e1e] pb-8">
          <p className="text-[11px] tracking-[0.28em] text-[#c8bfb0] uppercase">
            Footwear Catalogue
          </p>
          <div className="mt-2 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h1 className="font-serif text-4xl font-normal text-white sm:text-5xl">
              Shop Collection
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-[#a1a1a1]">
              Prices shown as placeholders until finalized. Select any silhouette to inspect sizing and enquire via WhatsApp.
            </p>
          </div>
        </header>

        {/* Controls: Category Filters, Search & Sort */}
        <div className="mt-8 space-y-6">
          {/* Categories */}
          <div className="flex flex-wrap gap-2.5" role="tablist" aria-label="Product Categories">
            {PRODUCT_CATEGORIES.map((category) => {
              const count = categoryCounts[category] ?? 0;
              const isActive = selectedCategory === category;
              const isEmpty = count === 0;

              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleCategoryChange(category)}
                  className={`inline-flex items-center gap-2 border px-4 py-2.5 text-xs tracking-[0.16em] uppercase transition-all duration-200 ${
                    isActive
                      ? "border-[#c8bfb0] bg-[#c8bfb0] text-[#080808] font-medium"
                      : isEmpty
                      ? "border-[#1f1f1f] bg-[#101010] text-[#707070] hover:border-[#2e2e2e] hover:text-[#a1a1a1]"
                      : "border-[#262626] bg-[#141414] text-white hover:border-[#c8bfb0]"
                  }`}
                >
                  <span>{category}</span>
                  <span
                    className={`text-[10px] ${
                      isActive ? "text-[#080808]/80" : "text-[#a1a1a1]"
                    }`}
                  >
                    {isEmpty ? "(Coming Soon)" : `(${count})`}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Sort Bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#a1a1a1]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search footwear..."
                aria-label="Search products"
                className="w-full border border-[#262626] bg-[#141414] py-2.5 pr-9 pl-10 text-sm text-white placeholder-[#737373] transition-colors focus:border-[#c8bfb0] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-[#a1a1a1] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-xs tracking-[0.16em] text-[#a1a1a1] uppercase">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <label htmlFor="shop-sort">Sort:</label>
              </div>
              <select
                id="shop-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="border border-[#262626] bg-[#141414] px-3.5 py-2.5 text-xs tracking-wide text-white focus:border-[#c8bfb0] focus:outline-none"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="name-asc">Name: A to Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Product Grid or Empty Category State */}
        <div className="mt-10">
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="border border-[#222222] bg-[#141414] px-6 py-16 text-center">
              <p className="text-[11px] tracking-[0.24em] text-[#c8bfb0] uppercase">
                {selectedCategory}
              </p>
              <h2 className="mt-2 font-serif text-2xl text-white">
                {categoryCounts[selectedCategory] === 0
                  ? "No products published in this category yet"
                  : "No matching footwear found"}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#a1a1a1]">
                {categoryCounts[selectedCategory] === 0
                  ? `${selectedCategory} is marked for upcoming ZYVN releases. View All Products to browse currently available footwear.`
                  : "Try clearing your search filter or switching back to All Products."}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  handleCategoryChange("All Products");
                }}
                className="mt-6 inline-flex items-center border border-[#c8bfb0] px-6 py-2.5 text-xs tracking-[0.2em] text-white uppercase transition-colors hover:bg-[#c8bfb0] hover:text-[#080808]"
              >
                View All Products
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
