import { supabase } from "./supabase";

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
];

export const MAX_IMAGE_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export type StorageBucket = "restaurant-images" | "food-images";

/**
 * Validates file MIME type and size limit before network transmission.
 */
export function validateImageFile(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: `Unsupported file type (${file.type || "unknown"}). Please upload a JPEG, PNG, WebP, GIF, or AVIF image.`,
    };
  }

  if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    const sizeInMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File is too large (${sizeInMb} MB). Maximum allowed size is 5 MB.`,
    };
  }

  return { valid: true };
}

/**
 * Sanitizes and generates a unique storage path for an uploaded image.
 */
export function generateStoragePath(
  file: File,
  prefix: string = "img",
  identifier?: string
): string {
  const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const cleanId = identifier
    ? identifier.toLowerCase().replace(/[^a-z0-9_-]/g, "-").slice(0, 32)
    : "upload";
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 7);

  return `${prefix}/${cleanId}-${timestamp}-${randomSuffix}.${extension}`;
}

/**
 * Extracts storage object path from a Supabase Storage public URL if applicable.
 */
export function extractPathFromPublicUrl(
  url: string,
  bucket: StorageBucket
): string | null {
  try {
    const marker = `/storage/v1/object/public/${bucket}/`;
    if (url.includes(marker)) {
      return url.split(marker)[1] || null;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Uploads an image to Supabase Storage with client-side validation and returns its public CDN URL.
 */
export async function uploadImageToStorage(
  file: File,
  bucket: StorageBucket,
  identifier?: string
): Promise<{ url: string; path: string }> {
  // 1. Client-side validation
  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  // 2. Path generation
  const prefix = bucket === "restaurant-images" ? "restaurants" : "dishes";
  const storagePath = generateStoragePath(file, prefix, identifier);

  // 3. Upload to Supabase Storage
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(storagePath, file, {
      cacheControl: "3600",
      upsert: true,
      contentType: file.type,
    });

  if (error) {
    if (
      error.message?.toLowerCase().includes("row-level security") ||
      error.message?.toLowerCase().includes("permission denied") ||
      error.message?.toLowerCase().includes("policy")
    ) {
      throw new Error(
        "Upload permission denied: Only authorized CraveCart administrators can upload images."
      );
    }
    throw new Error(`Upload failed: ${error.message}`);
  }

  // 4. Retrieve Public URL
  const {
    data: { publicUrl },
  } = supabase.storage.from(bucket).getPublicUrl(data.path);

  return {
    url: publicUrl,
    path: data.path,
  };
}

/**
 * Removes an image from Supabase Storage if it originated from our managed buckets.
 */
export async function deleteImageFromStorage(
  urlOrPath: string,
  bucket: StorageBucket
): Promise<boolean> {
  if (!urlOrPath) return false;

  // Determine relative object path
  const path = urlOrPath.startsWith("http")
    ? extractPathFromPublicUrl(urlOrPath, bucket)
    : urlOrPath;

  if (!path) {
    // URL was an external asset (e.g. unsplash); no storage removal necessary
    return true;
  }

  try {
    const { error } = await supabase.storage.from(bucket).remove([path]);
    if (error) {
      console.warn("Storage removal warning:", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn("Storage removal exception:", err);
    return false;
  }
}
