import { useState } from "react";
import { UploadCloud, X, AlertCircle, Star, Loader2 } from "lucide-react";
import {
  uploadImageWithProgress,
  validateImageFile,
} from "../../services/storageService";

/**
 * Reusable Firebase Storage Image Uploader
 * --------------------------------------------------------------------------
 * - Validates file type and max 5MB size before upload
 * - Displays immediate preview & upload progress percentage
 * - Tracks removed existing storage paths without deleting until parent save succeeds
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
  const [uploads, setUploads] = useState([]); // { id, name, previewUrl, progress, error }
  const [uploadError, setUploadError] = useState("");

  async function handleFileSelect(event) {
    const fileList = Array.from(event.target.files || []);
    event.target.value = "";
    if (fileList.length === 0) return;

    setUploadError("");
    if (onUploadingChange) onUploadingChange(true);
    const filesToProcess = multiple ? fileList : [fileList[0]];

    try {
      for (const file of filesToProcess) {
        const validationError = validateImageFile(file);
        if (validationError) {
          setUploadError(validationError);
          continue;
        }

        const tempId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const previewUrl = URL.createObjectURL(file);

        setUploads((prev) => [
          ...prev,
          { id: tempId, name: file.name, previewUrl, progress: 0 },
        ]);

        try {
          const uploaded = await uploadImageWithProgress(file, folder, (pct) => {
            setUploads((prev) =>
              prev.map((u) => (u.id === tempId ? { ...u, progress: pct } : u))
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
        } catch (err) {
          setUploadError(err?.message || `Failed to upload ${file.name}.`);
        } finally {
          URL.revokeObjectURL(previewUrl);
          setUploads((prev) => prev.filter((u) => u.id !== tempId));
        }
      }
    } finally {
      if (onUploadingChange) onUploadingChange(false);
    }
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

      {/* Dropzone / Picker */}
      <label className="flex cursor-pointer flex-col items-center justify-center border border-dashed border-[#C5C5C5] bg-[#FAFAFA] px-6 py-8 text-center transition-colors hover:border-[#111111] hover:bg-[#F5F5F5]">
        <UploadCloud className="h-7 w-7 stroke-[1.4] text-[#111111]" />
        <span className="mt-2.5 text-xs font-medium tracking-[0.16em] text-[#111111] uppercase">
          {multiple ? "Click to Upload Images" : "Click to Upload Image"}
        </span>
        <span className="mt-1 text-xs text-[#666666]">
          JPG, PNG, WebP, or AVIF — up to 5 MB per file
        </span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          multiple={multiple}
          onChange={handleFileSelect}
          className="sr-only"
        />
      </label>

      {uploadError && (
        <div className="flex items-start gap-2.5 border border-[#D4D4D4] bg-[#F5F5F5] p-3 text-xs text-[#111111]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#111111]" />
          <span>{uploadError}</span>
        </div>
      )}

      {/* Active Upload Progress Previews */}
      {uploads.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {uploads.map((item) => (
            <div
              key={item.id}
              className="relative overflow-hidden border border-[#E0E0E0] bg-[#080808] p-2"
            >
              <img
                src={item.previewUrl}
                alt={item.name}
                className="aspect-square w-full object-contain opacity-65"
              />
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
                  className="inline-flex h-6 w-6 items-center justify-center text-[#A1A1A1] transition-colors hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
