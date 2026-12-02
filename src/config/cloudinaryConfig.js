/**
 * Cloudinary Public Upload Configuration
 * --------------------------------------------------------------------------
 * Uses a restricted UNSIGNED upload preset (free Spark-compatible solution).
 * Never store or expose a Cloudinary API Secret in frontend environment vars.
 */

export const cloudinaryConfig = {
  cloudName: (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || "").trim(),
  uploadPreset: (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || "").trim(),
  folderPrefix: "zyvn",
  uploadTimeoutMs: 45000,
};

export const isCloudinaryConfigured = Boolean(
  cloudinaryConfig.cloudName &&
    cloudinaryConfig.uploadPreset &&
    !cloudinaryConfig.cloudName.startsWith("your_") &&
    !cloudinaryConfig.uploadPreset.startsWith("your_")
);
