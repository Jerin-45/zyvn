import { useEffect, useState } from "react";
import {
  UploadCloud,
  X,
  AlertCircle,
  Star,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { isCloudinaryConfigured } from "../../config/cloudinaryConfig";
import {
  uploadImageWithProgress,
  validateImageFile,
} from "../../services/storageService";

/**
 * Reusable Cloudinary Image Uploader
 * --------------------------------------------------------------------------
 * - Validates file type (JPG, PNG, WebP, AVIF) and max 5MB size before upload
 * - Displays immediate preview, real-time progress bar, retry & remove controls
 * - Automatically notifies parent via `onUploadingChange` while uploads are active
 */
export function ImageUploader({
  folder = "products",
  multiple = true,
  images = [], // array of { url, path }
  onChange,
  onMarkPathForDeletion,
  onUploadingChange,
  label = "Product Images",
  helperText = "Upload JPG, PNG, WebP, or AVIF images (max 5 MB each).",
}) {
  const [uploads, setUploads] = useState([]); // { id, file, name, previewUrl, progress, status: 'uploading' | 'error', error }
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    const active = uploads.some((u) => u.status === "uploading");
    if (onUploadingChange) onUploadingChange(active);
  }, [uploads, onUploadingChange]);

  async function executeUpload(item) {
    setUploads((prev) =>
      prev.map((u) =>
        u.id === item.id
          ? { ...u, status: "uploading", progress: 0, error: "" }
          : u
      )
    );

    try {
      const uploaded = await uploadImageWithProgress(item.file, folder, (pct) => {
        setUploads((prev) =>
          prev.map((u) => (u.id === item.id ? { ...u, progress: pct } : u))
        );
      });

      if (multiple) {
        onChange((prevImages) => [...prevImages, uploaded]);
      } else {
        if (images[0]?.path && onMarkPathForDeletion) {
          onMarkPathForDeletion(images[0].path);
        }
        onChange([uploaded]);
      }

      URL.revokeObjectURL(item.previewUrl);
      setUploads((prev) => prev.filter((u) => u.id !== item.id));
    } catch (err) {
      setUploads((prev) =>
        prev.map((u) =>
          u.id === item.id
            ? {
                ...u,
                status: "error",
                error: err?.message || `Failed to upload ${item.name}.`,
              }
            : u
        )
      );
    }
  }

  async function handleFileSelect(event) {
    const fileList = Array.from(event.target.files || []);
    event.target.value = "";
    if (fileList.length === 0) return;

    setValidationError("");
    const filesToProcess = multiple ? fileList : [fileList[0]];
    const queuedItems = [];

    for (const file of filesToProcess) {
      const errMsg = validateImageFile(file);
      if (errMsg) {
        setValidationError(errMsg);
        continue;
      }

      queuedItems.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        name: file.name,
        previewUrl: URL.createObjectURL(file),
        progress: 0,
        status: "uploading",
        error: "",
      });
    }

    if (queuedItems.length === 0) return;

    setUploads((prev) => [...prev, ...queuedItems]);
    await Promise.all(queuedItems.map((item) => executeUpload(item)));
  }

  function handleRetry(item) {
    executeUpload(item);
  }

  function handleDismissFailed(item) {
    URL.revokeObjectURL(item.previewUrl);
    setUploads((prev) => prev.filter((u) => u.id !== item.id));
  }

  function handleRemoveImage(index) {
    const target = images[index];
    if (target?.path && onMarkPathForDeletion) {
      onMarkPathForDeletion(target.path);
    }
    const next = images.filter((_, idx) => idx !== index);
    onChange(next);
  }

  function handleMakePrimary(index) {
    if (index === 0 || index >= images.length) return;
    const selected = images[index];
    const rest = images.filter((_, idx) => idx !== index);
    onChange([selected, ...rest]);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label className="block text-[11px] font-medium tracking-[0.2em] text-[#4A4A4A] uppercase">
          {label}
        </label>
        <span className="text-[11px] text-[#666666]">{helperText}</span>
      </div>

      {!isCloudinaryConfigured && (
        <div className="flex items-start gap-2.5 border border-[#111111] bg-[#F5F5F5] p-3.5 text-xs leading-relaxed text-[#111111]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-medium">Cloudinary Image Storage Required</p>
            <p className="mt-0.5 text-[#555555]">
              Set{" "}
              <code className="font-medium text-[#111111]">
                VITE_CLOUDINARY_CLOUD_NAME
              </code>{" "}
              and{" "}
              <code className="font-medium text-[#111111]">
                VITE_CLOUDINARY_UPLOAD_PRESET
              </code>{" "}
              in <code className="font-medium text-[#111111]">.env.local</code>{" "}
              (and GitHub Secrets) to enable image uploads.
            </p>
          </div>
        </div>
      )}

      {/* Dropzone / Gallery & Mobile Camera Pickers */}
      <div
        className={`flex flex-col items-center justify-center border border-dashed px-4 py-6 text-center transition-colors sm:px-6 sm:py-8 ${
          isCloudinaryConfigured
            ? "border-[#C5C5C5] bg-[#FAFAFA]"
            : "border-[#DEDEDE] bg-[#F8F8F8] opacity-65"
        }`}
      >
        <UploadCloud className="h-7 w-7 stroke-[1.4] text-[#111111]" />
        <p className="mt-2.5 text-xs font-medium tracking-[0.16em] text-[#111111] uppercase">
          {multiple ? "Upload Footwear Images" : "Upload Image"}
        </p>
        <p className="mt-1 text-xs text-[#666666]">
          JPG, PNG, WebP, or AVIF — up to 5 MB per file (auto-optimized)
        </p>

        <div className="mt-4 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
          <label
            className={`zyvn-btn inline-flex min-h-[44px] items-center justify-center border px-5 py-2.5 text-xs font-medium tracking-[0.16em] uppercase ${
              isCloudinaryConfigured
                ? "cursor-pointer border-[#111111] bg-[#111111] text-white hover:bg-[#2A2A2A]"
                : "cursor-not-allowed border-[#CCCCCC] bg-[#E5E5E5] text-[#666666]"
            }`}
          >
            <span>{multiple ? "Choose from Gallery" : "Choose Image"}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple={multiple}
              disabled={!isCloudinaryConfigured}
              onChange={handleFileSelect}
              className="sr-only"
            />
          </label>

          <label
            className={`zyvn-btn inline-flex min-h-[44px] items-center justify-center border px-5 py-2.5 text-xs tracking-[0.16em] uppercase md:hidden ${
              isCloudinaryConfigured
                ? "cursor-pointer border-[#111111] bg-white text-[#111111] hover:bg-[#EFEFEF]"
                : "cursor-not-allowed border-[#DEDEDE] bg-[#F5F5F5] text-[#888888]"
            }`}
          >
            <span>Use Camera</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              disabled={!isCloudinaryConfigured}
              onChange={handleFileSelect}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {validationError && (
        <div className="flex items-start gap-2.5 border border-[#111111] bg-[#F5F5F5] p-3 text-xs text-[#111111]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#111111]" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Active & Failed Upload Queue Previews */}
      {uploads.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {uploads.map((item) => (
            <div
              key={item.id}
              className="relative flex flex-col justify-between overflow-hidden border border-[#E0E0E0] bg-[#080808] p-2"
            >
              <img
                src={item.previewUrl}
                alt={item.name}
                className={`aspect-square w-full object-contain ${
                  item.status === "error" ? "opacity-45" : "opacity-75"
                }`}
              />

              {item.status === "uploading" ? (
                <div className="mt-2 space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-white">
                    <span className="inline-flex items-center gap-1 truncate">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Uploading
                    </span>
                    <span>{item.progress}%</span>
                  </div>
                  <div className="h-1 w-full bg-[#262626]">
                    <div
                      className="h-full bg-white transition-all duration-200"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                </div>
              ) : (
                <div className="mt-2 space-y-2 border-t border-[#262626] pt-2">
                  <p className="line-clamp-2 text-[10px] leading-snug text-[#C5C5C5]">
                    {item.error}
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleRetry(item)}
                      className="inline-flex items-center gap-1 border border-white bg-white px-2 py-1 text-[10px] font-medium tracking-[0.12em] text-[#080808] uppercase hover:bg-[#E5E5E5]"
                    >
                      <RotateCcw className="h-2.5 w-2.5" />
                      <span>Retry</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDismissFailed(item)}
                      aria-label="Remove failed upload"
                      className="inline-flex h-6 w-6 items-center justify-center text-[#A1A1A1] hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Uploaded Images Grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((img, index) => (
            <div
              key={`${img.url}-${index}`}
              className="group relative border border-[#E2E2E2] bg-[#080808]"
            >
              <div className="aspect-square w-full overflow-hidden p-2">
                <img
                  src={img.url}
                  alt={`Uploaded preview ${index + 1}`}
                  className="h-full w-full object-contain"
                />
              </div>

              <div className="flex items-center justify-between border-t border-[#262626] bg-[#141414] px-2.5 py-2">
                {multiple ? (
                  index === 0 ? (
                    <span className="inline-flex items-center gap-1 text-[10px] tracking-[0.14em] text-white uppercase">
                      <Star className="h-3 w-3 fill-white" />
                      Main
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleMakePrimary(index)}
                      className="text-[10px] tracking-[0.12em] text-[#C5C5C5] uppercase hover:text-white"
                    >
                      Set Main
                    </button>
                  )
                ) : (
                  <span className="text-[10px] tracking-[0.14em] text-[#C5C5C5] uppercase">
                    Banner
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => handleRemoveImage(index)}
                  aria-label="Remove image"
                  className="inline-flex h-9 w-9 items-center justify-center text-[#A1A1A1] transition-colors hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
