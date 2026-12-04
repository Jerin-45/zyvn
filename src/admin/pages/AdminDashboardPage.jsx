import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  Boxes,
  Calendar,
  CheckCircle2,
  CreditCard,
  Loader2,
  Package,
  PackageX,
  Percent,
  Plus,
  Receipt,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { isFirebaseConfigured } from "../../firebase/config";
import { subscribeAllProducts } from "../../services/productService";
import { subscribeSales } from "../../services/salesService";
import { subscribeExpenses } from "../../services/expenseService";
import { subscribeInventoryMovements } from "../../services/inventoryService";
import { subscribeAdminSettings, subscribePublicSettings } from "../../services/settingsService";
import { formatProductPrice } from "../../utils/formatters";
import {
  CHANNEL_FILTER_OPTIONS,
  computeBusinessAnalytics,
  DATE_FILTER_OPTIONS,
} from "../../utils/analytics";
import { formatInrFromPaise, toLocalDateKey } from "../../utils/money";
import { DashboardCharts } from "../components/DashboardCharts";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

export function AdminDashboardPage() {
  useDocumentTitle("Business Analytics", "ZYVN Footwear Sales, Profit & Inventory Analytics.");

  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [movements, setMovements] = useState([]);
  const [publicSettings, setPublicSettings] = useState(null);
  const [lowStockThreshold, setLowStockThreshold] = useState(3);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [error, setError] = useState("");

  const [datePreset, setDatePreset] = useState("this_month");
  const [customStart, setCustomStart] = useState(toLocalDateKey());
  const [customEnd, setCustomEnd] = useState(toLocalDateKey());
  const [channelFilter, setChannelFilter] = useState("all");

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return () => {};
    }

    let loadedProducts = false;
    let loadedSales = false;

    const markReady = () => {
      if (loadedProducts && loadedSales) setLoading(false);
    };

    const timeoutId = setTimeout(() => {
      setLoading(false);
    }, 6000);

    const unsubProducts = subscribeAllProducts(
      (items) => {
        setProducts(items);
        setError("");
        loadedProducts = true;
        markReady();
      },
      (err) => {
        setError(err?.message || "Failed to load products from Firestore.");
        loadedProducts = true;
        markReady();
      }
    );

    const unsubSales = subscribeSales(
      (items) => {
        setSales(items);
        loadedSales = true;
        markReady();
      },
      (err) => {
        setError((prev) => prev || err?.message || "Failed to load sales.");
        loadedSales = true;
        markReady();
      }
    );

    const unsubExpenses = subscribeExpenses((items) => setExpenses(items), () => {});
    const unsubMovements = subscribeInventoryMovements((items) => setMovements(items), () => {});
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
      unsubSales();
      unsubExpenses();
      unsubMovements();
      unsubAdmin();
      unsubPublic();
    };
  }, []);

  const analytics = useMemo(
    () =>
      computeBusinessAnalytics({
        sales,
        expenses,
        products,
        movements,
        datePreset,
        customStart,
        customEnd,
        channelFilter,
        lowStockThreshold,
      }),
    [
      sales,
      expenses,
      products,
      movements,
      datePreset,
      customStart,
      customEnd,
      channelFilter,
      lowStockThreshold,
    ]
  );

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
          <code className="font-medium text-[#111111]">.env.local</code>.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center text-[#555555]">
        <Loader2 className="h-6 w-6 animate-spin text-[#111111]" />
        <p className="mt-3 text-xs tracking-[0.2em] uppercase">
          Loading Real-Time Business Analytics...
        </p>
      </div>
    );
  }

  const { kpis, charts } = analytics;
  const topSeller = kpis.bestSellingProducts[0];

  const analyticsCards = [
    {
      label: "Total Products Sold",
      value: kpis.totalProductsSold,
      icon: Package,
    },
    {
      label: "Completed Orders",
      value: kpis.totalCompletedOrders,
      icon: CheckCircle2,
    },
    {
      label: "Today's Sales",
      value: formatInrFromPaise(kpis.todaySalesPaise),
      icon: Calendar,
    },
    {
      label: "Monthly Sales",
      value: formatInrFromPaise(kpis.monthlySalesPaise),
      icon: BarChart3,
    },
    {
      label: "Total Sales Revenue",
      value: formatInrFromPaise(kpis.salesRevenuePaise),
      icon: Wallet,
    },
    {
      label: "Cost of Goods Sold",
      value: formatInrFromPaise(kpis.cogsPaise),
      icon: Receipt,
    },
    {
      label: "Gross Profit",
      value: formatInrFromPaise(kpis.grossProfitPaise),
      icon: TrendingUp,
    },
    {
      label: "Business Expenses",
      value: formatInrFromPaise(kpis.totalExpensesPaise),
      icon: TrendingDown,
    },
    {
      label: "Net Profit",
      value: formatInrFromPaise(kpis.netProfitPaise),
      icon: Wallet,
    },
    {
      label: "Gross Profit Margin",
      value: `${kpis.profitMarginPct}%`,
      icon: Percent,
    },
    {
      label: "Available Stock",
      value: `${kpis.availableStock} pairs`,
      icon: Boxes,
    },
    {
      label: "Low-Stock Products",
      value: kpis.lowStockCount,
      icon: AlertTriangle,
    },
    {
      label: "Out-of-Stock Products",
      value: kpis.outOfStockCount,
      icon: PackageX,
    },
    {
      label: "Best-Selling Product",
      value: topSeller ? `${topSeller.name} (${topSeller.unitsSold})` : "No sales yet",
      icon: Award,
      compactText: true,
    },
  ];

  return (
    <div className="space-y-7 animate-zyvn-fade-up">
      {/* Header & Quick Actions */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E2E2E2] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] tracking-[0.24em] text-[#666666] uppercase">
            Real-Time Business Intelligence · {analytics.bounds.label}
          </p>
          <h1 className="mt-1 font-serif text-3xl text-[#111111] sm:text-4xl">
            Business Analytics Dashboard
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/admin/sales/new"
            className="zyvn-btn inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#111111] bg-[#111111] px-5 py-2.5 text-xs font-medium tracking-[0.18em] text-white uppercase hover:bg-[#2A2A2A]"
          >
            <Receipt className="h-4 w-4" />
            <span>Record Sale</span>
          </Link>
          <Link
            to="/admin/products/new"
            className="zyvn-btn inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#111111] bg-white px-5 py-2.5 text-xs font-medium tracking-[0.18em] text-[#111111] uppercase hover:bg-[#EFEFEF]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Product</span>
          </Link>
        </div>
      </div>

      {error && (
        <div role="alert" className="border border-[#111111] bg-white p-4 text-xs text-[#111111]">
          {error}
        </div>
      )}

      {/* Date Range & Sales Channel Filters */}
      <div className="grid grid-cols-1 gap-3 border border-[#E2E2E2] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="block text-[10px] tracking-[0.16em] text-[#555555] uppercase">
            Date Range Filter
          </label>
          <select
            value={datePreset}
            onChange={(e) => setDatePreset(e.target.value)}
            aria-label="Date range filter"
            className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111]"
          >
            {DATE_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] tracking-[0.16em] text-[#555555] uppercase">
            Store / Sales Channel
          </label>
          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            aria-label="Store or sales channel filter"
            className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111]"
          >
            {CHANNEL_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {datePreset === "custom" && (
          <>
            <div>
              <label className="block text-[10px] tracking-[0.16em] text-[#555555] uppercase">
                Start Date
              </label>
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111]"
              />
            </div>
            <div>
              <label className="block text-[10px] tracking-[0.16em] text-[#555555] uppercase">
                End Date
              </label>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-2 text-xs text-[#111111]"
              />
            </div>
          </>
        )}
      </div>

      {/* Cash vs Receivables vs Refunds Breakdown Strip */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="flex items-center justify-between border border-[#111111] bg-[#080808] p-4 text-white">
          <div>
            <span className="text-[10px] tracking-[0.16em] text-[#A1A1A1] uppercase">
              Actual Cash Received
            </span>
            <p className="mt-1 font-serif text-2xl">
              {formatInrFromPaise(kpis.cashReceivedPaise)}
            </p>
          </div>
          <CreditCard className="h-5 w-5 text-[#C5C5C5]" />
        </div>
        <div className="flex items-center justify-between border border-[#E2E2E2] bg-white p-4">
          <div>
            <span className="text-[10px] tracking-[0.16em] text-[#666666] uppercase">
              Pending Payments
            </span>
            <p className="mt-1 font-serif text-2xl text-[#111111]">
              {formatInrFromPaise(kpis.pendingPaymentsPaise)}
            </p>
          </div>
          <Receipt className="h-5 w-5 text-[#666666]" />
        </div>
        <div className="flex items-center justify-between border border-[#E2E2E2] bg-white p-4">
          <div>
            <span className="text-[10px] tracking-[0.16em] text-[#666666] uppercase">
              Refunds / Returns
            </span>
            <p className="mt-1 font-serif text-2xl text-[#111111]">
              {formatInrFromPaise(kpis.refundsPaise)}
            </p>
          </div>
          <TrendingDown className="h-5 w-5 text-[#666666]" />
        </div>
      </div>

      {/* 14 Analytics KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {analyticsCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="border border-[#E2E2E2] bg-white p-4 shadow-[0_4px_20px_-12px_rgba(0,0,0,0.08)] sm:p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[10px] leading-snug tracking-[0.16em] text-[#555555] uppercase">
                  {card.label}
                </span>
                <Icon className="h-4 w-4 shrink-0 text-[#111111]" />
              </div>
              <p
                className={`mt-3 font-serif text-[#111111] ${
                  card.compactText
                    ? "truncate text-lg sm:text-xl"
                    : "text-2xl sm:text-3xl"
                }`}
                title={String(card.value)}
              >
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* 9 Recharts Visual Analytics */}
      <DashboardCharts charts={charts} />

      {/* Bottom Panels: Best Sellers + Low Stock + Recent Products */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Best-Selling Products */}
        <section className="border border-[#E2E2E2] bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-[#ECECEC] pb-4">
            <h2 className="font-serif text-2xl text-[#111111]">Best Sellers</h2>
            <Link
              to="/admin/reports"
              className="inline-flex items-center gap-1 text-xs tracking-[0.14em] text-[#111111] uppercase hover:underline"
            >
              <span>Reports</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {kpis.bestSellingProducts.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#666666]">
              Confirmed sales will automatically rank top-selling footwear here.
            </div>
          ) : (
            <ul className="divide-y divide-[#F0F0F0]">
              {kpis.bestSellingProducts.slice(0, 5).map((item) => (
                <li key={item.productId} className="flex items-center justify-between gap-3 py-3 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#111111]">{item.name}</p>
                    <p className="text-[#666666]">{item.unitsSold} pairs sold</p>
                  </div>
                  <span className="shrink-0 font-medium text-[#111111]">
                    {formatInrFromPaise(item.revenuePaise)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Low Stock Alert List */}
        <section className="border border-[#E2E2E2] bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-[#ECECEC] pb-4">
            <h2 className="font-serif text-2xl text-[#111111]">Low & Out of Stock</h2>
            <Link
              to="/admin/inventory"
              className="text-xs tracking-[0.14em] text-[#555555] uppercase hover:text-[#111111]"
            >
              Inventory →
            </Link>
          </div>

          {kpis.lowStockProducts.length === 0 && kpis.outOfStockProducts.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#666666]">
              All products currently have healthy stock above {lowStockThreshold} pairs.
            </div>
          ) : (
            <ul className="divide-y divide-[#F0F0F0]">
              {[...kpis.outOfStockProducts, ...kpis.lowStockProducts]
                .slice(0, 5)
                .map((product) => (
                  <li key={product.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                    <div className="min-w-0">
                      <Link
                        to={`/admin/products/${product.id}/edit`}
                        className="block truncate font-medium text-[#111111] hover:underline"
                      >
                        {product.name}
                      </Link>
                      <p className="text-[#666666]">
                        {product.totalStock <= 0
                          ? "Out of Stock"
                          : `${product.totalStock} pairs left`}
                      </p>
                    </div>
                    <Link
                      to="/admin/inventory"
                      className="shrink-0 border border-[#D4D4D4] px-2.5 py-1.5 text-[10px] tracking-[0.12em] uppercase hover:border-[#111111]"
                    >
                      Restock
                    </Link>
                  </li>
                ))}
            </ul>
          )}
        </section>

        {/* Recent Products */}
        <section className="border border-[#E2E2E2] bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-[#ECECEC] pb-4">
            <h2 className="font-serif text-2xl text-[#111111]">Catalogue Snapshot</h2>
            <Link
              to="/admin/products"
              className="inline-flex items-center gap-1 text-xs tracking-[0.14em] text-[#111111] uppercase hover:underline"
            >
              <span>All ({products.length})</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {products.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#666666]">
              No products in Firestore yet.
            </div>
          ) : (
            <ul className="divide-y divide-[#F0F0F0]">
              {products.slice(0, 5).map((product) => {
                const priceInfo = formatProductPrice(product, publicSettings);
                return (
                  <li key={product.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                    <div className="min-w-0">
                      <Link
                        to={`/admin/products/${product.id}/edit`}
                        className="block truncate font-medium text-[#111111] hover:underline"
                      >
                        {product.name}
                      </Link>
                      <p className="text-[#666666]">
                        {product.category} · {priceInfo.display}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 border px-2 py-0.5 text-[10px] uppercase ${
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
      </div>
    </div>
  );
}
