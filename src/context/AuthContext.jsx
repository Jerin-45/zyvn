import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth, isFirebaseConfigured } from "../firebase/config";
import { loginAdmin, logoutAdmin, verifyAdminUser } from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminMethod, setAdminMethod] = useState(null);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return () => {};
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setIsAdmin(false);
        setAdminMethod(null);
        setLoading(false);
        return;
      }

      try {
        const verification = await verifyAdminUser(firebaseUser);
        if (verification.isAdmin) {
          setUser(firebaseUser);
          setIsAdmin(true);
          setAdminMethod(verification.method);
          setAuthError("");
        } else {
          await logoutAdmin();
          setUser(null);
          setIsAdmin(false);
          setAdminMethod(null);
          setAuthError(
            "Access denied. This account is not authorized as a ZYVN administrator."
          );
        }
      } catch (err) {
        setUser(null);
        setIsAdmin(false);
        setAdminMethod(null);
        setAuthError(err?.message || "Failed to verify administrator permissions.");
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  async function login(email, password) {
    setAuthError("");
    const result = await loginAdmin(email, password);
    setUser(result.user);
    setIsAdmin(true);
    setAdminMethod(result.verification.method);
    return result;
  }

  async function logout() {
    await logoutAdmin();
    setUser(null);
    setIsAdmin(false);
    setAdminMethod(null);
    setAuthError("");
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin,
        adminMethod,
        loading,
        authError,
        isFirebaseConfigured,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
