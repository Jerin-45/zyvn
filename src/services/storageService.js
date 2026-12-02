import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from "firebase/storage";
import { storage, isFirebaseConfigured } from "../firebase/config";

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
];

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateImageFile(file) {
  if (!file) {
    return "No file selected.";
  }
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return `Unsupported file format (${file.type || "unknown"}). Use JPG, PNG, WebP, or AVIF.`;
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    return `Image "${file.name}" is ${sizeMb} MB. Maximum allowed size is 5 MB.`;
  }
  return null;
}

function sanitizeFileName(name) {
  return String(name || "image")
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]/g, "-")
    .replace(/-+/g, "-");
}

/**
 * Uploads a single validated image to Firebase Storage with progress callback.
 * Returns `{ url, path }`.
 */
export function uploadImageWithProgress(file, folder = "products", onProgress) {
  return new Promise((resolve, reject) => {
    if (!isFirebaseConfigured || !storage) {
      reject(new Error("Firebase Storage is not configured."));
      return;
    }

    const validationError = validateImageFile(file);
    if (validationError) {
      reject(new Error(validationError));
      return;
    }

    const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${sanitizeFileName(
      file.name
    )}`;
    const storagePath = `${folder}/${uniqueName}`;
    const storageRef = ref(storage, storagePath);

    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });

    task.on(
      "state_changed",
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress(pct);
        }
      },
      (err) => {
        if (err?.code === "storage/unauthorized") {
          reject(
            new Error(
              "Upload denied by Firebase Storage Rules. Ensure your account is verified as an administrator."
            )
          );
        } else {
          reject(new Error(err?.message || "Failed to upload image."));
        }
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve({ url, path: storagePath });
        } catch (urlErr) {
          reject(new Error(urlErr?.message || "Uploaded image, but failed to retrieve URL."));
        }
      }
    );
  });
}

/**
 * Deletes an image from Firebase Storage by its storage path.
 * Ignores missing objects so cleanup never blocks Firestore operations.
 */
export async function deleteStorageImage(storagePath) {
  if (!storagePath || !storage || !isFirebaseConfigured) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch (err) {
    if (err?.code !== "storage/object-not-found") {
      console.warn("Storage image cleanup warning:", err?.message || err);
    }
  }
}
