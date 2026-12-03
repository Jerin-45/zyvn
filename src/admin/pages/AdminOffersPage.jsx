import { useEffect, useState } from "react";
import {
  Plus,
  Edit2,
  Trash2,
  Calendar,
  Loader2,
  X,
  Save,
  AlertCircle,
  Power,
} from "lucide-react";
import {
  computeOfferEffectiveStatus,
  createOffer,
  deleteOffer,
  subscribeAllOffers,
  updateOffer,
  updateOfferStatus,
} from "../../services/offerService";
import { subscribeAllProducts } from "../../services/productService";
import { subscribePublicSettings } from "../../services/settingsService";
import { formatOfferDiscount } from "../../utils/formatters";
import { ImageUploader } from "../components/ImageUploader";
import { ConfirmModal } from "../components/ConfirmModal";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

const EMPTY_FORM = {
  title: "",
  description: "",
  discountType: "percentage",
  discountValue: "",
  startDate: "",
  expiryDate: "",
  status: "draft",
  featured: false,
  termsText: "",
  applicableProductIds: [],
  bannerImages: [],
};

export function AdminOffersPage() {
  useDocumentTitle("Manage Offers", "ZYVN Promotional Offers & Campaigns.");

  const [offers, setOffers] = useState([]);
  const [products, setProducts] = useState([]);
  const [publicSettings, setPublicSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [removedBannerPath, setRemovedBannerPath] = useState("");
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const unsubOffers = subscribeAllOffers(
      (items) => {
        setOffers(items);
        setLoading(false);
      },
      (err) => {
        setError(err?.message || "Failed to load offers.");
        setLoading(false);
      }
    );

    const unsubProducts = subscribeAllProducts(
      (items) => setProducts(items),
      () => {}
    );

    const unsubSettings = subscribePublicSettings(
      (s) => setPublicSettings(s),
      () => {}
    );

    return () => {
      unsubOffers();
      unsubProducts();
      unsubSettings();
    };
  }, []);

  function openCreateForm() {
    setEditingId("");
    setForm(EMPTY_FORM);
    setRemovedBannerPath("");
    setError("");
    setShowForm(true);
  }

  function openEditForm(offer) {
    setEditingId(offer.id);
    setForm({
      title: offer.title || "",
      description: offer.description || "",
      discountType: offer.discountType || "percentage",
      discountValue: offer.discountValue ? String(offer.discountValue) : "",
      startDate: offer.startDate || "",
      expiryDate: offer.expiryDate || "",
      status: offer.status || "draft",
      featured: Boolean(offer.featured),
      termsText: (offer.terms || []).join("\n"),
      applicableProductIds: offer.applicableProductIds || [],
      bannerImages: offer.bannerImage
        ? [{ url: offer.bannerImage, path: offer.bannerImagePath || "" }]
        : [],
    });
    setRemovedBannerPath("");
    setError("");
    setShowForm(true);
  }

  function toggleApplicableProduct(productId) {
    setForm((prev) => {
      const exists = prev.applicableProductIds.includes(productId);
      return {
        ...prev,
        applicableProductIds: exists
          ? prev.applicableProductIds.filter((id) => id !== productId)
          : [...prev.applicableProductIds, productId],
      };
    });
  }

  async function handleSaveOffer(e, statusOverride = null) {
    e.preventDefault();
    if (saving) return;
    setError("");

    if (!form.title.trim()) {
      setError("Offer title is required.");
      return;
    }

    const discountVal = Number(form.discountValue) || 0;
    if (discountVal <= 0) {
      setError("Please enter a discount value greater than 0.");
      return;
    }
    if (form.discountType === "percentage" && discountVal > 100) {
      setError("Percentage discount cannot exceed 100%.");
      return;
    }
    if (form.startDate && form.expiryDate && form.expiryDate < form.startDate) {
      setError("Expiry date cannot be earlier than start date.");
      return;
    }

    const banner = form.bannerImages[0] || { url: "", path: "" };
    const payload = {
      title: form.title,
      description: form.description,
      discountType: form.discountType,
      discountValue: discountVal,
      bannerImage: banner.url,
      bannerImagePath: banner.path,
      applicableProductIds: form.applicableProductIds,
      startDate: form.startDate,
      expiryDate: form.expiryDate,
      termsText: form.termsText,
      status: statusOverride || form.status,
      featured: form.featured,
    };

    try {
      setSaving(true);
      if (editingId) {
        await updateOffer(editingId, payload, removedBannerPath);
      } else {
        await createOffer(payload);
      }
      setShowForm(false);
      setForm(EMPTY_FORM);
      setEditingId("");
      setRemovedBannerPath("");
    } catch (err) {
      setError(err?.message || "Failed to save offer.");
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickToggleStatus(offer) {
    const next = offer.status === "active" ? "inactive" : "active";
    try {
      setError("");
      await updateOfferStatus(offer.id, next);
    } catch (err) {
      setError(err?.message || "Failed to change offer status.");
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || deleting) return;
    try {
      setDeleting(true);
      await deleteOffer(deleteTarget);
      setDeleteTarget(null);
    } catch (err) {
      setError(err?.message || "Failed to delete offer.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6 animate-zyvn-fade-up">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E2E2E2] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] tracking-[0.24em] text-[#666666] uppercase">
            Promotions & Campaigns
          </p>
          <h1 className="mt-1 font-serif text-3xl text-[#111111] sm:text-4xl">
            Offers ({offers.length})
          </h1>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="zyvn-btn inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#111111] bg-[#111111] px-5 py-3 text-xs font-medium tracking-[0.18em] text-white uppercase hover:bg-[#2A2A2A]"
        >
          <Plus className="h-4 w-4" />
          <span>Create Offer</span>
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 border border-[#111111] bg-white p-4 text-xs text-[#111111]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Create / Edit Offer Form */}
      {showForm && (
        <form
          onSubmit={(e) => handleSaveOffer(e)}
          className="border border-[#111111] bg-white p-6 space-y-6"
        >
          <div className="flex items-center justify-between border-b border-[#ECECEC] pb-4">
            <h2 className="font-serif text-2xl text-[#111111]">
              {editingId ? "Edit Offer" : "New Promotional Offer"}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 text-[#666666] hover:text-[#111111]"
              aria-label="Close offer form"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
                Offer Title *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Launch Week Edit"
                className="mt-2 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-4 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
                  Discount Type
                </label>
                <select
                  value={form.discountType}
                  onChange={(e) => setForm({ ...form, discountType: e.target.value })}
                  className="mt-2 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
                  Discount Value *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={form.discountValue}
                  onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                  placeholder={form.discountType === "percentage" ? "15" : "500"}
                  className="mt-2 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
              Offer Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Explain offer details for customers..."
              className="mt-2 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-4 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>

          <ImageUploader
            folder="offers"
            multiple={false}
            label="Promotional Banner Image"
            images={form.bannerImages}
            onUploadingChange={setUploadingBanner}
            onChange={(next) =>
              setForm((prev) => ({
                ...prev,
                bannerImages: typeof next === "function" ? next(prev.bannerImages) : next,
              }))
            }
            onMarkPathForDeletion={(path) => setRemovedBannerPath(path)}
          />

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
                Start Date
              </label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="mt-2 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
                Expiry Date
              </label>
              <input
                type="date"
                value={form.expiryDate}
                onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                className="mt-2 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="mt-2 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
              >
                <option value="draft">Draft</option>
                <option value="active">Active (Auto-validates dates)</option>
                <option value="scheduled">Scheduled</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-3 border border-[#E2E2E2] bg-[#FAFAFA] px-4 py-3">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm({ ...form, featured: e.target.checked })}
              className="h-4 w-4 accent-[#111111]"
            />
            <div>
              <span className="block text-xs font-medium text-[#111111] uppercase">
                Feature on Homepage Banner
              </span>
              <span className="text-[11px] text-[#666666]">
                Displays this active offer on the public homepage promotional section
              </span>
            </div>
          </label>

          {/* Applicable Products */}
          <div>
            <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
              Applicable Products (Leave unchecked if store-wide)
            </label>
            {products.length === 0 ? (
              <p className="mt-2 text-xs text-[#666666]">No products created yet.</p>
            ) : (
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {products.map((p) => {
                  const checked = form.applicableProductIds.includes(p.id);
                  return (
                    <label
                      key={p.id}
                      className={`flex cursor-pointer items-center gap-3 border px-3.5 py-2.5 text-xs ${
                        checked
                          ? "border-[#111111] bg-[#F5F5F5]"
                          : "border-[#E2E2E2] bg-white"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleApplicableProduct(p.id)}
                        className="accent-[#111111]"
                      />
                      <span className="font-medium text-[#111111]">{p.name}</span>
                      <span className="ml-auto text-[10px] uppercase text-[#666666]">
                        {p.status}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
              Terms & Conditions (One per line)
            </label>
            <textarea
              rows={3}
              value={form.termsText}
              onChange={(e) => setForm({ ...form, termsText: e.target.value })}
              placeholder={"Valid across Store 1, Store 2, and WhatsApp orders.\nCannot be combined with other promotions."}
              className="mt-2 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-4 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-[#ECECEC] pt-4 sm:flex-row sm:flex-wrap sm:justify-end">
            <button
              type="button"
              disabled={saving || uploadingBanner}
              onClick={(e) => handleSaveOffer(e, "draft")}
              className="zyvn-btn min-h-[44px] w-full border border-[#D4D4D4] bg-white px-5 py-2.5 text-xs tracking-[0.16em] text-[#111111] uppercase hover:border-[#111111] disabled:opacity-50 sm:w-auto"
            >
              Save Draft
            </button>
            <button
              type="submit"
              disabled={saving || uploadingBanner}
              className="zyvn-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 border border-[#111111] bg-[#111111] px-6 py-2.5 text-xs font-medium tracking-[0.18em] text-white uppercase hover:bg-[#2A2A2A] disabled:opacity-50 sm:w-auto"
            >
              {saving || uploadingBanner ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>
                {saving
                  ? "Saving..."
                  : uploadingBanner
                  ? "Uploading Banner..."
                  : "Save Offer"}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* Offers List */}
      {loading ? (
        <div className="flex justify-center border border-[#E2E2E2] bg-white py-16">
          <Loader2 className="h-6 w-6 animate-spin text-[#111111]" />
        </div>
      ) : offers.length === 0 ? (
        <div className="border border-[#E2E2E2] bg-white px-6 py-16 text-center">
          <p className="font-serif text-2xl text-[#111111]">No offers created yet</p>
          <p className="mt-2 text-sm text-[#666666]">
            Create a promotional offer to publish discounts to your ZYVN storefront.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {offers.map((offer) => {
            const effectiveStatus = computeOfferEffectiveStatus(offer);
            const discountBadge = formatOfferDiscount(offer, publicSettings);

            return (
              <article
                key={offer.id}
                className="flex flex-col justify-between border border-[#E2E2E2] bg-white p-6"
              >
                <div className="space-y-4">
                  {offer.bannerImage && (
                    <div className="aspect-[16/7] w-full overflow-hidden border border-[#E2E2E2] bg-[#080808]">
                      <img
                        src={offer.bannerImage}
                        alt={offer.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`border px-2.5 py-1 text-[10px] tracking-[0.18em] uppercase ${
                          effectiveStatus === "active"
                            ? "border-[#111111] bg-[#111111] text-white"
                            : "border-[#D4D4D4] bg-[#F5F5F5] text-[#555555]"
                        }`}
                      >
                        {effectiveStatus}
                      </span>
                      {discountBadge && (
                        <span className="border border-[#111111] px-2.5 py-1 text-[10px] font-medium tracking-[0.16em] text-[#111111] uppercase">
                          {discountBadge}
                        </span>
                      )}
                      {offer.featured && (
                        <span className="border border-[#D4D4D4] px-2 py-1 text-[10px] tracking-[0.14em] text-[#555555] uppercase">
                          Featured
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleQuickToggleStatus(offer)}
                        title={
                          offer.status === "active"
                            ? "Deactivate offer"
                            : "Activate offer"
                        }
                        aria-label={
                          offer.status === "active"
                            ? `Deactivate ${offer.title}`
                            : `Activate ${offer.title}`
                        }
                        className="inline-flex h-10 w-10 items-center justify-center border border-[#D4D4D4] text-[#111111] hover:border-[#111111]"
                      >
                        <Power className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditForm(offer)}
                        title="Edit offer"
                        aria-label={`Edit ${offer.title}`}
                        className="inline-flex h-10 w-10 items-center justify-center border border-[#D4D4D4] text-[#111111] hover:border-[#111111]"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(offer)}
                        title="Delete offer"
                        aria-label={`Delete ${offer.title}`}
                        className="inline-flex h-10 w-10 items-center justify-center border border-[#D4D4D4] text-[#111111] hover:bg-[#111111] hover:text-white"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-serif text-2xl text-[#111111]">{offer.title}</h3>
                    {offer.description && (
                      <p className="mt-1.5 text-xs leading-relaxed text-[#555555]">
                        {offer.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-4 border-t border-[#EFEFEF] pt-3 text-xs text-[#555555]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#111111]" />
                      Start: {offer.startDate || "Immediate"}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#111111]" />
                      Expiry: {offer.expiryDate || "No expiry set"}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Offer"
        message={
          deleteTarget
            ? `Permanently delete offer "${deleteTarget.title}"?`
            : ""
        }
        confirmLabel="Delete Offer"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
