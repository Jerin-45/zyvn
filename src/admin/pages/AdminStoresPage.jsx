import { useEffect, useState } from "react";
import { Save, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import {
  DEFAULT_STORE_TEMPLATES,
  initializeDefaultStores,
  saveStore,
  subscribeStores,
} from "../../services/storeService";
import { ImageUploader } from "../components/ImageUploader";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

export function AdminStoresPage() {
  useDocumentTitle("Store Management", "Manage ZYVN Store 1 and Store 2.");

  const [store1, setStore1] = useState(DEFAULT_STORE_TEMPLATES[0]);
  const [store2, setStore2] = useState(DEFAULT_STORE_TEMPLATES[1]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [uploadingStoreId, setUploadingStoreId] = useState("");
  const [savedId, setSavedId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setLoading(false);
    }, 6000);

    const unsub = subscribeStores(
      (items) => {
        const s1 = items.find((s) => s.id === "store-1");
        const s2 = items.find((s) => s.id === "store-2");
        if (s1) setStore1(s1);
        if (s2) setStore2(s2);
        setLoading(false);
      },
      (err) => {
        setError(err?.message || "Failed to load stores.");
        setLoading(false);
      }
    );
    return () => {
      clearTimeout(timeoutId);
      unsub();
    };
  }, []);

  async function handleSave(storeData, setFn) {
    if (savingId) return;
    setError("");
    setSavedId("");

    if (!storeData.name.trim()) {
      setError("Store name is required.");
      return;
    }

    try {
      setSavingId(storeData.id);
      await saveStore(storeData.id, storeData);
      setFn(storeData);
      setSavedId(storeData.id);
      setTimeout(() => setSavedId(""), 3000);
    } catch (err) {
      setError(err?.message || "Failed to save store details.");
    } finally {
      setSavingId("");
    }
  }

  async function handleSeedBoth() {
    try {
      setSavingId("init");
      await initializeDefaultStores([]);
    } catch (err) {
      setError(err?.message || "Failed to initialize stores.");
    } finally {
      setSavingId("");
    }
  }

  function renderStoreCard(store, setStore, numberLabel) {
    const isSaving = savingId === store.id;
    const isSaved = savedId === store.id;

    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSave(store, setStore);
        }}
        className="border border-[#E2E2E2] bg-white p-6 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-[#ECECEC] pb-4">
          <div>
            <span className="text-[10px] tracking-[0.22em] text-[#666666] uppercase">
              {numberLabel}
            </span>
            <h2 className="mt-1 font-serif text-2xl text-[#111111]">
              {store.name || numberLabel}
            </h2>
          </div>
          {isSaved && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#111111]">
              <CheckCircle2 className="h-4 w-4" />
              Saved
            </span>
          )}
        </div>

        <div>
          <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
            Store Name *
          </label>
          <input
            type="text"
            required
            value={store.name}
            onChange={(e) => setStore({ ...store, name: e.target.value })}
            className="mt-1.5 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
            Full Address
          </label>
          <textarea
            rows={2}
            value={store.address}
            onChange={(e) => setStore({ ...store, address: e.target.value })}
            placeholder="Street address, area, city, postal code"
            className="mt-1.5 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
              Phone Number
            </label>
            <input
              type="text"
              value={store.phone}
              onChange={(e) => setStore({ ...store, phone: e.target.value })}
              placeholder="+91 ..."
              className="mt-1.5 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
              Store WhatsApp (Optional)
            </label>
            <input
              type="text"
              value={store.whatsappNumber}
              onChange={(e) => setStore({ ...store, whatsappNumber: e.target.value })}
              placeholder="Defaults to global WhatsApp"
              className="mt-1.5 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
            Opening Hours
          </label>
          <input
            type="text"
            value={store.hours}
            onChange={(e) => setStore({ ...store, hours: e.target.value })}
            placeholder="e.g., Mon–Sun, 10:30 AM – 9:00 PM"
            className="mt-1.5 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
            Google Maps Link
          </label>
          <input
            type="url"
            value={store.mapsUrl}
            onChange={(e) => setStore({ ...store, mapsUrl: e.target.value })}
            placeholder="https://maps.google.com/..."
            className="mt-1.5 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
          />
        </div>

        <ImageUploader
          folder="stores"
          multiple={false}
          label="Store Photo (Optional)"
          images={store.image ? [{ url: store.image, path: "" }] : []}
          onUploadingChange={(isUp) =>
            setUploadingStoreId(isUp ? store.id : "")
          }
          onChange={(next) => {
            const arr = typeof next === "function" ? next([]) : next;
            setStore({ ...store, image: arr[0]?.url || "" });
          }}
        />

        <button
          type="submit"
          disabled={Boolean(savingId) || uploadingStoreId === store.id}
          className="zyvn-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 border border-[#111111] bg-[#111111] px-6 py-3 text-xs font-medium tracking-[0.2em] text-white uppercase hover:bg-[#2A2A2A] disabled:opacity-50"
        >
          {isSaving || uploadingStoreId === store.id ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>
            {isSaving
              ? "Saving..."
              : uploadingStoreId === store.id
              ? "Uploading Image..."
              : `Save ${numberLabel}`}
          </span>
        </button>
      </form>
    );
  }

  return (
    <div className="space-y-6 animate-zyvn-fade-up">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E2E2E2] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] tracking-[0.24em] text-[#666666] uppercase">
            Physical Retail Locations
          </p>
          <h1 className="mt-1 font-serif text-3xl text-[#111111] sm:text-4xl">
            Store Management
          </h1>
        </div>
        <button
          type="button"
          onClick={handleSeedBoth}
          disabled={Boolean(savingId)}
          className="min-h-[44px] border border-[#D4D4D4] bg-white px-4 py-2.5 text-xs tracking-[0.16em] text-[#111111] uppercase hover:border-[#111111]"
        >
          Sync Store Documents
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 border border-[#111111] bg-white p-4 text-xs text-[#111111]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center border border-[#E2E2E2] bg-white py-16">
          <Loader2 className="h-6 w-6 animate-spin text-[#111111]" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {renderStoreCard(store1, setStore1, "Store 1")}
          {renderStoreCard(store2, setStore2, "Store 2")}
        </div>
      )}
    </div>
  );
}
