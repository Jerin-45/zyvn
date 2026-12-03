import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Star,
  Loader2,
  CheckCircle2,
  X,
} from "lucide-react";
import {
  deleteProduct,
  subscribeAllProducts,
  updateProduct,
  updateProductStatus,
} from "../../services/productService";
import { subscribeCategories } from "../../services/categoryService";
import { subscribePublicSettings } from "../../services/settingsService";
import { formatProductPrice } from "../../utils/formatters";
import { ConfirmModal } from "../components/ConfirmModal";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

export function AdminProductsPage() {
  useDocumentTitle("Manage Products", "ZYVN Admin Product Catalogue.");

  const location = useLocation();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [publicSettings, setPublicSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (location.state?.flashMessage) {
      setNotice(location.state.flashMessage);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");

  const [busyId, setBusyId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setLoading((prev) => {
        if (prev) {
          setError((e) => e || "Firestore is taking longer than expected to respond.");
        }
        return false;
      });
    }, 6000);

    const unsubProducts = subscribeAllProducts(
      (items) => {
        setProducts(items);
        setError("");
        setLoading(false);
      },
      (err) => {
        setError(err?.message || "Failed to load products.");
        setLoading(false);
      }
    );

    const unsubCategories = subscribeCategories(
      (items) => setCategories(items),
      () => {}
    );

    const unsubSettings = subscribePublicSettings(
      (s) => setPublicSettings(s),
      () => {}
    );

    return () => {
      clearTimeout(timeoutId);
      unsubProducts();
      unsubCategories();
      unsubSettings();
    };
  }, []);

  const filterCategoryOptions = useMemo(() => {
    const fromCats = categories.map((c) => c.name);
    const fromProducts = products.map((p) => p.category);
    return ["All", ...Array.from(new Set([...fromCats, ...fromProducts].filter(Boolean)))];
  }, [categories, products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      const matchCat = categoryFilter === "All" || p.category === categoryFilter;
      const matchStatus = statusFilter === "All" || p.status === statusFilter;
      return matchSearch && matchCat && matchStatus;
    });

    const sorted = [...list];
    if (sortBy === "name-asc") sorted.sort((a, b) => a.name.localeCompare(b.name));
    if (sortBy === "price-asc") sorted.sort((a, b) => a.price - b.price);
    if (sortBy === "price-desc") sorted.sort((a, b) => b.price - a.price);
    if (sortBy === "stock-asc") sorted.sort((a, b) => a.totalStock - b.totalStock);
    return sorted;
  }, [products, search, categoryFilter, statusFilter, sortBy]);

  async function handleTogglePublish(product) {
    if (busyId) return;
    const nextStatus = product.status === "published" ? "unpublished" : "published";
    try {
      setBusyId(product.id);
      setError("");
      setNotice("");
      await updateProductStatus(product.id, nextStatus);
      setNotice(
        `"${product.name}" marked as ${
          nextStatus === "published" ? "published" : "unpublished"
        }.`
      );
    } catch (err) {
      setError(err?.message || "Could not update product status.");
    } finally {
      setBusyId("");
    }
  }

  async function handleToggleFeatured(product) {
    if (busyId) return;
    try {
      setBusyId(product.id);
      setError("");
      setNotice("");
      await updateProduct(product.id, {
        ...product,
        featured: !product.featured,
      });
      setNotice(
        !product.featured
          ? `"${product.name}" marked as featured.`
          : `"${product.name}" removed from featured.`
      );
    } catch (err) {
      setError(err?.message || "Could not update featured status.");
    } finally {
      setBusyId("");
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || deleting) return;
    const deletedName = deleteTarget.name;
    try {
      setDeleting(true);
      setError("");
      setNotice("");
      await deleteProduct(deleteTarget);
      setDeleteTarget(null);
      setNotice(`"${deletedName}" deleted.`);
    } catch (err) {
      setError(err?.message || "Could not delete product.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6 animate-zyvn-fade-up">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E2E2E2] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] tracking-[0.24em] text-[#666666] uppercase">
            Inventory & Publishing
          </p>
          <h1 className="mt-1 font-serif text-3xl text-[#111111] sm:text-4xl">
            Products ({products.length})
          </h1>
        </div>
        <Link
          to="/admin/products/new"
          className="zyvn-btn inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#111111] bg-[#111111] px-5 py-3 text-xs font-medium tracking-[0.18em] text-white uppercase hover:bg-[#2A2A2A]"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Product</span>
        </Link>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 border border-[#111111] bg-white p-4 text-xs text-[#111111]"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#111111]" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss notification"
            className="text-[#666666] hover:text-[#111111]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="border border-[#D4D4D4] bg-white p-4 text-xs text-[#111111]">
          {error}
        </div>
      )}

      {/* Search, Filter & Sort Controls */}
      <div className="grid grid-cols-1 gap-3 border border-[#E2E2E2] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#666666]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or ID..."
            className="min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] py-2.5 pr-3 pl-9 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
          className="min-h-[44px] border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2.5 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
        >
          {filterCategoryOptions.map((cat) => (
            <option key={cat} value={cat}>
              Category: {cat}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="min-h-[44px] border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2.5 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
        >
          <option value="All">Status: All</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="unpublished">Unpublished</option>
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sort products"
          className="min-h-[44px] border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2.5 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
        >
          <option value="newest">Sort: Newest</option>
          <option value="name-asc">Sort: Name (A–Z)</option>
          <option value="price-asc">Sort: Price (Low–High)</option>
          <option value="price-desc">Sort: Price (High–Low)</option>
          <option value="stock-asc">Sort: Lowest Stock</option>
        </select>
      </div>

      {/* Product Table */}
      {loading ? (
        <div className="flex items-center justify-center border border-[#E2E2E2] bg-white py-20">
          <Loader2 className="h-6 w-6 animate-spin text-[#111111]" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="border border-[#E2E2E2] bg-white px-6 py-16 text-center">
          <p className="font-serif text-2xl text-[#111111]">No products found</p>
          <p className="mt-2 text-sm text-[#666666]">
            {products.length === 0
              ? "Start by adding your first ZYVN footwear product."
              : "Adjust your search or filters to view matching products."}
          </p>
        </div>
      ) : (
        <>
          {/* Mobile & Tablet Product Cards (< md) */}
          <div className="space-y-3 md:hidden">
            {filtered.map((product) => {
              const priceInfo = formatProductPrice(product, publicSettings);
              return (
                <article
                  key={`card-${product.id}`}
                  className="border border-[#E2E2E2] bg-white p-4 space-y-3.5"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="h-16 w-16 shrink-0 border border-[#E2E2E2] bg-[#080808] p-1">
                      {product.images?.[0] ? (
                        <img
                          src={product.images[0]}
                          alt={product.name}
                          className="h-full w-full object-contain"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="font-medium text-[#111111] break-words">
                          {product.name}
                        </p>
                        <span
                          className={`shrink-0 border px-2 py-0.5 text-[10px] tracking-[0.14em] uppercase ${
                            product.status === "published"
                              ? "border-[#111111] bg-[#111111] text-white"
                              : "border-[#D4D4D4] bg-[#F5F5F5] text-[#555555]"
                          }`}
                        >
                          {product.status}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#666666]">
                        {product.category}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-baseline gap-2 text-xs">
                        <span className="font-medium text-[#111111]">
                          {priceInfo.display}
                        </span>
                        {priceInfo.originalDisplay && (
                          <span className="text-[#888888] line-through">
                            {priceInfo.originalDisplay}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFEFEF] pt-3 text-xs text-[#4A4A4A]">
                    <span>
                      {product.sizes.length > 0
                        ? `${product.totalStock} pairs (${product.sizes.length} sizes)`
                        : "No sizes set"}
                    </span>
                    <button
                      type="button"
                      disabled={busyId === product.id}
                      onClick={() => handleToggleFeatured(product)}
                      className={`inline-flex min-h-[36px] items-center gap-1.5 border px-3 py-1 text-[10px] tracking-[0.14em] uppercase transition-colors ${
                        product.featured
                          ? "border-[#111111] bg-[#111111] text-white"
                          : "border-[#D4D4D4] bg-white text-[#555555]"
                      }`}
                    >
                      <Star
                        className={`h-3 w-3 ${product.featured ? "fill-white" : ""}`}
                      />
                      <span>{product.featured ? "Featured" : "Standard"}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <button
                      type="button"
                      disabled={busyId === product.id}
                      onClick={() => handleTogglePublish(product)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 border border-[#D4D4D4] bg-white px-2 text-[11px] tracking-[0.12em] text-[#111111] uppercase hover:border-[#111111] disabled:opacity-50"
                    >
                      {product.status === "published" ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          <span>Hide</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          <span>Publish</span>
                        </>
                      )}
                    </button>

                    <Link
                      to={`/admin/products/${product.id}/edit`}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 border border-[#D4D4D4] bg-white px-2 text-[11px] tracking-[0.12em] text-[#111111] uppercase hover:border-[#111111]"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(product)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 border border-[#D4D4D4] bg-white px-2 text-[11px] tracking-[0.12em] text-[#111111] uppercase hover:border-[#111111] hover:bg-[#111111] hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop & Laptop Management Table (md+) */}
          <div className="hidden overflow-x-auto border border-[#E2E2E2] bg-white md:block">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-[#E2E2E2] bg-[#FAFAFA] text-[10px] tracking-[0.2em] text-[#555555] uppercase">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Product</th>
                  <th className="px-4 py-3.5 font-medium">Category</th>
                  <th className="px-4 py-3.5 font-medium">Price</th>
                  <th className="px-4 py-3.5 font-medium">Stock</th>
                  <th className="px-4 py-3.5 font-medium">Status</th>
                  <th className="px-4 py-3.5 font-medium">Featured</th>
                  <th className="px-5 py-3.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFEF]">
                {filtered.map((product) => {
                  const priceInfo = formatProductPrice(product, publicSettings);
                  return (
                    <tr key={product.id} className="hover:bg-[#FAFAFA]">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3.5">
                          <div className="h-12 w-12 shrink-0 border border-[#E2E2E2] bg-[#080808] p-1">
                            {product.images?.[0] ? (
                              <img
                                src={product.images[0]}
                                alt={product.name}
                                className="h-full w-full object-contain"
                              />
                            ) : null}
                          </div>
                          <div>
                            <p className="font-medium text-[#111111]">{product.name}</p>
                            <p className="text-[11px] text-[#737373]">ID: {product.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-xs text-[#4A4A4A]">
                        {product.category}
                      </td>
                      <td className="px-4 py-4 text-xs">
                        <span className="font-medium text-[#111111]">
                          {priceInfo.display}
                        </span>
                        {priceInfo.originalDisplay && (
                          <span className="ml-1.5 text-[#888888] line-through">
                            {priceInfo.originalDisplay}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs text-[#4A4A4A]">
                        {product.sizes.length > 0
                          ? `${product.totalStock} pairs (${product.sizes.length} sizes)`
                          : "No sizes set"}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-block border px-2.5 py-1 text-[10px] tracking-[0.16em] uppercase ${
                            product.status === "published"
                              ? "border-[#111111] bg-[#111111] text-white"
                              : "border-[#D4D4D4] bg-[#F5F5F5] text-[#555555]"
                          }`}
                        >
                          {product.status}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <button
                          type="button"
                          disabled={busyId === product.id}
                          onClick={() => handleToggleFeatured(product)}
                          title={product.featured ? "Remove from Featured" : "Mark as Featured"}
                          className={`inline-flex items-center gap-1 border px-2.5 py-1.5 text-[10px] tracking-[0.14em] uppercase transition-colors ${
                            product.featured
                              ? "border-[#111111] bg-[#111111] text-white"
                              : "border-[#D4D4D4] bg-white text-[#666666] hover:border-[#111111]"
                          }`}
                        >
                          <Star
                            className={`h-3 w-3 ${product.featured ? "fill-white" : ""}`}
                          />
                          <span>{product.featured ? "Yes" : "No"}</span>
                        </button>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === product.id}
                            onClick={() => handleTogglePublish(product)}
                            title={
                              product.status === "published"
                                ? "Unpublish product"
                                : "Publish product"
                            }
                            aria-label={
                              product.status === "published"
                                ? `Unpublish ${product.name}`
                                : `Publish ${product.name}`
                            }
                            className="inline-flex h-9 w-9 items-center justify-center border border-[#D4D4D4] bg-white text-[#111111] hover:border-[#111111] disabled:opacity-50"
                          >
                            {product.status === "published" ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <Link
                            to={`/admin/products/${product.id}/edit`}
                            title="Edit product"
                            aria-label={`Edit ${product.name}`}
                            className="inline-flex h-9 w-9 items-center justify-center border border-[#D4D4D4] bg-white text-[#111111] hover:border-[#111111]"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(product)}
                            title="Delete product"
                            aria-label={`Delete ${product.name}`}
                            className="inline-flex h-9 w-9 items-center justify-center border border-[#D4D4D4] bg-white text-[#111111] hover:border-[#111111] hover:bg-[#111111] hover:text-white"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Product"
        message={
          deleteTarget
            ? `Permanently delete "${deleteTarget.name}" and its uploaded product images? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Product"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
