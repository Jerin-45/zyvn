import { useEffect } from "react";
import { HashRouter, Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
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
import { AdminDashboardPage } from "./admin/pages/AdminDashboardPage";
import { AdminProductsPage } from "./admin/pages/AdminProductsPage";
import { AdminProductFormPage } from "./admin/pages/AdminProductFormPage";
import { AdminCategoriesPage } from "./admin/pages/AdminCategoriesPage";
import { AdminOffersPage } from "./admin/pages/AdminOffersPage";
import { AdminStoresPage } from "./admin/pages/AdminStoresPage";
import { AdminWhatsAppPage } from "./admin/pages/AdminWhatsAppPage";
import { AdminSettingsPage } from "./admin/pages/AdminSettingsPage";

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
                <Route path="dashboard" element={<AdminDashboardPage />} />
                <Route path="products" element={<AdminProductsPage />} />
                <Route path="products/new" element={<AdminProductFormPage />} />
                <Route path="products/:id/edit" element={<AdminProductFormPage />} />
                <Route path="categories" element={<AdminCategoriesPage />} />
                <Route path="offers" element={<AdminOffersPage />} />
                <Route path="stores" element={<AdminStoresPage />} />
                <Route path="whatsapp" element={<AdminWhatsAppPage />} />
                <Route path="settings" element={<AdminSettingsPage />} />
              </Route>
            </Routes>
          </HashRouter>
        </CartProvider>
      </StoreDataProvider>
    </AuthProvider>
  );
}

export default App;
