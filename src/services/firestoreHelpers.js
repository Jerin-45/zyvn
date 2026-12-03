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
  const rawMessage = err?.message || "";
  const rawDetail = [code ? `[${code}]` : "", rawMessage].filter(Boolean).join(" ");

  let formatted;
  if (code === "permission-denied") {
    formatted = new Error(
      `Firebase ${rawDetail || "[permission-denied]"} while trying to ${actionLabel}. Publish firebase/firestore.rules in Firebase Console (project zyvn-86f03) so your admin UID is authorized.`
    );
  } else if (code === "unavailable" || code === "deadline-exceeded") {
    formatted = new Error(
      `Firebase ${rawDetail || `[${code}]`} while trying to ${actionLabel}. Check your internet connection and verify Firestore Database (default) is active in Firebase Console.`
    );
  } else if (code === "unauthenticated") {
    formatted = new Error(
      `Firebase ${rawDetail || "[unauthenticated]"} — Your administrator session expired. Please sign in again.`
    );
  } else if (code === "failed-precondition") {
    formatted = new Error(
      `Firebase ${rawDetail || "[failed-precondition]"} while trying to ${actionLabel}. Check Firestore Database / index setup in Firebase Console.`
    );
  } else if (code === "invalid-argument") {
    formatted = new Error(
      rawDetail
        ? `Firebase ${rawDetail} while trying to ${actionLabel}.`
        : `Invalid data submitted while trying to ${actionLabel}.`
    );
  } else {
    formatted = new Error(rawDetail || `Failed to ${actionLabel}.`);
  }

  if (code) formatted.code = code;
  if (rawMessage) formatted.originalMessage = rawMessage;
  return formatted;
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
