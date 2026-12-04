import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Loader2,
  Save,
  AlertCircle,
  Lock,
} from "lucide-react";
import {
  allocateProductId,
  getProductById,
  saveNewProduct,
  updateProduct,
} from "../../services/productService";
import {
  getProductCostById,
  saveProductCost,
} from "../../services/productCostService";
import { normalizeStoreStocks } from "../../services/stockMath";
import {
  DEFAULT_CATEGORY_NAMES,
  subscribeCategories,
} from "../../services/categoryService";
import { useAuth } from "../../context/AuthContext";
import { ImageUploader } from "../components/ImageUploader";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import {
  calculateExpectedMarginPct,
  formatInrFromPaise,
  fromPaise,
  toPaise,
} from "../../utils/money";

const QUICK_UK_SIZES = ["UK 6", "UK 7", "UK 8", "UK 9", "UK 10", "UK 11"];

export function AdminProductFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();

  useDocumentTitle(
    isEditing ? "Edit Product" : "Add Product",
    "Create or update ZYVN footwear product, pricing, confidential cost, and store stock."
  );

  const [categories, setCategories] = useState([]);
  const [loadingProduct, setLoadingProduct] = useState(isEditing);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pendingProductId, setPendingProductId] = useState("");
  const [error, setError] = useState("");

  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Chelsea Boots");
  const [description, setDescription] = useState("");

  // Pricing & Confidential Cost
  const [purchaseCost, setPurchaseCost] = useState("");
  const [regularPrice, setRegularPrice] = useState("");
  const [discountedPrice, setDiscountedPrice] = useState("");

  const [status, setStatus] = useState("published");
  const [featured, setFeatured] = useState(false);
  const [newArrival, setNewArrival] = useState(true);
  const [images, setImages] = useState([]); // [{ url, path }]
  const [removedPaths, setRemovedPaths] = useState([]);
  const [sizes, setSizes] = useState([]); // [{ label, storeStocks: { "store-1", "store-2" }, stock, available }]

  const [newSizeLabel, setNewSizeLabel] = useState("");
  const [newSizeStore1, setNewSizeStore1] = useState("3");
  const [newSizeStore2, setNewSizeStore2] = useState("2");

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
        const [product, costDoc] = await Promise.all([
          getProductById(id),
          getProductCostById(id).catch(() => null),
        ]);
        if (!active) return;
        if (!product) {
          setError("Product not found in Firestore.");
          setLoadingProduct(false);
          return;
        }

        setSku(product.sku || costDoc?.sku || "");
        setName(product.name);
        setCategory(product.category || "Chelsea Boots");
        setDescription(product.description || "");

        if (costDoc && costDoc.purchaseCostPaise > 0) {
          setPurchaseCost(String(fromPaise(costDoc.purchaseCostPaise)));
        }

        if (product.originalPrice && product.originalPrice > product.price) {
          setRegularPrice(String(product.originalPrice));
          setDiscountedPrice(product.price > 0 ? String(product.price) : "");
        } else {
          setRegularPrice(product.price > 0 ? String(product.price) : "");
          setDiscountedPrice("");
        }

        setStatus(product.status || "draft");
        setFeatured(Boolean(product.featured));
        setNewArrival(product.newArrival !== false);

        const mappedImages = (product.images || []).map((url, idx) => ({
          url,
          path: product.imagePaths?.[idx] || "",
        }));
        setImages(mappedImages);
        setSizes(
          (product.sizes || []).map((s) => {
            const storeStocks = normalizeStoreStocks(s);
            const total = storeStocks["store-1"] + storeStocks["store-2"];
            return {
              label: s.label || s.size || "",
              storeStocks,
              stock: total,
              available: total > 0 && s.available !== false,
            };
          })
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

  function handleAddSize(labelToAdd, s1Qty = 3, s2Qty = 2) {
    const cleanLabel = String(labelToAdd || "").trim();
    if (!cleanLabel) return;
    if (sizes.some((s) => s.label.toLowerCase() === cleanLabel.toLowerCase())) {
      return;
    }
    const q1 = Math.max(0, Math.floor(Number(s1Qty) || 0));
    const q2 = Math.max(0, Math.floor(Number(s2Qty) || 0));
    const total = q1 + q2;
    setSizes((prev) => [
      ...prev,
      {
        label: cleanLabel,
        storeStocks: { "store-1": q1, "store-2": q2 },
        stock: total,
        available: total > 0,
      },
    ]);
  }

  function handleAddCustomSize() {
    if (!newSizeLabel.trim()) return;
    handleAddSize(newSizeLabel, newSizeStore1, newSizeStore2);
    setNewSizeLabel("");
  }

  function handleAddStandardSizes() {
    QUICK_UK_SIZES.forEach((lbl) => handleAddSize(lbl, 3, 2));
  }

  function handleStoreSizeStockChange(index, storeKey, nextVal) {
    const qty = Math.max(0, Math.floor(Number(nextVal) || 0));
    setSizes((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        const nextMap = {
          ...normalizeStoreStocks(row),
          [storeKey]: qty,
        };
        const total = nextMap["store-1"] + nextMap["store-2"];
        return {
          ...row,
          storeStocks: nextMap,
          stock: total,
          available: total > 0,
        };
      })
    );
  }

  function handleRemoveSize(index) {
    setSizes((prev) => prev.filter((_, idx) => idx !== index));
  }

  // Real-time financial preview calculations (integer paise)
  const regularPricePaise = toPaise(regularPrice);
  const discountedPricePaise = toPaise(discountedPrice);
  const purchaseCostPaise = toPaise(purchaseCost);
  const effectiveSellingPaise =
    discountedPricePaise > 0 ? discountedPricePaise : regularPricePaise;
  const expectedProfitPaise = effectiveSellingPaise - purchaseCostPaise;
  const expectedMarginPct = calculateExpectedMarginPct(
    effectiveSellingPaise,
    purchaseCostPaise
  );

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

    const rawCost = String(purchaseCost ?? "").trim();
    const numericCost = rawCost === "" ? 0 : Number(rawCost);
    if (!Number.isFinite(numericCost) || numericCost < 0) {
      setError("Purchase cost per unit must be 0 or greater.");
      return;
    }

    const rawRegular = String(regularPrice ?? "").trim();
    const numericRegular = rawRegular === "" ? 0 : Number(rawRegular);
    if (!Number.isFinite(numericRegular) || numericRegular < 0) {
      setError("Regular selling price must be a valid non-negative number.");
      return;
    }

    const rawDiscounted = String(discountedPrice ?? "").trim();
    let numericDiscounted = null;
    if (rawDiscounted !== "") {
      numericDiscounted = Number(rawDiscounted);
      if (!Number.isFinite(numericDiscounted) || numericDiscounted < 0) {
        setError("Discounted selling price must be 0 or greater.");
        return;
      }
      if (numericRegular > 0 && numericDiscounted >= numericRegular) {
        setError(
          "Discounted selling price must be lower than Regular selling price (or leave it empty)."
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

      const storeStocks = normalizeStoreStocks(row);
      const cleanQty = storeStocks["store-1"] + storeStocks["store-2"];
      sanitizedSizes.push({
        label,
        storeStocks,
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

    // Storefront public price fields (never exposes purchase cost or profit)
    const activePublicPrice =
      numericDiscounted !== null && numericDiscounted > 0
        ? numericDiscounted
        : numericRegular;
    const activePublicOriginal =
      numericDiscounted !== null &&
      numericDiscounted > 0 &&
      numericRegular > numericDiscounted
        ? numericRegular
        : null;

    const cleanSku = sku.trim().toUpperCase();
    const payload = {
      sku: cleanSku,
      name: cleanName,
      category: cleanCategory,
      description: description.trim(),
      price: activePublicPrice,
      originalPrice: activePublicOriginal,
      images: validImages.map((img) => img.url.trim()),
      imagePaths: validImages.map((img) => String(img.path || "")),
      sizes: sanitizedSizes,
      status: nextStatus,
      featured: Boolean(featured),
      newArrival: Boolean(newArrival),
    };

    try {
      setSaving(true);
      let savedProductId = id;
      if (isEditing) {
        await updateProduct(id, payload, removedPaths);
      } else {
        const targetId = pendingProductId || allocateProductId();
        if (!pendingProductId) {
          setPendingProductId(targetId);
        }
        await saveNewProduct(targetId, payload);
        savedProductId = targetId;
      }

      // Persist confidential purchase cost & margin in admin-only collection
      await saveProductCost(
        savedProductId,
        {
          sku: cleanSku,
          productName: cleanName,
          purchaseCostPaise: toPaise(numericCost),
          regularPricePaise: toPaise(numericRegular),
          discountedPricePaise: toPaise(numericDiscounted || 0),
        },
        { uid: user?.uid || "", email: user?.email || "" }
      );

      navigate("/admin/products", {
        state: {
          flashMessage: isEditing
            ? nextStatus === "draft"
              ? `"${cleanName}" saved as draft.`
              : `"${cleanName}" updated successfully.`
            : nextStatus === "published"
            ? `"${cleanName}" published to your storefront.`
            : `"${cleanName}" saved as ${nextStatus}.`,
        },
      });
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

  const totalStore1Stock = sizes.reduce(
    (sum, s) => sum + (normalizeStoreStocks(s)["store-1"] || 0),
    0
  );
  const totalStore2Stock = sizes.reduce(
    (sum, s) => sum + (normalizeStoreStocks(s)["store-2"] || 0),
    0
  );
  const totalStock = totalStore1Stock + totalStore2Stock;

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
        {/* Main Column */}
        <div className="space-y-6 lg:col-span-8">
          {/* Basic Info */}
          <section className="space-y-5 border border-[#E2E2E2] bg-white p-4 sm:p-6">
            <h2 className="border-b border-[#ECECEC] pb-3 font-serif text-2xl text-[#111111]">
              Product Details
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:gap-5">
              <div className="sm:col-span-6">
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

              <div className="sm:col-span-3">
                <label
                  htmlFor="prod-sku"
                  className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase"
                >
                  SKU / Code
                </label>
                <input
                  id="prod-sku"
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="e.g., ZVN-CB-01"
                  className="mt-2 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm uppercase text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3">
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
                  className="mt-2 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                >
                  {categoryOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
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
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe silhouette, leather/upper finish, sole comfort, and fit notes..."
                className="mt-2 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-4 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
              />
            </div>
          </section>

          {/* Pricing & Confidential Cost Management */}
          <section className="space-y-5 border border-[#E2E2E2] bg-white p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECECEC] pb-3">
              <h2 className="font-serif text-2xl text-[#111111]">
                Pricing & Confidential Unit Cost
              </h2>
              <span className="inline-flex items-center gap-1.5 border border-[#111111] bg-[#080808] px-2.5 py-1 text-[10px] tracking-[0.14em] text-white uppercase">
                <Lock className="h-3 w-3" />
                Admin-Only Cost Storage
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="prod-cost"
                  className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase"
                >
                  Purchase Cost / Unit (₹)
                </label>
                <input
                  id="prod-cost"
                  type="number"
                  min="0"
                  step="0.01"
                  value={purchaseCost}
                  onChange={(e) => setPurchaseCost(e.target.value)}
                  placeholder="e.g., 2400"
                  className="mt-2 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-4 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="prod-regular-price"
                  className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase"
                >
                  Regular Selling Price (₹)
                </label>
                <input
                  id="prod-regular-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={regularPrice}
                  onChange={(e) => setRegularPrice(e.target.value)}
                  placeholder="e.g., 4999"
                  className="mt-2 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-4 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="prod-discount-price"
                  className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase"
                >
                  Discounted Price (₹ Optional)
                </label>
                <input
                  id="prod-discount-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={discountedPrice}
                  onChange={(e) => setDiscountedPrice(e.target.value)}
                  placeholder="Optional promo price"
                  className="mt-2 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-4 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 border border-[#E2E2E2] bg-[#FAFAFA] p-4 sm:grid-cols-3">
              <div>
                <span className="block text-[10px] tracking-[0.18em] text-[#666666] uppercase">
                  Applicable Selling Price
                </span>
                <span className="mt-1 block font-serif text-xl text-[#111111]">
                  {effectiveSellingPaise > 0
                    ? formatInrFromPaise(effectiveSellingPaise)
                    : "Price on Enquiry"}
                </span>
              </div>
              <div>
                <span className="block text-[10px] tracking-[0.18em] text-[#666666] uppercase">
                  Expected Profit / Unit
                </span>
                <span
                  className={`mt-1 block font-serif text-xl ${
                    expectedProfitPaise < 0 ? "text-[#666666]" : "text-[#111111]"
                  }`}
                >
                  {formatInrFromPaise(expectedProfitPaise)}
                </span>
              </div>
              <div>
                <span className="block text-[10px] tracking-[0.18em] text-[#666666] uppercase">
                  Expected Profit Margin
                </span>
                <span className="mt-1 block font-serif text-xl text-[#111111]">
                  {expectedMarginPct}%
                </span>
              </div>
            </div>

            <p className="text-[11px] text-[#666666]">
              Purchase costs and margins are written strictly to <code>productCosts</code> (admin-only rules) and are never included in public product documents.
            </p>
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

          {/* Store-Wise & Size-Wise Stock Matrix */}
          <section className="space-y-5 border border-[#E2E2E2] bg-white p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECECEC] pb-3">
              <div>
                <h2 className="font-serif text-2xl text-[#111111]">
                  Store-Wise & Size-Wise Stock
                </h2>
                <p className="text-xs text-[#666666]">
                  Combined stock per size syncs automatically to the public storefront.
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
              <div className="sm:col-span-4">
                <label className="block text-[10px] tracking-[0.16em] text-[#666666] uppercase sm:hidden">
                  Size Label
                </label>
                <input
                  type="text"
                  value={newSizeLabel}
                  onChange={(e) => setNewSizeLabel(e.target.value)}
                  placeholder="Size (e.g., UK 8)"
                  aria-label="New size label"
                  className="min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[10px] tracking-[0.16em] text-[#666666] uppercase sm:hidden">
                  Store 1 Qty
                </label>
                <input
                  type="number"
                  min="0"
                  value={newSizeStore1}
                  onChange={(e) => setNewSizeStore1(e.target.value)}
                  placeholder="Store 1 qty"
                  aria-label="New size Store 1 stock quantity"
                  className="min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[10px] tracking-[0.16em] text-[#666666] uppercase sm:hidden">
                  Store 2 Qty
                </label>
                <input
                  type="number"
                  min="0"
                  value={newSizeStore2}
                  onChange={(e) => setNewSizeStore2(e.target.value)}
                  placeholder="Store 2 qty"
                  aria-label="New size Store 2 stock quantity"
                  className="min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleAddCustomSize}
                className="zyvn-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 border border-[#111111] bg-[#111111] px-4 py-2.5 text-xs tracking-[0.16em] text-white uppercase hover:bg-[#2A2A2A] sm:col-span-2"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </div>

            {sizes.length > 0 && (
              <div className="divide-y divide-[#EFEFEF] border border-[#E2E2E2]">
                {sizes.map((row, idx) => {
                  const storeStocks = normalizeStoreStocks(row);
                  const totalRow = storeStocks["store-1"] + storeStocks["store-2"];
                  return (
                    <div
                      key={`${row.label}-${idx}`}
                      className="flex flex-col gap-3 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-center justify-between sm:w-28">
                        <span className="font-medium text-[#111111] uppercase">
                          {row.label}
                        </span>
                        <span className="text-[11px] text-[#666666] sm:hidden">
                          Total: {totalRow}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                        <div className="flex items-center gap-1.5">
                          <label htmlFor={`s1-${idx}`} className="text-[#666666]">
                            Store 1:
                          </label>
                          <input
                            id={`s1-${idx}`}
                            type="number"
                            min="0"
                            value={storeStocks["store-1"]}
                            onChange={(e) =>
                              handleStoreSizeStockChange(idx, "store-1", e.target.value)
                            }
                            className="min-h-[40px] w-16 border border-[#D4D4D4] bg-[#FAFAFA] px-2 py-1.5 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                          />
                        </div>

                        <div className="flex items-center gap-1.5">
                          <label htmlFor={`s2-${idx}`} className="text-[#666666]">
                            Store 2:
                          </label>
                          <input
                            id={`s2-${idx}`}
                            type="number"
                            min="0"
                            value={storeStocks["store-2"]}
                            onChange={(e) =>
                              handleStoreSizeStockChange(idx, "store-2", e.target.value)
                            }
                            className="min-h-[40px] w-16 border border-[#D4D4D4] bg-[#FAFAFA] px-2 py-1.5 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                          />
                        </div>

                        <span className="hidden w-16 text-center font-medium text-[#111111] sm:inline-block">
                          {totalRow} pairs
                        </span>

                        <button
                          type="button"
                          onClick={() => handleRemoveSize(idx)}
                          aria-label={`Remove size ${row.label}`}
                          className="ml-auto inline-flex h-10 w-10 items-center justify-center text-[#666666] hover:text-[#111111] sm:ml-0"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Sticky Sidebar Column */}
        <aside className="lg:col-span-4">
          <div className="space-y-6 lg:sticky lg:top-24">
            <section className="space-y-4 border border-[#E2E2E2] bg-white p-4 sm:p-6">
              <h2 className="border-b border-[#ECECEC] pb-3 font-serif text-2xl text-[#111111]">
                Publishing & Summary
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
                  <span>Store 1 Stock</span>
                  <span className="font-medium text-[#111111]">{totalStore1Stock} pairs</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Store 2 Stock</span>
                  <span className="font-medium text-[#111111]">{totalStore2Stock} pairs</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Total Available</span>
                  <span className="font-medium text-[#111111]">
                    {totalStock} pairs ({sizes.length} sizes)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Uploaded Images</span>
                  <span className="font-medium text-[#111111]">{images.length}</span>
                </div>
              </div>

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
