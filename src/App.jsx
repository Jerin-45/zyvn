import { lazy, Suspense, useEffect } from "react";
import { HashRouter, Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { AuthProvider } from "./context/AuthContext";
import { StoreDataProvider } from "./context/StoreDataContext";
import { CartProvider } from "./context/CartContext";
import { Layout } from "./components/Layout";
import { HomePage } from "./pages/HomePage";
import { ShopPage } from "./pages/ShopPage";
import { ProductDetailPage } from "./pages/ProductDetailPage";
import { OffersPage } from "./pages/OffersPage";
import { StoresPage } from "./pages/StoresPage";
import { AboutPage } from "./pages/AboutPage";
import { ContactPage } from "./pages/ContactPage";
import { CartPage } from "./pages/CartPage";
import { LegalPage } from "./pages/LegalPage";

import { ProtectedAdminRoute } from "./admin/components/ProtectedAdminRoute";
import { AdminLayout } from "./admin/components/AdminLayout";
import { AdminLoginPage } from "./admin/pages/AdminLoginPage";

const AdminDashboardPage = lazy(() =>
  import("./admin/pages/AdminDashboardPage").then((m) => ({
    default: m.AdminDashboardPage,
  }))
);
const AdminProductsPage = lazy(() =>
  import("./admin/pages/AdminProductsPage").then((m) => ({
    default: m.AdminProductsPage,
  }))
);
const AdminProductFormPage = lazy(() =>
  import("./admin/pages/AdminProductFormPage").then((m) => ({
    default: m.AdminProductFormPage,
  }))
);
const AdminRecordSalePage = lazy(() =>
  import("./admin/pages/AdminRecordSalePage").then((m) => ({
    default: m.AdminRecordSalePage,
  }))
);
const AdminSalesHistoryPage = lazy(() =>
  import("./admin/pages/AdminSalesHistoryPage").then((m) => ({
    default: m.AdminSalesHistoryPage,
  }))
);
const AdminExpensesPage = lazy(() =>
  import("./admin/pages/AdminExpensesPage").then((m) => ({
    default: m.AdminExpensesPage,
  }))
);
const AdminInventoryPage = lazy(() =>
  import("./admin/pages/AdminInventoryPage").then((m) => ({
    default: m.AdminInventoryPage,
  }))
);
const AdminReportsPage = lazy(() =>
  import("./admin/pages/AdminReportsPage").then((m) => ({
    default: m.AdminReportsPage,
  }))
);
const AdminCategoriesPage = lazy(() =>
  import("./admin/pages/AdminCategoriesPage").then((m) => ({
    default: m.AdminCategoriesPage,
  }))
);
const AdminOffersPage = lazy(() =>
  import("./admin/pages/AdminOffersPage").then((m) => ({
    default: m.AdminOffersPage,
  }))
);
const AdminStoresPage = lazy(() =>
  import("./admin/pages/AdminStoresPage").then((m) => ({
    default: m.AdminStoresPage,
  }))
);
const AdminWhatsAppPage = lazy(() =>
  import("./admin/pages/AdminWhatsAppPage").then((m) => ({
    default: m.AdminWhatsAppPage,
  }))
);
const AdminSettingsPage = lazy(() =>
  import("./admin/pages/AdminSettingsPage").then((m) => ({
    default: m.AdminSettingsPage,
  }))
);

function AdminLoadingFallback() {
  return (
    <div className="flex min-h-[45vh] items-center justify-center">
      <Loader2 className="h-6 w-6 animate-spin text-[#111111]" />
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
      <p className="text-[11px] tracking-[0.28em] text-[#C5C5C5] uppercase">404</p>
      <h1 className="mt-3 font-serif text-4xl text-white">Page Not Found</h1>
      <p className="mt-3 text-sm text-[#A1A1A1]">
        The page you requested could not be found.
      </p>
      <Link
        to="/"
        className="zyvn-btn mt-8 inline-flex border border-white bg-white px-7 py-3 text-xs font-medium tracking-[0.2em] text-[#080808] uppercase hover:bg-[#E5E5E5]"
      >
        Return Home
      </Link>
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <StoreDataProvider>
        <CartProvider>
          <HashRouter>
            <ScrollToTop />
            <Routes>
              {/* Public ZYVN Storefront */}
              <Route element={<Layout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/shop" element={<ShopPage />} />
                <Route path="/product/:id" element={<ProductDetailPage />} />
                <Route path="/offers" element={<OffersPage />} />
                <Route path="/stores" element={<StoresPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/privacy-policy" element={<LegalPage type="privacy" />} />
                <Route path="/terms" element={<LegalPage type="terms" />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>

              {/* Private Admin Authentication */}
              <Route path="/admin/login" element={<AdminLoginPage />} />

              {/* Protected Admin Management Console */}
              <Route
                path="/admin"
                element={
                  <ProtectedAdminRoute>
                    <AdminLayout />
                  </ProtectedAdminRoute>
                }
              >
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route
                  path="dashboard"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminDashboardPage />
                    </Suspense>
                  }
                />
                <Route
                  path="sales"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminSalesHistoryPage />
                    </Suspense>
                  }
                />
                <Route
                  path="sales/new"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminRecordSalePage />
                    </Suspense>
                  }
                />
                <Route
                  path="products"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminProductsPage />
                    </Suspense>
                  }
                />
                <Route
                  path="products/new"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminProductFormPage />
                    </Suspense>
                  }
                />
                <Route
                  path="products/:id/edit"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminProductFormPage />
                    </Suspense>
                  }
                />
                <Route
                  path="inventory"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminInventoryPage />
                    </Suspense>
                  }
                />
                <Route
                  path="expenses"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminExpensesPage />
                    </Suspense>
                  }
                />
                <Route
                  path="reports"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminReportsPage />
                    </Suspense>
                  }
                />
                <Route
                  path="categories"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminCategoriesPage />
                    </Suspense>
                  }
                />
                <Route
                  path="offers"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminOffersPage />
                    </Suspense>
                  }
                />
                <Route
                  path="stores"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminStoresPage />
                    </Suspense>
                  }
                />
                <Route
                  path="whatsapp"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminWhatsAppPage />
                    </Suspense>
                  }
                />
                <Route
                  path="settings"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminSettingsPage />
                    </Suspense>
                  }
                />
              </Route>
            </Routes>
          </HashRouter>
        </CartProvider>
      </StoreDataProvider>
    </AuthProvider>
  );
}

export default App;
