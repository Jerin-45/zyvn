import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, Eye, EyeOff, Lock, ArrowLeft, Loader2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { BrandLogo } from "../../components/BrandLogo";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

export function AdminLoginPage() {
  useDocumentTitle("Admin Login", "Private ZYVN Administrator Portal.");

  const { user, isAdmin, loading, authError, isFirebaseConfigured, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && user && isAdmin) {
      navigate("/admin/dashboard", { replace: true });
    }
  }, [loading, user, isAdmin, navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;

    setError("");
    if (!email.trim() || !password) {
      setError("Please enter both your administrator email and password.");
      return;
    }

    try {
      setSubmitting(true);
      await login(email, password);
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      setError(err?.message || "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  }

  const displayError = error || authError;

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#080808] px-4 py-6 text-white sm:px-6 sm:py-10">
      <div className="mx-auto w-full max-w-md">
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center gap-2 text-xs tracking-[0.2em] text-[#A1A1A1] uppercase transition-colors hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Storefront</span>
        </Link>
      </div>

      {/* White Login Card on Black Background */}
      <div className="mx-auto my-6 w-full max-w-md animate-zyvn-fade-up border border-[#E2E2E2] bg-white p-6 text-[#111111] shadow-2xl sm:my-8 sm:p-9">
        <div className="border-b border-[#ECECEC] pb-6 text-center">
          <div className="flex justify-center">
            <BrandLogo size="md" tone="dark" />
          </div>
          <div className="mt-4 inline-flex items-center gap-2 border border-[#E0E0E0] bg-[#F5F5F5] px-3 py-1 text-[10px] font-medium tracking-[0.22em] text-[#4A4A4A] uppercase">
            <Lock className="h-3 w-3 text-[#111111]" />
            <span>Private Administrator Access</span>
          </div>
          <h1 className="mt-4 font-serif text-3xl font-normal text-[#111111]">
            Admin Sign In
          </h1>
          <p className="mt-1.5 text-xs text-[#555555]">
            Authorized ZYVN administrators only. Public registration is disabled.
          </p>
        </div>

        {!isFirebaseConfigured && (
          <div className="mt-6 border border-[#D4D4D4] bg-[#F5F5F5] p-4 text-xs leading-relaxed text-[#333333]">
            <p className="font-medium text-[#111111]">Firebase Configuration Required</p>
            <p className="mt-1 text-[#555555]">
              Create <code className="font-medium text-[#111111]">.env.local</code> from{" "}
              <code className="font-medium text-[#111111]">.env.example</code> with your Firebase Web App credentials (or configure GitHub Secrets) before signing in.
            </p>
          </div>
        )}

        {displayError && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-2.5 border border-[#111111] bg-[#F5F5F5] p-3.5 text-xs leading-relaxed text-[#111111]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#111111]" />
            <span>{displayError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          <div>
            <label
              htmlFor="admin-email"
              className="block text-[11px] font-medium tracking-[0.2em] text-[#4A4A4A] uppercase"
            >
              Administrator Email
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@zyvn.com"
              disabled={!isFirebaseConfigured || submitting}
              className="mt-2 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-4 py-3 text-sm text-[#111111] placeholder-[#888888] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none disabled:opacity-50"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-[11px] font-medium tracking-[0.2em] text-[#4A4A4A] uppercase"
            >
              Password
            </label>
            <div className="relative mt-2">
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                disabled={!isFirebaseConfigured || submitting}
                className="w-full border border-[#D4D4D4] bg-[#FAFAFA] py-3 pr-11 pl-4 text-sm text-[#111111] placeholder-[#888888] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-1.5 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center text-[#555555] hover:text-[#111111]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={!isFirebaseConfigured || submitting || loading}
            className="zyvn-btn flex min-h-[44px] w-full items-center justify-center gap-2 border border-[#111111] bg-[#111111] px-6 py-3.5 text-xs font-medium tracking-[0.22em] text-white uppercase hover:bg-[#2A2A2A] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Verifying...</span>
              </>
            ) : (
              <span>Sign In to Dashboard</span>
            )}
          </button>
        </form>
      </div>

      <p className="text-center text-[11px] text-[#737373]">
        ZYVN Footwear Private Admin System
      </p>
    </div>
  );
}
