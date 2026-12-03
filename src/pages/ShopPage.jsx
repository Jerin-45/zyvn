import { useMemo, useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X, Loader2 } from "lucide-react";
import { useStoreData } from "../context/StoreDataContext";
import { ProductCard } from "../components/ProductCard";
import { RevealOnScroll } from "../components/RevealOnScroll";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export function ShopPage() {
  useDocumentTitle(
    "Shop Footwear",
    "Browse the ZYVN footwear catalogue — Chelsea boots, casual sneakers, and seasonal releases."
  );

  const {
    products,
    categoryNames,
    loadingProducts,
    isFirebaseConfigured,
    dataError,
  } = useStoreData();

  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get("category");

  const [selectedCategory, setSelectedCategory] = useState(
    initialCategory || "All Products"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("featured");

  useEffect(() => {
    const paramCat = searchParams.get("category");
    if (paramCat && categoryNames.includes(paramCat)) {
      setSelectedCategory(paramCat);
    } else if (!paramCat) {
      setSelectedCategory("All Products");
    }
  }, [searchParams, categoryNames]);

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
    categoryNames.forEach((cat) => {
      if (cat !== "All Products") {
        counts[cat] = products.filter((p) => p.category === cat).length;
      }
    });
    return counts;
  }, [products, categoryNames]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = products.filter((product) => {
      const matchesCat =
        selectedCategory === "All Products" ||
        product.category === selectedCategory;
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
  }, [products, selectedCategory, searchQuery, sortBy]);

  return (
    <div>
      {/* Dark Header & Controls Band */}
      <section className="overflow-x-clip border-b border-[#1e1e1e] bg-[#080808] py-10 text-white sm:py-14 lg:py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <header className="animate-zyvn-fade-up border-b border-[#1e1e1e] pb-6 sm:pb-8">
            <p className="text-[11px] tracking-[0.28em] text-[#C5C5C5] uppercase">
              Footwear Catalogue
            </p>
            <div className="mt-2 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <h1 className="font-serif text-3xl font-normal text-white sm:text-4xl md:text-5xl">
                Shop Collection
              </h1>
              <p className="max-w-md text-sm leading-relaxed text-[#A1A1A1]">
                Select any silhouette to inspect live available sizes and place an enquiry directly via WhatsApp.
              </p>
            </div>
          </header>

          {/* Controls: Category Filters, Search & Sort */}
          <div className="mt-6 space-y-5 sm:mt-8 sm:space-y-6">
            <div
              className="no-scrollbar flex w-full max-w-full gap-2 overflow-x-auto overscroll-x-contain pb-1 sm:flex-wrap sm:gap-2.5 sm:overflow-visible sm:pb-0"
              role="tablist"
              aria-label="Product Categories"
            >
              {categoryNames.map((category) => {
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
                    className={`zyvn-btn inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap border px-4 py-2.5 text-xs tracking-[0.16em] uppercase ${
                      isActive
                        ? "border-white bg-white font-medium text-[#080808]"
                        : isEmpty
                        ? "border-[#1f1f1f] bg-[#101010] text-[#707070] hover:border-[#2e2e2e] hover:text-[#A1A1A1]"
                        : "border-[#262626] bg-[#141414] text-white hover:border-[#C5C5C5]"
                    }`}
                  >
                    <span>{category}</span>
                    <span
                      className={`text-[10px] ${
                        isActive ? "text-[#080808]/75" : "text-[#A1A1A1]"
                      }`}
                    >
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 sm:max-w-sm">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#A1A1A1]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search footwear..."
                  aria-label="Search products"
                  className="min-h-[44px] w-full border border-[#262626] bg-[#141414] py-2.5 pr-11 pl-10 text-sm text-white placeholder-[#737373] transition-colors duration-200 focus:border-[#C5C5C5] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-1 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center text-[#A1A1A1] hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 text-xs tracking-[0.16em] text-[#A1A1A1] uppercase">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <label htmlFor="shop-sort">Sort:</label>
                </div>
                <select
                  id="shop-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="min-h-[44px] flex-1 border border-[#262626] bg-[#141414] px-3.5 py-2.5 text-xs tracking-wide text-white transition-colors duration-200 focus:border-[#C5C5C5] focus:outline-none sm:flex-none"
                >
                  <option value="featured">Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="name-asc">Name: A to Z</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Light-Grey Product Catalogue Grid Section (#F5F5F5) */}
      <section className="bg-[#F5F5F5] py-10 text-[#111111] sm:py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          {dataError && (
            <div
              role="alert"
              className="mb-6 border border-[#111111] bg-white p-4 text-xs text-[#111111]"
            >
              {dataError}
            </div>
          )}

          {loadingProducts ? (
            <div className="flex flex-col items-center justify-center py-20 text-[#555555]">
              <Loader2 className="h-7 w-7 animate-spin text-[#111111]" />
              <p className="mt-3 text-xs tracking-[0.22em] uppercase">
                Loading Footwear Collection...
              </p>
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 sm:gap-6 md:grid-cols-3 xl:grid-cols-4 lg:gap-7">
              {filteredProducts.map((product, index) => (
                <RevealOnScroll key={product.id} delay={(index % 4) * 70}>
                  <ProductCard product={product} variant="light" />
                </RevealOnScroll>
              ))}
            </div>
          ) : (
            <div className="border border-[#E0E0E0] bg-white px-6 py-16 text-center shadow-[0_6px_24px_-12px_rgba(0,0,0,0.08)]">
              <p className="text-[11px] tracking-[0.24em] text-[#555555] uppercase">
                {selectedCategory}
              </p>
              <h2 className="mt-2 font-serif text-2xl text-[#111111]">
                {!isFirebaseConfigured
                  ? "Firebase store database not connected yet"
                  : products.length === 0
                  ? "No products published yet"
                  : categoryCounts[selectedCategory] === 0
                  ? "No products published in this category yet"
                  : "No matching footwear found"}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#555555]">
                {!isFirebaseConfigured
                  ? "Add your Firebase configuration to .env.local and publish products from the ZYVN Admin Dashboard."
                  : products.length === 0
                  ? "Products published from the ZYVN Admin Dashboard will appear here automatically."
                  : "Try clearing your search filter or switching back to All Products."}
              </p>
              {(searchQuery || selectedCategory !== "All Products") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    handleCategoryChange("All Products");
                  }}
                  className="zyvn-btn mt-6 inline-flex items-center border border-[#111111] bg-[#111111] px-6 py-2.5 text-xs tracking-[0.2em] text-white uppercase hover:bg-[#2A2A2A]"
                >
                  View All Products
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
