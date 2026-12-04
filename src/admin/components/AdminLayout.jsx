import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate, Link } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  PlusSquare,
  FolderTree,
  Tag,
  Store,
  MessageCircle,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
  MoreHorizontal,
  Receipt,
  History,
  Boxes,
  Wallet,
  FileBarChart,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { BrandLogo } from "../../components/BrandLogo";

const ADMIN_NAV = [
  { label: "Dashboard", to: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Record Sale", to: "/admin/sales/new", icon: Receipt },
  { label: "Sales History", to: "/admin/sales", icon: History, end: true },
  { label: "Products", to: "/admin/products", icon: Package, end: true },
  { label: "Add Product", to: "/admin/products/new", icon: PlusSquare },
  { label: "Inventory", to: "/admin/inventory", icon: Boxes },
  { label: "Expenses", to: "/admin/expenses", icon: Wallet },
  { label: "Reports", to: "/admin/reports", icon: FileBarChart },
  { label: "Categories", to: "/admin/categories", icon: FolderTree },
  { label: "Offers", to: "/admin/offers", icon: Tag },
  { label: "Store Management", to: "/admin/stores", icon: Store },
  { label: "WhatsApp Settings", to: "/admin/whatsapp", icon: MessageCircle },
  { label: "Settings", to: "/admin/settings", icon: Settings },
];

const MOBILE_ADMIN_TABS = [
  { label: "Dashboard", to: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Record Sale", to: "/admin/sales/new", icon: Receipt },
  { label: "Products", to: "/admin/products", icon: Package, end: true },
];

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (e) => {
      if (e.key === "Escape") setSidebarOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", handleKey);
    };
  }, [sidebarOpen]);

  async function handleLogout() {
    await logout();
    navigate("/admin/login", { replace: true });
  }

  function renderSidebarContent(isCollapsed = false) {
    return (
      <div className="flex h-full flex-col justify-between bg-[#080808] text-white">
        <div>
          {/* Brand Header */}
          <div
            className={`flex h-16 items-center border-b border-[#1E1E1E] ${
              isCollapsed ? "justify-center px-3" : "justify-between px-5"
            }`}
          >
            {!isCollapsed && (
              <Link to="/admin/dashboard" className="flex items-center gap-3 min-w-0">
                <BrandLogo size="sm" />
                <span className="border border-[#2E2E2E] bg-[#141414] px-2 py-0.5 text-[9px] tracking-[0.2em] text-[#C5C5C5] uppercase">
                  Admin
                </span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden h-9 w-9 items-center justify-center text-[#A1A1A1] transition-colors hover:text-white lg:inline-flex"
            >
              {isCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="inline-flex h-11 w-11 items-center justify-center text-[#A1A1A1] hover:text-white lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav aria-label="Admin Navigation" className="space-y-1 px-2.5 py-5">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={Boolean(item.end)}
                  onClick={() => setSidebarOpen(false)}
                  title={isCollapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    `flex min-h-[44px] items-center gap-3 px-3.5 py-2.5 text-xs tracking-[0.16em] uppercase transition-colors duration-200 ${
                      isCollapsed ? "justify-center" : ""
                    } ${
                      isActive
                        ? "bg-white font-medium text-[#080808]"
                        : "text-[#A1A1A1] hover:bg-[#141414] hover:text-white"
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0 stroke-[1.6]" />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom User & Logout */}
        <div className="space-y-3 border-t border-[#1E1E1E] p-3.5">
          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            title={isCollapsed ? "Public Storefront" : undefined}
            className={`flex min-h-[44px] items-center border border-[#262626] bg-[#141414] px-3 py-2.5 text-[11px] tracking-[0.16em] text-[#C5C5C5] uppercase transition-colors hover:border-[#C5C5C5] hover:text-white ${
              isCollapsed ? "justify-center" : "justify-between"
            }`}
          >
            {!isCollapsed && <span>Public Storefront</span>}
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          </Link>

          {!isCollapsed && (
            <div className="px-1 text-[11px] text-[#A1A1A1]">
              <span className="block tracking-[0.14em] text-[#737373] uppercase">
                Signed In
              </span>
              <span className="mt-0.5 block truncate text-white/90">
                {user?.email || user?.uid}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            title={isCollapsed ? "Logout" : undefined}
            aria-label="Logout"
            className={`zyvn-btn flex min-h-[44px] w-full items-center gap-3 border border-[#2B2B2B] bg-transparent px-3 py-2.5 text-xs tracking-[0.18em] text-[#C5C5C5] uppercase hover:border-white hover:bg-white hover:text-[#080808] ${
              isCollapsed ? "justify-center" : ""
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0 stroke-[1.6]" />
            {!isCollapsed && <span>Logout</span>}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#F5F5F5] text-[#111111]">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[#1E1E1E] bg-[#080808] transition-[width] duration-200 lg:block ${
          sidebarCollapsed ? "w-20" : "w-64"
        }`}
      >
        <div className="sticky top-0 h-screen overflow-y-auto">
          {renderSidebarContent(sidebarCollapsed)}
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Administrator Menu">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] overflow-y-auto border-r border-[#1E1E1E] bg-[#080808]">
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Mobile / Status Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#E2E2E2] bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-[#E0E0E0] text-[#111111] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="truncate text-[11px] font-medium tracking-[0.2em] text-[#555555] uppercase">
              ZYVN Admin Console
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden text-xs text-[#666666] sm:inline">
              Live Firestore Sync
            </span>
            <span className="inline-block h-2 w-2 rounded-full bg-[#111111]" title="Live Firestore Sync" />
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Logout"
              className="inline-flex h-10 items-center gap-1.5 border border-[#E0E0E0] px-2.5 text-[10px] tracking-[0.14em] text-[#111111] uppercase hover:border-[#111111] lg:hidden"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden min-[380px]:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:p-6 sm:pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:p-8 lg:pb-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Admin Navigation Bar (< lg) */}
      <nav
        aria-label="Mobile administrator navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#1E1E1E] bg-[#080808]/95 pb-[env(safe-area-inset-bottom)] text-white backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid h-16 max-w-lg grid-cols-4">
          {MOBILE_ADMIN_TABS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={Boolean(item.end)}
                className={({ isActive }) =>
                  `relative flex min-h-[44px] flex-col items-center justify-center gap-1 px-1 text-[10px] tracking-[0.12em] uppercase transition-colors ${
                    isActive
                      ? "font-medium text-white"
                      : "text-[#A1A1A1] hover:text-white"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`absolute top-0 inset-x-5 h-[2px] transition-opacity ${
                        isActive ? "bg-white opacity-100" : "opacity-0"
                      }`}
                      aria-hidden="true"
                    />
                    <Icon className="h-5 w-5 stroke-[1.5]" />
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}

          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open more admin tools"
            className="flex min-h-[44px] flex-col items-center justify-center gap-1 px-1 text-[10px] tracking-[0.12em] text-[#A1A1A1] uppercase transition-colors hover:text-white"
          >
            <MoreHorizontal className="h-5 w-5 stroke-[1.5]" />
            <span>More</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
