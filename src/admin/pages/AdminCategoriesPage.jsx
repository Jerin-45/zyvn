import { useEffect, useState } from "react";
import { Plus, Trash2, Edit2, Check, X, Loader2, Sparkles } from "lucide-react";
import {
  createCategory,
  deleteCategory,
  seedDefaultCategories,
  subscribeCategories,
  updateCategory,
} from "../../services/categoryService";
import { ConfirmModal } from "../components/ConfirmModal";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

export function AdminCategoriesPage() {
  useDocumentTitle("Manage Categories", "ZYVN Footwear Categories.");

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [seeding, setSeeding] = useState(false);

  const [newName, setNewName] = useState("");
  const [newOrder, setNewOrder] = useState("1");
  const [adding, setAdding] = useState(false);

  const [editingId, setEditingId] = useState("");
  const [editName, setEditName] = useState("");
  const [editOrder, setEditOrder] = useState("0");
  const [editActive, setEditActive] = useState(true);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const unsub = subscribeCategories(
      (items) => {
        setCategories(items);
        setLoading(false);
        setNewOrder(String(items.length + 1));
      },
      (err) => {
        setError(err?.message || "Failed to load categories.");
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    if (!newName.trim() || adding) return;
    try {
      setAdding(true);
      setError("");
      await createCategory({ name: newName, order: Number(newOrder) || 1, active: true });
      setNewName("");
    } catch (err) {
      setError(err?.message || "Failed to add category.");
    } finally {
      setAdding(false);
    }
  }

  async function handleSeedDefaults() {
    if (seeding) return;
    try {
      setSeeding(true);
      setError("");
      await seedDefaultCategories(categories);
    } catch (err) {
      setError(err?.message || "Failed to initialize default categories.");
    } finally {
      setSeeding(false);
    }
  }

  function startEdit(cat) {
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditOrder(String(cat.order));
    setEditActive(cat.active !== false);
  }

  async function saveEdit(catId) {
    try {
      setError("");
      await updateCategory(catId, {
        name: editName,
        order: Number(editOrder) || 0,
        active: editActive,
      });
      setEditingId("");
    } catch (err) {
      setError(err?.message || "Failed to update category.");
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || deleting) return;
    try {
      setDeleting(true);
      await deleteCategory(deleteTarget.id);
      setDeleteTarget(null);
    } catch (err) {
      setError(err?.message || "Failed to delete category.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-zyvn-fade-up">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E2E2E2] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] tracking-[0.24em] text-[#666666] uppercase">
            Catalogue Structure
          </p>
          <h1 className="mt-1 font-serif text-3xl text-[#111111] sm:text-4xl">
            Categories
          </h1>
        </div>
        <button
          type="button"
          disabled={seeding}
          onClick={handleSeedDefaults}
          className="zyvn-btn inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#D4D4D4] bg-white px-4 py-2.5 text-xs tracking-[0.16em] text-[#111111] uppercase hover:border-[#111111] disabled:opacity-50"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>{seeding ? "Adding..." : "Initialize Default Categories"}</span>
        </button>
      </div>

      {error && (
        <div className="border border-[#111111] bg-white p-4 text-xs text-[#111111]">
          {error}
        </div>
      )}

      {/* Add Category Form */}
      <form
        onSubmit={handleAdd}
        className="flex flex-col gap-3 border border-[#E2E2E2] bg-white p-5 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <label className="block text-[10px] tracking-[0.18em] text-[#555555] uppercase">
            Category Name
          </label>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g., Chelsea Boots"
            className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
          />
        </div>
        <div className="sm:w-28">
          <label className="block text-[10px] tracking-[0.18em] text-[#555555] uppercase">
            Order
          </label>
          <input
            type="number"
            value={newOrder}
            onChange={(e) => setNewOrder(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={adding || !newName.trim()}
          className="zyvn-btn inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#111111] bg-[#111111] px-5 py-2.5 text-xs font-medium tracking-[0.18em] text-white uppercase hover:bg-[#2A2A2A] disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          <span>{adding ? "Adding..." : "Add Category"}</span>
        </button>
      </form>

      {/* Category List */}
      <div className="border border-[#E2E2E2] bg-white">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-[#111111]" />
          </div>
        ) : categories.length === 0 ? (
          <div className="px-6 py-14 text-center text-sm text-[#666666]">
            No categories stored yet. Click <strong>Initialize Default Categories</strong> above or add one manually.
          </div>
        ) : (
          <div className="divide-y divide-[#EFEFEF]">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
              >
                {editingId === cat.id ? (
                  <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="min-h-[44px] w-full flex-1 border border-[#111111] bg-[#FAFAFA] px-3 py-1.5 text-sm text-[#111111]"
                    />
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type="number"
                        value={editOrder}
                        onChange={(e) => setEditOrder(e.target.value)}
                        className="min-h-[44px] w-20 border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-1.5 text-sm text-[#111111]"
                      />
                      <label className="flex min-h-[44px] items-center gap-2 text-xs text-[#111111]">
                        <input
                          type="checkbox"
                          checked={editActive}
                          onChange={(e) => setEditActive(e.target.checked)}
                          className="h-4 w-4 accent-[#111111]"
                        />
                        Active
                      </label>
                      <button
                        type="button"
                        onClick={() => saveEdit(cat.id)}
                        className="inline-flex h-11 w-11 items-center justify-center border border-[#111111] bg-[#111111] text-white"
                        aria-label="Save category"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId("")}
                        className="inline-flex h-11 w-11 items-center justify-center border border-[#D4D4D4] text-[#111111]"
                        aria-label="Cancel edit"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="min-w-0">
                      <p className="font-medium text-[#111111] break-words">{cat.name}</p>
                      <p className="text-xs text-[#666666]">
                        Order: {cat.order} · {cat.active ? "Active" : "Hidden"}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(cat)}
                        className="inline-flex h-11 w-11 items-center justify-center border border-[#D4D4D4] text-[#111111] hover:border-[#111111]"
                        aria-label={`Edit ${cat.name}`}
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(cat)}
                        className="inline-flex h-11 w-11 items-center justify-center border border-[#D4D4D4] text-[#111111] hover:bg-[#111111] hover:text-white"
                        aria-label={`Delete ${cat.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Category"
        message={
          deleteTarget
            ? `Delete category "${deleteTarget.name}"? Existing products using this category name will retain their text label until updated.`
            : ""
        }
        confirmLabel="Delete Category"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
