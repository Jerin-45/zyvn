import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Plus, Trash2, Loader2, Save, AlertCircle } from "lucide-react";
import {
  allocateProductId,
  getProductById,
  saveNewProduct,
  updateProduct,
} from "../../services/productService";
import {
  DEFAULT_CATEGORY_NAMES,
  subscribeCategories,
} from "../../services/categoryService";
import { ImageUploader } from "../components/ImageUploader";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

const QUICK_UK_SIZES = ["UK 6", "UK 7", "UK 8", "UK 9", "UK 10", "UK 11"];

export function AdminProductFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  useDocumentTitle(
    isEditing ? "Edit Product" : "Add Product",
    "Create or update ZYVN footwear product."
  );

  const [categories, setCategories] = useState([]);
  const [loadingProduct, setLoadingProduct] = useState(isEditing);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pendingProductId, setPendingProductId] = useState("");
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [category, setCategory] = useState("Chelsea Boots");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [status, setStatus] = useState("published");
  const [featured, setFeatured] = useState(false);
  const [newArrival, setNewArrival] = useState(true);
  const [images, setImages] = useState([]); // [{ url, path }]
  const [removedPaths, setRemovedPaths] = useState([]);
  const [sizes, setSizes] = useState([]); // [{ label, stock, available }]

  const [newSizeLabel, setNewSizeLabel] = useState("");
  const [newSizeStock, setNewSizeStock] = useState("5");

  useEffect(() => {
    const unsub = subscribeCategories(
      (items) => setCategories(items),
      () => {}
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!isEditing) return;

    let active = true;
    (async () => {
      try {
        setLoadingProduct(true);
        const product = await getProductById(id);
        if (!active) return;
        if (!product) {
          setError("Product not found in Firestore.");
          setLoadingProduct(false);
          return;
        }

        setName(product.name);
        setCategory(product.category || "Chelsea Boots");
        setDescription(product.description || "");
        setPrice(product.price > 0 ? String(product.price) : "");
        setOriginalPrice(product.originalPrice ? String(product.originalPrice) : "");
        setStatus(product.status || "draft");
        setFeatured(Boolean(product.featured));
        setNewArrival(product.newArrival !== false);

        const mappedImages = (product.images || []).map((url, idx) => ({
          url,
          path: product.imagePaths?.[idx] || "",
        }));
        setImages(mappedImages);
        setSizes(
          (product.sizes || []).map((s) => ({
            label: s.label || s.size || "",
            stock: typeof s.stock === "number" ? s.stock : 0,
            available: s.available !== false,
          }))
        );
      } catch (err) {
        if (active) setError(err?.message || "Failed to load product.");
      } finally {
        if (active) setLoadingProduct(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [id, isEditing]);

  const categoryOptions =
    categories.length > 0
      ? categories.map((c) => c.name)
      : DEFAULT_CATEGORY_NAMES;

  function handleAddSize(labelToAdd, stockValue = 5) {
    const cleanLabel = String(labelToAdd || "").trim();
    if (!cleanLabel) return;
    if (sizes.some((s) => s.label.toLowerCase() === cleanLabel.toLowerCase())) {
      return;
    }
    const qty = Math.max(0, Number(stockValue) || 0);
    setSizes((prev) => [
      ...prev,
      { label: cleanLabel, stock: qty, available: qty > 0 },
    ]);
  }

  function handleAddCustomSize() {
    if (!newSizeLabel.trim()) return;
    handleAddSize(newSizeLabel, newSizeStock);
    setNewSizeLabel("");
  }

  function handleAddStandardSizes() {
    QUICK_UK_SIZES.forEach((lbl) => handleAddSize(lbl, 5));
  }

  function handleSizeStockChange(index, nextStock) {
    const qty = Math.max(0, Number(nextStock) || 0);
    setSizes((prev) =>
      prev.map((row, idx) =>
        idx === index ? { ...row, stock: qty, available: qty > 0 } : row
      )
    );
  }

  function handleRemoveSize(index) {
    setSizes((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(e, overrideStatus = null) {
    e.preventDefault();
    if (saving) return;

    setError("");

    if (uploadingImages) {
      setError("Please wait for product image uploads to finish before saving.");
      return;
    }

    const cleanName = name.trim();
    if (!cleanName) {
      setError("Product name is required.");
      return;
    }
    if (cleanName.length > 120) {
      setError("Product name must be 120 characters or fewer.");
      return;
    }

    const cleanCategory = String(category || "").trim();
    if (!cleanCategory) {
      setError("Please select a product category.");
      return;
    }

    const rawPrice = String(price ?? "").trim();
    const numericPrice = rawPrice === "" ? 0 : Number(rawPrice);
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setError("Selling price must be a valid non-negative number.");
      return;
    }

    const rawOriginal = String(originalPrice ?? "").trim();
    let numericOriginal = null;
    if (rawOriginal !== "") {
      numericOriginal = Number(rawOriginal);
      if (!Number.isFinite(numericOriginal) || numericOriginal <= numericPrice) {
        setError(
          "Original price must be higher than the selling price (or leave it empty)."
        );
        return;
      }
    }

    const seenSizeLabels = new Set();
    const sanitizedSizes = [];
    for (const row of sizes) {
      const label = String(row?.label || "").trim();
      if (!label) {
        setError("Every added size must have a non-empty label.");
        return;
      }
      const lower = label.toLowerCase();
      if (seenSizeLabels.has(lower)) {
        setError(`Duplicate size "${label}" found. Please keep each size unique.`);
        return;
      }
      seenSizeLabels.add(lower);

      const qty = Number(row?.stock ?? 0);
      if (!Number.isFinite(qty) || qty < 0) {
        setError(`Stock quantity for size "${label}" must be 0 or greater.`);
        return;
      }
      const cleanQty = Math.floor(qty);
      sanitizedSizes.push({
        label,
        stock: cleanQty,
        available: cleanQty > 0,
      });
    }

    const validImages = images.filter(
      (img) => typeof img?.url === "string" && img.url.trim().length > 0
    );
    const nextStatus = overrideStatus || status;

    if (nextStatus === "published" && validImages.length === 0) {
      setError("Please upload at least one product image before publishing.");
      return;
    }

    const payload = {
      name: cleanName,
      category: cleanCategory,
      description: description.trim(),
      price: numericPrice,
      originalPrice: numericOriginal,
      images: validImages.map((img) => img.url.trim()),
      imagePaths: validImages.map((img) => String(img.path || "")),
      sizes: sanitizedSizes,
      status: nextStatus,
      featured: Boolean(featured),
      newArrival: Boolean(newArrival),
    };

    try {
      setSaving(true);
      if (isEditing) {
        await updateProduct(id, payload, removedPaths);
        navigate("/admin/products", {
          state: {
            flashMessage:
              nextStatus === "draft"
                ? `"${cleanName}" saved as draft.`
                : `"${cleanName}" updated successfully.`,
          },
        });
      } else {
        const targetId = pendingProductId || allocateProductId();
        if (!pendingProductId) {
          setPendingProductId(targetId);
        }
        await saveNewProduct(targetId, payload);
        navigate("/admin/products", {
          state: {
            flashMessage:
              nextStatus === "published"
                ? `"${cleanName}" published to your storefront.`
                : `"${cleanName}" saved as ${nextStatus}.`,
          },
        });
      }
    } catch (err) {
      console.error("[ZYVN Firestore] Failed to save product:", err);
      setError(err?.message || "Failed to save product. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (loadingProduct) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#111111]" />
      </div>
    );
  }

  const totalStock = sizes.reduce((sum, s) => sum + (Number(s.stock) || 0), 0);

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-zyvn-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E2E2] pb-5">
        <div>
          <Link
            to="/admin/products"
            className="inline-flex min-h-[44px] items-center gap-2 text-xs tracking-[0.18em] text-[#555555] uppercase hover:text-[#111111]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Products</span>
          </Link>
          <h1 className="mt-1 font-serif text-3xl text-[#111111] sm:text-4xl">
            {isEditing ? "Edit Product" : "Add New Product"}
          </h1>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 border border-[#111111] bg-white p-4 text-xs text-[#111111]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="break-words">{error}</span>
        </div>
      )}

      <form onSubmit={(e) => handleSubmit(e)} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Column (Single-column mobile, 8-col desktop) */}
        <div className="space-y-6 lg:col-span-8">
          {/* Basic Info */}
          <section className="space-y-5 border border-[#E2E2E2] bg-white p-4 sm:p-6">
            <h2 className="border-b border-[#ECECEC] pb-3 font-serif text-2xl text-[#111111]">
              Product Details
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
              <div>
                <label
                  htmlFor="prod-name"
                  className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase"
                >
                  Product Name *
                </label>
                <input
                  id="prod-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Black Chelsea Boots"
                  className="mt-2 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-4 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="prod-category"
                  className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase"
                >
                  Category *
                </label>
                <select
                  id="prod-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-2 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-4 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                >
                  {categoryOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
              <div>
                <label
                  htmlFor="prod-price"
                  className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase"
                >
                  Selling Price (0 = Enquiry)
                </label>
                <input
                  id="prod-price"
                  type="number"
                  min="0"
                  step="1"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="e.g., 4999"
                  className="mt-2 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-4 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="prod-orig-price"
                  className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase"
                >
                  Original Price (Optional)
                </label>
                <input
                  id="prod-orig-price"
                  type="number"
                  min="0"
                  step="1"
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  placeholder="Optional strikethrough price"
                  className="mt-2 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-4 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="prod-desc"
                className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase"
              >
                Description
              </label>
              <textarea
                id="prod-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe silhouette, leather/upper finish, sole comfort, and fit notes..."
                className="mt-2 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-4 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
              />
            </div>
          </section>

          {/* Cloudinary Image Upload */}
          <section className="border border-[#E2E2E2] bg-white p-4 sm:p-6">
            <ImageUploader
              folder="products"
              multiple
              images={images}
              onChange={setImages}
              onUploadingChange={setUploadingImages}
              onMarkPathForDeletion={(path) =>
                setRemovedPaths((prev) => [...prev, path])
              }
            />
          </section>

          {/* Sizes & Per-Size Stock Management */}
          <section className="space-y-5 border border-[#E2E2E2] bg-white p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECECEC] pb-3">
              <div>
                <h2 className="font-serif text-2xl text-[#111111]">
                  Sizes & Stock Quantities
                </h2>
                <p className="text-xs text-[#666666]">
                  Sizes with stock = 0 are automatically marked unavailable on the storefront.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddStandardSizes}
                className="inline-flex min-h-[44px] items-center border border-[#D4D4D4] bg-[#FAFAFA] px-4 py-2 text-[11px] tracking-[0.14em] text-[#111111] uppercase hover:border-[#111111]"
              >
                + Quick Add UK 6–11
              </button>
            </div>

            {/* Add Single Size Row */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <input
                type="text"
                value={newSizeLabel}
                onChange={(e) => setNewSizeLabel(e.target.value)}
                placeholder="Size label (e.g., UK 8 or EU 42)"
                aria-label="New size label"
                className="min-h-[44px] border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none sm:col-span-6"
              />
              <input
                type="number"
                min="0"
                value={newSizeStock}
                onChange={(e) => setNewSizeStock(e.target.value)}
                placeholder="Stock qty"
                aria-label="New size stock quantity"
                className="min-h-[44px] border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none sm:col-span-3"
              />
              <button
                type="button"
                onClick={handleAddCustomSize}
                className="zyvn-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 border border-[#111111] bg-[#111111] px-4 py-2.5 text-xs tracking-[0.16em] text-white uppercase hover:bg-[#2A2A2A] sm:col-span-3"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Size</span>
              </button>
            </div>

            {sizes.length > 0 && (
              <div className="divide-y divide-[#EFEFEF] border border-[#E2E2E2]">
                {sizes.map((row, idx) => (
                  <div
                    key={`${row.label}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                  >
                    <span className="font-medium text-[#111111] uppercase">
                      {row.label}
                    </span>

                    <div className="flex items-center gap-3 sm:gap-4">
                      <div className="flex items-center gap-2">
                        <label htmlFor={`stock-${idx}`} className="text-[#666666]">
                          Stock:
                        </label>
                        <input
                          id={`stock-${idx}`}
                          type="number"
                          min="0"
                          value={row.stock}
                          onChange={(e) => handleSizeStockChange(idx, e.target.value)}
                          className="min-h-[40px] w-20 border border-[#D4D4D4] bg-[#FAFAFA] px-2.5 py-1.5 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                        />
                      </div>

                      <span
                        className={`hidden w-20 text-center text-[10px] tracking-[0.14em] uppercase sm:inline-block ${
                          row.stock > 0 ? "text-[#111111]" : "text-[#888888]"
                        }`}
                      >
                        {row.stock > 0 ? "In Stock" : "Out of Stock"}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleRemoveSize(idx)}
                        aria-label={`Remove size ${row.label}`}
                        className="inline-flex h-10 w-10 items-center justify-center text-[#666666] hover:text-[#111111]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Sticky Sidebar Column on Laptop/Desktop (Visibility + Save Actions) */}
        <aside className="lg:col-span-4">
          <div className="space-y-6 lg:sticky lg:top-24">
            <section className="space-y-4 border border-[#E2E2E2] bg-white p-4 sm:p-6">
              <h2 className="border-b border-[#ECECEC] pb-3 font-serif text-2xl text-[#111111]">
                Publishing & Visibility
              </h2>

              <div>
                <label
                  htmlFor="prod-status"
                  className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase"
                >
                  Status
                </label>
                <select
                  id="prod-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="mt-2 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                >
                  <option value="published">Published (Live on Storefront)</option>
                  <option value="draft">Draft (Admin Only)</option>
                  <option value="unpublished">Unpublished (Hidden)</option>
                </select>
              </div>

              <label className="flex min-h-[44px] cursor-pointer items-center gap-3 border border-[#E2E2E2] bg-[#FAFAFA] px-4 py-3">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="h-4 w-4 accent-[#111111]"
                />
                <div>
                  <span className="block text-xs font-medium text-[#111111] uppercase">
                    Featured Product
                  </span>
                  <span className="text-[11px] text-[#666666]">
                    Show on Homepage Featured section
                  </span>
                </div>
              </label>

              <label className="flex min-h-[44px] cursor-pointer items-center gap-3 border border-[#E2E2E2] bg-[#FAFAFA] px-4 py-3">
                <input
                  type="checkbox"
                  checked={newArrival}
                  onChange={(e) => setNewArrival(e.target.checked)}
                  className="h-4 w-4 accent-[#111111]"
                />
                <div>
                  <span className="block text-xs font-medium text-[#111111] uppercase">
                    New Arrival
                  </span>
                  <span className="text-[11px] text-[#666666]">
                    Show in New Arrivals & badge
                  </span>
                </div>
              </label>

              <div className="space-y-1.5 border-t border-[#ECECEC] pt-3 text-xs text-[#555555]">
                <div className="flex items-center justify-between">
                  <span>Uploaded Images</span>
                  <span className="font-medium text-[#111111]">{images.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Configured Sizes</span>
                  <span className="font-medium text-[#111111]">
                    {sizes.length} ({totalStock} pairs)
                  </span>
                </div>
              </div>

              {/* Submit Actions (Accessible on both Sticky Desktop Sidebar & Full-Width Mobile) */}
              <div className="flex flex-col gap-3 border-t border-[#ECECEC] pt-4">
                <button
                  type="submit"
                  disabled={saving || uploadingImages}
                  className="zyvn-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 border border-[#111111] bg-[#111111] px-6 py-3.5 text-xs font-medium tracking-[0.2em] text-white uppercase hover:bg-[#2A2A2A] disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : uploadingImages ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Uploading Images...</span>
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      <span>{isEditing ? "Save Changes" : "Save Product"}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={saving || uploadingImages}
                  onClick={(e) => handleSubmit(e, "draft")}
                  className="zyvn-btn min-h-[44px] w-full border border-[#D4D4D4] bg-white px-6 py-3 text-xs tracking-[0.18em] text-[#111111] uppercase hover:border-[#111111] disabled:opacity-50"
                >
                  Save as Draft
                </button>
              </div>
            </section>
          </div>
        </aside>
      </form>
    </div>
  );
}
