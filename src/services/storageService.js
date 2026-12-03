import {
  cloudinaryConfig,
  isCloudinaryConfigured,
} from "../config/cloudinaryConfig";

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

/**
 * Injects Cloudinary automatic format & quality optimization (`f_auto,q_auto`)
 * and optional responsive width (`c_limit,w_<width>`) into standard Cloudinary
 * delivery URLs without altering aspect ratio.
 */
export function optimizeCloudinaryUrl(url, width = null) {
  if (!url || typeof url !== "string") return "";
  if (!url.includes("res.cloudinary.com") || !url.includes("/image/upload/")) {
    return url;
  }

  const widthTransform =
    Number.isFinite(Number(width)) && Number(width) > 0
      ? `,c_limit,w_${Math.round(Number(width))}`
      : "";

  if (url.includes("/image/upload/f_auto") || url.includes("/image/upload/q_auto")) {
    if (widthTransform && !url.includes(",w_") && !url.includes("/w_")) {
      return url.replace(
        "/image/upload/f_auto,q_auto/",
        `/image/upload/f_auto,q_auto${widthTransform}/`
      );
    }
    return url;
  }

  return url.replace(
    "/image/upload/",
    `/image/upload/f_auto,q_auto${widthTransform}/`
  );
}

/**
 * Generates a responsive `srcSet` string for Cloudinary product images across
 * mobile, tablet, laptop, and high-DPI desktop viewports.
 */
export function getCloudinarySrcSet(url, widths = [400, 768, 1200]) {
  if (
    !url ||
    typeof url !== "string" ||
    !url.includes("res.cloudinary.com") ||
    !url.includes("/image/upload/")
  ) {
    return "";
  }

  return widths
    .map((w) => `${optimizeCloudinaryUrl(url, w)} ${w}w`)
    .join(", ");
}

/**
 * Uploads a single validated image directly to Cloudinary using an unsigned
 * upload preset, with real-time progress events and timeout handling.
 * Returns `{ url, path }` where `path` is Cloudinary's `public_id`.
 */
export function uploadImageWithProgress(file, folder = "products", onProgress) {
  return new Promise((resolve, reject) => {
    if (!isCloudinaryConfigured) {
      reject(
        new Error(
          "Cloudinary is not configured yet. Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET in .env.local."
        )
      );
      return;
    }

    const validationError = validateImageFile(file);
    if (validationError) {
      reject(new Error(validationError));
      return;
    }

    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
      cloudinaryConfig.cloudName
    )}/image/upload`;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", cloudinaryConfig.uploadPreset);
    formData.append("folder", `${cloudinaryConfig.folderPrefix}/${folder}`);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint, true);
    xhr.timeout = cloudinaryConfig.uploadTimeoutMs;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0 && onProgress) {
        const pct = Math.min(99, Math.round((event.loaded / event.total) * 100));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        data = null;
      }

      if (xhr.status >= 200 && xhr.status < 300 && data?.secure_url) {
        if (onProgress) onProgress(100);
        resolve({
          url: optimizeCloudinaryUrl(data.secure_url),
          path: data.public_id || "",
        });
        return;
      }

      const apiMsg = data?.error?.message;
      if (xhr.status === 400 || xhr.status === 401 || xhr.status === 403) {
        reject(
          new Error(
            apiMsg ||
              "Cloudinary rejected the upload. Verify your Cloud Name and Unsigned Upload Preset settings."
          )
        );
        return;
      }

      reject(
        new Error(apiMsg || `Upload failed with status ${xhr.status}. Please retry.`)
      );
    };

    xhr.onerror = () => {
      reject(
        new Error(
          "Network error while uploading image to Cloudinary. Check your internet connection and retry."
        )
      );
    };

    xhr.ontimeout = () => {
      reject(
        new Error(
          "Image upload timed out after 45 seconds. Please check your connection or use a smaller image and retry."
        )
      );
    };

    xhr.send(formData);
  });
}

/**
 * Removes image reference safely.
 * Note: Unsigned client-side Cloudinary presets cannot securely delete remote
 * assets because Cloudinary destroy calls require the API Secret (kept server-side).
 */
export async function deleteStorageImage() {
  return;
}
