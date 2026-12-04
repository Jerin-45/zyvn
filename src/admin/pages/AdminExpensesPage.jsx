import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Edit2,
  Loader2,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import {
  createExpense,
  deleteExpense,
  subscribeExpenses,
  updateExpense,
} from "../../services/expenseService";
import { subscribeStores } from "../../services/storeService";
import { useAuth } from "../../context/AuthContext";
import { ImageUploader } from "../components/ImageUploader";
import { ConfirmModal } from "../components/ConfirmModal";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { EXPENSE_CATEGORIES } from "../../utils/analytics";
import {
  formatInrFromPaise,
  fromPaise,
  toLocalDateKey,
  toPaise,
} from "../../utils/money";

const EMPTY_EXPENSE = {
  category: "Shop rent",
  amountRupees: "",
  dateKey: toLocalDateKey(),
  storeId: "all",
  description: "",
  receiptImages: [],
};

export function AdminExpensesPage() {
  useDocumentTitle("Expense Management", "Track store operating expenses cleanly.");

  const { user } = useAuth();
  const [expenses, setExpenses] = useState([]);
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState(EMPTY_EXPENSE);
  const [oldReceiptPath, setOldReceiptPath] = useState("");
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [saving, setSaving] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState("all");
  const [storeFilter, setStoreFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const unsubExpenses = subscribeExpenses(
      (list) => {
        setExpenses(list);
        setError("");
        setLoading(false);
      },
      (err) => {
        setError(err?.message || "Failed to load expenses.");
        setLoading(false);
      }
    );
    const unsubStores = subscribeStores((list) => setStores(list), () => {});
    return () => {
      unsubExpenses();
      unsubStores();
    };
  }, []);

  const storeOptions = useMemo(() => {
    const s1 = stores.find((s) => s.id === "store-1")?.name || "Store 1";
    const s2 = stores.find((s) => s.id === "store-2")?.name || "Store 2";
    return [
      { id: "all", name: "All Stores / Business-Wide" },
      { id: "store-1", name: s1 },
      { id: "store-2", name: s2 },
    ];
  }, [stores]);

  function openCreate() {
    setEditingId("");
    setForm({ ...EMPTY_EXPENSE, dateKey: toLocalDateKey() });
    setOldReceiptPath("");
    setError("");
    setShowForm(true);
  }

  function openEdit(exp) {
    setEditingId(exp.id);
    setForm({
      category: exp.category,
      amountRupees: String(fromPaise(exp.amountPaise)),
      dateKey: exp.dateKey,
      storeId: exp.storeId || "all",
      description: exp.description || "",
      receiptImages: exp.receiptUrl
        ? [{ url: exp.receiptUrl, path: exp.receiptPath || "" }]
        : [],
    });
    setOldReceiptPath("");
    setError("");
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (saving || uploadingReceipt) return;
    setError("");

    const amountPaise = toPaise(form.amountRupees);
    if (amountPaise <= 0) {
      setError("Please enter a valid expense amount greater than ₹0.");
      return;
    }

    const receipt = form.receiptImages[0] || { url: "", path: "" };
    const matchedStore = storeOptions.find((s) => s.id === form.storeId);
    const payload = {
      category: form.category,
      amountPaise,
      dateKey: form.dateKey,
      storeId: form.storeId,
      storeName: matchedStore?.name || "All Stores",
      description: form.description,
      receiptUrl: receipt.url,
      receiptPath: receipt.path,
    };

    try {
      setSaving(true);
      const actor = { uid: user?.uid || "", email: user?.email || "" };
      if (editingId) {
        await updateExpense(editingId, payload, oldReceiptPath, actor);
      } else {
        await createExpense(payload, actor);
      }
      setShowForm(false);
      setEditingId("");
      setForm(EMPTY_EXPENSE);
      setOldReceiptPath("");
    } catch (err) {
      setError(err?.message || "Failed to save expense.");
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || deleting) return;
    try {
      setDeleting(true);
      await deleteExpense(deleteTarget, {
        uid: user?.uid || "",
        email: user?.email || "",
      });
      setDeleteTarget(null);
    } catch (err) {
      setError(err?.message || "Failed to delete expense.");
    } finally {
      setDeleting(false);
    }
  }

  const filtered = useMemo(
    () =>
      expenses.filter((exp) => {
        const matchCat = categoryFilter === "all" || exp.category === categoryFilter;
        const matchStore = storeFilter === "all" || exp.storeId === storeFilter;
        return matchCat && matchStore;
      }),
    [expenses, categoryFilter, storeFilter]
  );

  const totalFilteredPaise = useMemo(
    () => filtered.reduce((sum, e) => sum + e.amountPaise, 0),
    [filtered]
  );

  return (
    <div className="space-y-6 animate-zyvn-fade-up">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E2E2E2] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] tracking-[0.24em] text-[#666666] uppercase">
            Operating Costs (Excludes Inventory COGS)
          </p>
          <h1 className="mt-1 font-serif text-3xl text-[#111111] sm:text-4xl">
            Business Expenses ({filtered.length})
          </h1>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="zyvn-btn inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#111111] bg-[#111111] px-5 py-3 text-xs font-medium tracking-[0.18em] text-white uppercase hover:bg-[#2A2A2A]"
        >
          <Plus className="h-4 w-4" />
          <span>Add Expense</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 border border-[#111111] bg-white p-4 text-xs text-[#111111]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 border border-[#111111] bg-white p-5 sm:p-6"
        >
          <div className="flex items-center justify-between border-b border-[#ECECEC] pb-4">
            <h2 className="font-serif text-2xl text-[#111111]">
              {editingId ? "Edit Expense" : "Record Operating Expense"}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              aria-label="Close"
              className="inline-flex h-10 w-10 items-center justify-center"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                Category *
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111]"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                Amount (₹) *
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={form.amountRupees}
                onChange={(e) => setForm({ ...form, amountRupees: e.target.value })}
                placeholder="e.g., 15000"
                className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2 text-xs text-[#111111]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                Date *
              </label>
              <input
                type="date"
                required
                value={form.dateKey}
                onChange={(e) => setForm({ ...form, dateKey: e.target.value })}
                className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2 text-xs text-[#111111]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
                Store Allocation
              </label>
              <select
                value={form.storeId}
                onChange={(e) => setForm({ ...form, storeId: e.target.value })}
                className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111]"
              >
                {storeOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium tracking-[0.16em] text-[#4A4A4A] uppercase">
              Description / Notes
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Invoice/bill description (never record footwear stock purchases here)..."
              className="mt-1.5 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-xs text-[#111111]"
            />
          </div>

          <ImageUploader
            folder="receipts"
            multiple={false}
            label="Optional Receipt Image"
            images={form.receiptImages}
            onUploadingChange={setUploadingReceipt}
            onMarkPathForDeletion={(path) => setOldReceiptPath(path)}
            onChange={(next) =>
              setForm((prev) => ({
                ...prev,
                receiptImages: typeof next === "function" ? next(prev.receiptImages) : next,
              }))
            }
          />

          <div className="flex flex-col-reverse gap-3 border-t border-[#ECECEC] pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[44px] border border-[#D4D4D4] px-5 py-2 text-xs uppercase"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploadingReceipt}
              className="zyvn-btn inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#111111] bg-[#111111] px-6 py-2 text-xs font-medium tracking-[0.18em] text-white uppercase disabled:opacity-50"
            >
              {saving || uploadingReceipt ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>{saving ? "Saving..." : "Save Expense"}</span>
            </button>
          </div>
        </form>
      )}

      {/* Filters + Total Banner */}
      <div className="grid grid-cols-1 gap-3 border border-[#E2E2E2] bg-white p-4 sm:grid-cols-3">
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="min-h-[44px] border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111]"
        >
          <option value="all">Category: All</option>
          {EXPENSE_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          value={storeFilter}
          onChange={(e) => setStoreFilter(e.target.value)}
          className="min-h-[44px] border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111]"
        >
          <option value="all">Store: All</option>
          <option value="store-1">Store 1</option>
          <option value="store-2">Store 2</option>
        </select>

        <div className="flex items-center justify-between border border-[#E2E2E2] bg-[#FAFAFA] px-4 py-2 text-xs">
          <span className="tracking-[0.14em] text-[#666666] uppercase">
            Filtered Total
          </span>
          <span className="font-serif text-xl text-[#111111]">
            {formatInrFromPaise(totalFilteredPaise)}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center border border-[#E2E2E2] bg-white py-20">
          <Loader2 className="h-6 w-6 animate-spin text-[#111111]" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="border border-[#E2E2E2] bg-white px-6 py-16 text-center">
          <p className="font-serif text-2xl text-[#111111]">No expenses recorded yet</p>
          <p className="mt-2 text-sm text-[#666666]">
            Track rent, salaries, electricity, marketing, packaging, and other operating expenses cleanly without double-counting COGS.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Expense Cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((exp) => (
              <article
                key={`card-${exp.id}`}
                className="space-y-3 border border-[#E2E2E2] bg-white p-4 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-[#111111]">{exp.category}</p>
                    <p className="text-[#666666]">
                      {exp.dateKey} · {exp.storeName}
                    </p>
                  </div>
                  <p className="font-serif text-lg text-[#111111]">
                    {formatInrFromPaise(exp.amountPaise)}
                  </p>
                </div>
                {exp.description && (
                  <p className="text-[#4A4A4A]">{exp.description}</p>
                )}
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openEdit(exp)}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 border border-[#D4D4D4] text-[11px] uppercase"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(exp)}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 border border-[#D4D4D4] text-[11px] uppercase"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Desktop Expense Table */}
          <div className="hidden overflow-x-auto border border-[#E2E2E2] bg-white md:block">
            <table className="w-full min-w-[740px] text-left text-xs">
              <thead className="border-b border-[#E2E2E2] bg-[#FAFAFA] text-[10px] tracking-[0.18em] text-[#555555] uppercase">
                <tr>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Store</th>
                  <th className="px-4 py-3.5">Description</th>
                  <th className="px-4 py-3.5">Receipt</th>
                  <th className="px-4 py-3.5 text-right">Amount</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFEF]">
                {filtered.map((exp) => (
                  <tr key={exp.id} className="hover:bg-[#FAFAFA]">
                    <td className="px-4 py-3.5 text-[#555555]">{exp.dateKey}</td>
                    <td className="px-4 py-3.5 font-medium text-[#111111]">
                      {exp.category}
                    </td>
                    <td className="px-4 py-3.5 text-[#555555]">{exp.storeName}</td>
                    <td className="max-w-xs truncate px-4 py-3.5 text-[#4A4A4A]">
                      {exp.description || "-"}
                    </td>
                    <td className="px-4 py-3.5">
                      {exp.receiptUrl ? (
                        <a
                          href={exp.receiptUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline text-[#111111]"
                        >
                          View
                        </a>
                      ) : (
                        <span className="text-[#888888]">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right font-medium text-[#111111]">
                      {formatInrFromPaise(exp.amountPaise)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(exp)}
                          aria-label="Edit expense"
                          className="inline-flex h-9 w-9 items-center justify-center border border-[#D4D4D4] hover:border-[#111111]"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(exp)}
                          aria-label="Delete expense"
                          className="inline-flex h-9 w-9 items-center justify-center border border-[#D4D4D4] hover:bg-[#111111] hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Expense"
        message={
          deleteTarget
            ? `Delete ${deleteTarget.category} expense (${formatInrFromPaise(
                deleteTarget.amountPaise
              )})?`
            : ""
        }
        confirmLabel="Delete Expense"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
