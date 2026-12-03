import { Outlet, useLocation } from "react-router-dom";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { CartDrawer } from "./CartDrawer";
import { MobileBottomNav } from "./MobileBottomNav";

export function Layout() {
  const location = useLocation();

  return (
    <div className="flex min-h-screen flex-col bg-[#080808] text-white">
      <Navbar />
      <main className="flex-1">
        <div key={location.pathname} className="animate-zyvn-page">
          <Outlet />
        </div>
      </main>
      <Footer />
      <MobileBottomNav />
      <CartDrawer />
    </div>
  );
}
