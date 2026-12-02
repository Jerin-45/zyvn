import { useState } from "react";
import { NavLink, Outlet, useNavigate, Link } from "react-router-dom";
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
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { BrandLogo } from "../../components/BrandLogo";

const ADMIN_NAV = [
  { label: "Dashboard", to: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Products", to: "/admin/products", icon: Package },
  { label: "Add Product", to: "/admin/products/new", icon: PlusSquare },
  { label: "Categories", to: "/admin/categories", icon: FolderTree },
  { label: "Offers", to: "/admin/offers", icon: Tag },
  { label: "Store Management", to: "/admin/stores", icon: Store },
  { label: "WhatsApp Settings", to: "/admin/whatsapp", icon: MessageCircle },
  { label: "Settings", to: "/admin/settings", icon: Settings },
];

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/admin/login", { replace: true });
  }

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#080808] text-white">
      <div>
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-[#1E1E1E] px-6">
          <Link to="/admin/dashboard" className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <span className="border border-[#2E2E2E] bg-[#141414] px-2 py-0.5 text-[9px] tracking-[0.2em] text-[#C5C5C5] uppercase">
              Admin
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="text-[#A1A1A1] hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Admin Navigation" className="space-y-1 px-3 py-5">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/admin/products"}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 text-xs tracking-[0.16em] uppercase transition-colors duration-200 ${
                    isActive
                      ? "bg-white font-medium text-[#080808]"
                      : "text-[#A1A1A1] hover:bg-[#141414] hover:text-white"
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0 stroke-[1.6]" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom User & Logout */}
      <div className="border-t border-[#1E1E1E] p-4 space-y-3">
        <Link
          to="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between border border-[#262626] bg-[#141414] px-3.5 py-2.5 text-[11px] tracking-[0.16em] text-[#C5C5C5] uppercase transition-colors hover:border-[#C5C5C5] hover:text-white"
        >
          <span>Public Storefront</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>

        <div className="px-1 text-[11px] text-[#A1A1A1]">
          <span className="block tracking-[0.14em] uppercase text-[#737373]">
            Signed In
          </span>
          <span className="mt-0.5 block truncate text-white/90">
            {user?.email || user?.uid}
          </span>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="zyvn-btn flex w-full items-center gap-3 border border-[#2B2B2B] bg-transparent px-3.5 py-2.5 text-xs tracking-[0.18em] text-[#C5C5C5] uppercase hover:border-white hover:bg-white hover:text-[#080808]"
        >
          <LogOut className="h-4 w-4 stroke-[1.6]" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F5F5F5] text-[#111111]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#1E1E1E] bg-[#080808] lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {SidebarContent}
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 border-r border-[#1E1E1E] bg-[#080808]">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Mobile / Status Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E2E2E2] bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="inline-flex h-9 w-9 items-center justify-center border border-[#E0E0E0] text-[#111111] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-[11px] font-medium tracking-[0.22em] text-[#555555] uppercase">
              ZYVN Management Console
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-[#666666] sm:inline">
              Live Firestore Sync
            </span>
            <span className="inline-block h-2 w-2 rounded-full bg-[#111111]" />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
