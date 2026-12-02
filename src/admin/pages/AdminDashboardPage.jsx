import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  CheckCircle2,
  FileEdit,
  Tag,
  Clock,
  AlertTriangle,
  Plus,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { isFirebaseConfigured } from "../../firebase/config";
import { useAuth } from "../../context/AuthContext";
import { subscribeAllProducts } from "../../services/productService";
import { subscribeAllOffers, computeOfferEffectiveStatus } from "../../services/offerService";
import { subscribeAdminSettings, subscribePublicSettings } from "../../services/settingsService";
import { formatProductPrice } from "../../utils/formatters";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

export function AdminDashboardPage() {
  useDocumentTitle("Admin Dashboard", "ZYVN Footwear Management Overview.");

  const { user, adminMethod } = useAuth();
  const [products, setProducts] = useState([]);
  const [offers, setOffers] = useState([]);
  const [publicSettings, setPublicSettings] = useState(null);
  const [lowStockThreshold, setLowStockThreshold] = useState(3);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return () => {};
    }

    let loadedProducts = false;
    let loadedOffers = false;

    const markLoaded = () => {
      if (loadedProducts && loadedOffers) setLoading(false);
    };

    // Prevent indefinite spinner if Firestore network/database is unreachable
    const timeoutId = setTimeout(() => {
      if (!loadedProducts || !loadedOffers) {
        setLoading(false);
        setError((prev) =>
          prev ||
          "Firestore is taking longer than expected to respond. Verify Firestore Database is created in Firebase Console (project zyvn-86f03) and rules are published."
        );
      }
    }, 6000);

    const unsubProducts = subscribeAllProducts(
      (items) => {
        setProducts(items);
        loadedProducts = true;
        markLoaded();
      },
      (err) => {
        setError(
          err?.code === "permission-denied"
            ? `Permission denied by Firestore rules. Create /admins/${user?.uid} with { active: true } in Firestore and publish firebase/firestore.rules.`
            : err?.message || "Failed to load products from Firestore."
        );
        loadedProducts = true;
        markLoaded();
      }
    );

    const unsubOffers = subscribeAllOffers(
      (items) => {
        setOffers(items);
        loadedOffers = true;
        markLoaded();
      },
      (err) => {
        setError(
          err?.code === "permission-denied"
            ? `Permission denied by Firestore rules. Create /admins/${user?.uid} with { active: true } in Firestore and publish firebase/firestore.rules.`
            : err?.message || "Failed to load offers from Firestore."
        );
        loadedOffers = true;
        markLoaded();
      }
    );

    const unsubAdmin = subscribeAdminSettings(
      (s) => setLowStockThreshold(s.lowStockThreshold ?? 3),
      () => {}
    );

    const unsubPublic = subscribePublicSettings(
      (s) => setPublicSettings(s),
      () => {}
    );

    return () => {
      clearTimeout(timeoutId);
      unsubProducts();
      unsubOffers();
      unsubAdmin();
      unsubPublic();
    };
  }, [user?.uid]);

  const stats = useMemo(() => {
    const totalProducts = products.length;
    const publishedProducts = products.filter((p) => p.status === "published").length;
    const draftProducts = products.filter((p) => p.status === "draft").length;

    const activeOffers = offers.filter(
      (o) => computeOfferEffectiveStatus(o) === "active"
    ).length;
    const expiredOffers = offers.filter(
      (o) => computeOfferEffectiveStatus(o) === "expired"
    ).length;

    const lowStockProducts = products.filter(
      (p) => p.sizes.length > 0 && p.totalStock <= lowStockThreshold
    );

    return {
      totalProducts,
      publishedProducts,
      draftProducts,
      activeOffers,
      expiredOffers,
      lowStockCount: lowStockProducts.length,
      lowStockProducts,
    };
  }, [products, offers, lowStockThreshold]);

  if (!isFirebaseConfigured) {
    return (
      <div className="border border-[#E2E2E2] bg-white p-8 space-y-4">
        <p className="text-[11px] tracking-[0.22em] text-[#666666] uppercase">
          Setup Required
        </p>
        <h1 className="font-serif text-3xl text-[#111111]">
          Firebase Is Not Configured Yet
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#555555]">
          Live store analytics will appear here once your Firebase Web configuration is added to{" "}
          <code className="font-medium text-[#111111]">.env.local</code> (for local development) or GitHub Repository Secrets (for GitHub Pages).
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center text-[#555555]">
        <Loader2 className="h-6 w-6 animate-spin text-[#111111]" />
        <p className="mt-3 text-xs tracking-[0.2em] uppercase">
          Loading Firestore Analytics...
        </p>
      </div>
    );
  }

  const statCards = [
    { label: "Total Products", value: stats.totalProducts, icon: Package },
    { label: "Published Products", value: stats.publishedProducts, icon: CheckCircle2 },
    { label: "Draft Products", value: stats.draftProducts, icon: FileEdit },
    { label: "Active Offers", value: stats.activeOffers, icon: Tag },
    { label: "Expired Offers", value: stats.expiredOffers, icon: Clock },
    {
      label: `Low-Stock Products (≤ ${lowStockThreshold})`,
      value: stats.lowStockCount,
      icon: AlertTriangle,
    },
  ];

  return (
    <div className="space-y-8 animate-zyvn-fade-up">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E2E2E2] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] tracking-[0.24em] text-[#666666] uppercase">
            Real-Time Overview
          </p>
          <h1 className="mt-1 font-serif text-3xl text-[#111111] sm:text-4xl">
            Dashboard
          </h1>
        </div>
        <Link
          to="/admin/products/new"
          className="zyvn-btn inline-flex items-center gap-2 border border-[#111111] bg-[#111111] px-5 py-3 text-xs font-medium tracking-[0.18em] text-white uppercase hover:bg-[#2A2A2A]"
        >
          <Plus className="h-4 w-4" />
          <span>Add Product</span>
        </Link>
      </div>

      {adminMethod === "uid_allowlist" && !error && (
        <div className="border border-[#D4D4D4] bg-white p-4 text-xs leading-relaxed text-[#4A4A4A]">
          Signed in via <code>VITE_ADMIN_UIDS</code>. For Firestore & Storage write permissions, ensure{" "}
          <code className="font-medium text-[#111111]">/admins/{user?.uid}</code> exists in Firestore with{" "}
          <code>{"{ active: true }"}</code>.
        </div>
      )}

      {error && (
        <div className="border border-[#D4D4D4] bg-white p-4 text-xs text-[#111111]">
          {error}
        </div>
      )}

      {/* KPI Grid (100% live Firestore metrics) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="border border-[#E2E2E2] bg-white p-6 shadow-[0_4px_20px_-12px_rgba(0,0,0,0.08)]"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] tracking-[0.18em] text-[#555555] uppercase">
                  {card.label}
                </span>
                <Icon className="h-4 w-4 text-[#111111]" />
              </div>
              <p className="mt-4 font-serif text-4xl text-[#111111]">{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* Two-Column Recent & Low-Stock Panels */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Products */}
        <section className="border border-[#E2E2E2] bg-white p-6">
          <div className="flex items-center justify-between border-b border-[#ECECEC] pb-4">
            <h2 className="font-serif text-2xl text-[#111111]">Recent Products</h2>
            <Link
              to="/admin/products"
              className="inline-flex items-center gap-1.5 text-xs tracking-[0.16em] text-[#111111] uppercase hover:text-[#555555]"
            >
              <span>Manage All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {products.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#666666]">
              No products in Firestore yet. Add your first footwear product to get started.
            </div>
          ) : (
            <ul className="divide-y divide-[#F0F0F0]">
              {products.slice(0, 5).map((product) => {
                const priceInfo = formatProductPrice(product, publicSettings);
                return (
                  <li key={product.id} className="flex items-center justify-between gap-4 py-3.5">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="h-12 w-12 shrink-0 border border-[#E2E2E2] bg-[#080808] p-1">
                        {product.images?.[0] ? (
                          <img
                            src={product.images[0]}
                            alt={product.name}
                            className="h-full w-full object-contain"
                          />
                        ) : null}
                      </div>
                      <div className="min-w-0">
                        <Link
                          to={`/admin/products/${product.id}/edit`}
                          className="block truncate text-sm font-medium text-[#111111] hover:underline"
                        >
                          {product.name}
                        </Link>
                        <p className="text-xs text-[#666666]">
                          {product.category} · {priceInfo.display}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 border px-2.5 py-1 text-[10px] tracking-[0.16em] uppercase ${
                        product.status === "published"
                          ? "border-[#111111] bg-[#111111] text-white"
                          : "border-[#D4D4D4] bg-[#F5F5F5] text-[#555555]"
                      }`}
                    >
                      {product.status}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Low Stock Alert List */}
        <section className="border border-[#E2E2E2] bg-white p-6">
          <div className="flex items-center justify-between border-b border-[#ECECEC] pb-4">
            <h2 className="font-serif text-2xl text-[#111111]">Low Stock Attention</h2>
            <Link
              to="/admin/settings"
              className="text-xs tracking-[0.16em] text-[#555555] uppercase hover:text-[#111111]"
            >
              Threshold: {lowStockThreshold}
            </Link>
          </div>

          {stats.lowStockProducts.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#666666]">
              No products currently below your low-stock threshold.
            </div>
          ) : (
            <ul className="divide-y divide-[#F0F0F0]">
              {stats.lowStockProducts.slice(0, 5).map((product) => (
                <li key={product.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div>
                    <Link
                      to={`/admin/products/${product.id}/edit`}
                      className="text-sm font-medium text-[#111111] hover:underline"
                    >
                      {product.name}
                    </Link>
                    <p className="text-xs text-[#666666]">
                      Total Stock: {product.totalStock} pairs
                    </p>
                  </div>
                  <Link
                    to={`/admin/products/${product.id}/edit`}
                    className="border border-[#D4D4D4] px-3 py-1.5 text-[11px] tracking-[0.14em] text-[#111111] uppercase hover:border-[#111111]"
                  >
                    Restock
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
