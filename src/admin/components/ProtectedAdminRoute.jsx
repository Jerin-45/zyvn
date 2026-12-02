import { Navigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export function ProtectedAdminRoute({ children }) {
  const { user, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#080808] text-white">
        <Loader2 className="h-6 w-6 animate-spin text-[#C5C5C5]" />
        <p className="mt-4 text-xs tracking-[0.24em] text-[#A1A1A1] uppercase">
          Verifying Administrator Access...
        </p>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  return children;
}
