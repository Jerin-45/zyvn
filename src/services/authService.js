import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db, allowedAdminUids, isFirebaseConfigured } from "../firebase/config";

function mapAuthError(err) {
  const code = err?.code || "";
  switch (code) {
    case "auth/invalid-email":
      return "Please enter a valid administrator email address.";
    case "auth/user-disabled":
      return "This administrator account has been disabled.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Invalid email or password. Please check your credentials and try again.";
    case "auth/too-many-requests":
      return "Too many failed login attempts. Please wait a few minutes before trying again.";
    case "auth/network-request-failed":
      return "Network error while contacting Firebase Authentication. Check your connection.";
    default:
      return err?.message || "Unable to sign in. Please try again.";
  }
}

/**
 * Verifies whether an authenticated Firebase user has administrator privileges.
 * Priority:
 * 1. Firebase Auth custom claim (`admin === true`)
 * 2. Server-side Firestore `/admins/{uid}` document (`active === true`)
 * 3. Explicit `VITE_ADMIN_UIDS` allowlist (only used if configured; Firestore rules still enforce server-side checks)
 */
export async function verifyAdminUser(user) {
  if (!user || !isFirebaseConfigured) {
    return { isAdmin: false, method: null, profile: null };
  }

  try {
    const tokenResult = await user.getIdTokenResult();
    if (tokenResult?.claims?.admin === true) {
      return {
        isAdmin: true,
        method: "custom_claim",
        profile: { uid: user.uid, email: user.email },
      };
    }
  } catch {
    // Continue to Firestore check
  }

  if (db) {
    try {
      const adminSnap = await getDoc(doc(db, "admins", user.uid));
      if (adminSnap.exists() && adminSnap.data()?.active === true) {
        return {
          isAdmin: true,
          method: "firestore_admins",
          profile: { uid: user.uid, email: user.email, ...adminSnap.data() },
        };
      }
    } catch {
      // Permission denied or network issue falls through
    }
  }

  if (allowedAdminUids.includes(user.uid)) {
    return {
      isAdmin: true,
      method: "uid_allowlist",
      profile: { uid: user.uid, email: user.email },
    };
  }

  return { isAdmin: false, method: null, profile: null };
}

export async function loginAdmin(email, password) {
  if (!isFirebaseConfigured || !auth) {
    throw new Error(
      "Firebase is not configured yet. Add your Firebase Web configuration in .env.local."
    );
  }

  let credential;
  try {
    credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  } catch (err) {
    throw new Error(mapAuthError(err));
  }

  const verification = await verifyAdminUser(credential.user);
  if (!verification.isAdmin) {
    await signOut(auth);
    throw new Error(
      "Access denied. This account is not authorized as a ZYVN administrator."
    );
  }

  return {
    user: credential.user,
    verification,
  };
}

export async function logoutAdmin() {
  if (!auth) return;
  await signOut(auth);
}
