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
    <div className="flex min-h-screen flex-col justify-between bg-[#080808] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs tracking-[0.2em] text-[#A1A1A1] uppercase transition-colors hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Storefront</span>
        </Link>
      </div>

      <div className="mx-auto my-8 w-full max-w-md animate-zyvn-fade-up border border-[#242424] bg-[#141414] p-7 sm:p-9">
        <div className="border-b border-[#242424] pb-6 text-center">
          <div className="flex justify-center">
            <BrandLogo size="md" />
          </div>
          <div className="mt-4 inline-flex items-center gap-2 border border-[#2E2E2E] bg-[#080808] px-3 py-1 text-[10px] tracking-[0.24em] text-[#C5C5C5] uppercase">
            <Lock className="h-3 w-3" />
            <span>Private Administrator Access</span>
          </div>
          <h1 className="mt-4 font-serif text-3xl font-normal text-white">
            Admin Sign In
          </h1>
          <p className="mt-1.5 text-xs text-[#A1A1A1]">
            Authorized ZYVN administrators only. Public registration is disabled.
          </p>
        </div>

        {!isFirebaseConfigured && (
          <div className="mt-6 border border-[#3A3A3A] bg-[#080808] p-4 text-xs leading-relaxed text-[#C5C5C5]">
            <p className="font-medium text-white">Firebase Configuration Required</p>
            <p className="mt-1 text-[#A1A1A1]">
              Create <code className="text-white">.env.local</code> from{" "}
              <code className="text-white">.env.example</code> with your Firebase Web App credentials before signing in.
            </p>
          </div>
        )}

        {displayError && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-2.5 border border-[#444444] bg-[#080808] p-3.5 text-xs leading-relaxed text-white"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#C5C5C5]" />
            <span>{displayError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          <div>
            <label
              htmlFor="admin-email"
              className="block text-[11px] tracking-[0.2em] text-[#A1A1A1] uppercase"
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
              className="mt-2 w-full border border-[#2B2B2B] bg-[#080808] px-4 py-3 text-sm text-white placeholder-[#5C5C5C] focus:border-[#C5C5C5] focus:outline-none disabled:opacity-50"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-[11px] tracking-[0.2em] text-[#A1A1A1] uppercase"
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
                className="w-full border border-[#2B2B2B] bg-[#080808] py-3 pr-11 pl-4 text-sm text-white placeholder-[#5C5C5C] focus:border-[#C5C5C5] focus:outline-none disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-3 -translate-y-1/2 p-1 text-[#A1A1A1] hover:text-white"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={!isFirebaseConfigured || submitting || loading}
            className="zyvn-btn flex w-full items-center justify-center gap-2 border border-white bg-white px-6 py-3.5 text-xs font-medium tracking-[0.22em] text-[#080808] uppercase hover:bg-[#E5E5E5] disabled:cursor-not-allowed disabled:opacity-50"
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
