/**
 * Shared Cloud Firestore Helpers
 * --------------------------------------------------------------------------
 * Prevents Firestore calls from hanging indefinitely ("Saving...") when
 * network/WebChannel stalls or Firestore Database is unprovisioned, maps
 * Firebase error codes into actionable messages, and strips `undefined`.
 */

export function sanitizeFirestoreData(value) {
  if (value === undefined) return null;
  if (value === null) return null;
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => sanitizeFirestoreData(item));
  }
  if (
    typeof value === "object" &&
    value.constructor === Object
  ) {
    const clean = {};
    Object.entries(value).forEach(([key, val]) => {
      if (val !== undefined) {
        clean[key] = sanitizeFirestoreData(val);
      }
    });
    return clean;
  }
  return value;
}

export function formatFirestoreError(err, actionLabel = "complete Firestore operation") {
  const code = err?.code || "";
  if (code === "permission-denied") {
    return new Error(
      `Permission denied while trying to ${actionLabel}. Ensure firebase/firestore.rules is published in Firebase Console (project zyvn-86f03) and your admin UID is authorized.`
    );
  }
  if (code === "unavailable" || code === "deadline-exceeded") {
    return new Error(
      `Cloud Firestore is currently unreachable while trying to ${actionLabel}. Verify your internet connection and that Firestore Database (default) is created in Firebase Console.`
    );
  }
  if (code === "unauthenticated") {
    return new Error("Your administrator session expired. Please sign in again.");
  }
  if (code === "invalid-argument") {
    return new Error(
      err?.message || `Invalid data submitted while trying to ${actionLabel}.`
    );
  }
  return new Error(err?.message || `Failed to ${actionLabel}.`);
}

export async function withFirestoreTimeout(
  promise,
  actionLabel = "save to Firestore",
  timeoutMs = 15000
) {
  let timerId;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      reject(
        new Error(
          `Request timed out after ${Math.round(
            timeoutMs / 1000
          )}s while trying to ${actionLabel}. Check that Cloud Firestore Database is created and firebase/firestore.rules is published in project zyvn-86f03, then retry.`
        )
      );
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } catch (err) {
    throw formatFirestoreError(err, actionLabel);
  } finally {
    clearTimeout(timerId);
  }
}
