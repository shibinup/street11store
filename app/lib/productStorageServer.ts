import { randomUUID } from "node:crypto";
import { getDownloadURL } from "firebase-admin/storage";
import {
  adminStorage,
  FIREBASE_STORAGE_BUCKET,
} from "@/app/lib/firebaseAdmin";

export const PRODUCT_IMAGE_MAX_COUNT = 3;
export const PRODUCT_IMAGE_MIN_COUNT = 1;
export const PRODUCT_IMAGE_MAX_FILE_SIZE = 5 * 1024 * 1024;
export const PRODUCT_IMAGE_ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export interface UploadedProductImage {
  url: string;
  storagePath: string;
  name: string;
}

/**
 * Resolve the configured Firebase Cloud Storage bucket.
 */
export function getProductStorageBucket() {
  if (!FIREBASE_STORAGE_BUCKET) {
    throw new Error("Firebase Storage bucket is not configured.");
  }
  return adminStorage.bucket(FIREBASE_STORAGE_BUCKET);
}

/**
 * Validate uploaded product image files from FormData.
 */
export function validateProductImageFiles(
  entries: FormDataEntryValue[],
  options: { min?: number; max?: number } = {}
): { error: string | null; files: File[] } {
  const min = options.min ?? 0;
  const max = options.max ?? PRODUCT_IMAGE_MAX_COUNT;

  if (entries.length < min || entries.length > max) {
    if (min > 0 && max === PRODUCT_IMAGE_MAX_COUNT) {
      return {
        error: `Upload minimum ${min} and maximum ${max} images.`,
        files: [],
      };
    }
    return {
      error: `Maximum ${max} images are allowed.`,
      files: [],
    };
  }

  const files: File[] = [];

  for (const entry of entries) {
    if (!(entry instanceof File)) {
      return { error: "Invalid image file.", files: [] };
    }

    if (
      !PRODUCT_IMAGE_ALLOWED_TYPES.includes(
        entry.type as (typeof PRODUCT_IMAGE_ALLOWED_TYPES)[number]
      )
    ) {
      return {
        error: "Only JPG, PNG and WEBP images are allowed.",
        files: [],
      };
    }

    if (entry.size === 0 || entry.size > PRODUCT_IMAGE_MAX_FILE_SIZE) {
      return {
        error: "Each image must be smaller than 5MB.",
        files: [],
      };
    }

    files.push(entry);
  }

  return { error: null, files };
}

function sanitizeFileBaseName(fileName: string): string {
  const withoutExt = fileName.replace(/\.[^/.]+$/, "");
  const cleaned = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return cleaned || "product-image";
}

/**
 * Upload a single product image buffer to Firebase Cloud Storage and return its
 * tokenized Firebase download URL and storage path.
 */
export async function uploadProductImageToStorage(
  file: File,
  productId: string
): Promise<UploadedProductImage> {
  const bucket = getProductStorageBucket();
  const ext = MIME_TO_EXT[file.type] || "jpg";
  const safeBase = sanitizeFileBaseName(file.name);
  const safeProductId = productId.replace(/[^a-zA-Z0-9_-]/g, "") || "unassigned";
  const storagePath = `products/${safeProductId}/${randomUUID()}-${safeBase}.${ext}`;

  const buffer = Buffer.from(await file.arrayBuffer());
  const downloadToken = randomUUID();
  const storageFile = bucket.file(storagePath);

  await storageFile.save(buffer, {
    resumable: false,
    metadata: {
      contentType: file.type,
      cacheControl: "public, max-age=31536000, immutable",
      metadata: {
        firebaseStorageDownloadTokens: downloadToken,
        originalFileName: file.name,
        productId: safeProductId,
      },
    },
  });
   console.log("shibuuuu Image uploaded successfully and now going to call get download ");
  const url =
    `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/` +
    `${encodeURIComponent(storagePath)}?alt=media&token=${downloadToken}`;

 console.log("shibuuuuu Download URL generated successfully");
  return {
    url,
    storagePath,
    name: file.name,
  };
}

/**
 * Upload multiple product images to Firebase Cloud Storage.
 * Rolls back any already-uploaded files in the batch if one fails.
 */
export async function uploadProductImagesToStorage(
  files: File[],
  productId: string
): Promise<UploadedProductImage[]> {
  if (files.length === 0) return [];

  const settled = await Promise.allSettled(
    files.map((file) => uploadProductImageToStorage(file, productId))
  );

  const succeeded: UploadedProductImage[] = [];
  let firstError: unknown = null;

  for (const item of settled) {
    if (item.status === "fulfilled") {
      succeeded.push(item.value);
    } else if (!firstError) {
      firstError = item.reason;
    }
  }

  if (firstError) {
    if (succeeded.length > 0) {
      await deleteStoragePaths(succeeded.map((img) => img.storagePath));
    }
    throw firstError instanceof Error
      ? firstError
      : new Error("Failed to upload product images to Firebase Cloud Storage.");
  }

  return succeeded;
}

/**
 * Extract a Firebase Cloud Storage object path from a download URL or gs:// URI.
 * Returns null for non-Firebase external URLs (such as legacy ImgBB URLs).
 */
export function extractStoragePathFromUrl(
  rawUrl: string,
  expectedBucket?: string
): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("gs://")) {
    const withoutScheme = trimmed.slice(5);
    const slashIndex = withoutScheme.indexOf("/");
    if (slashIndex <= 0) return null;
    const bucket = withoutScheme.slice(0, slashIndex);
    const objectPath = withoutScheme.slice(slashIndex + 1);
    if (expectedBucket && bucket !== expectedBucket) return null;
    return objectPath || null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  // Standard Firebase Storage download URL:
  // https://firebasestorage.googleapis.com/v0/b/<bucket>/o/<encodedPath>?alt=media&token=...
  if (parsed.hostname === "firebasestorage.googleapis.com") {
    const match = parsed.pathname.match(/^\/v0\/b\/([^/]+)\/o\/(.+)$/);
    if (!match) return null;
    const bucket = decodeURIComponent(match[1]);
    if (expectedBucket && bucket !== expectedBucket) return null;
    return decodeURIComponent(match[2]);
  }

  // GCS public URL:
  // https://storage.googleapis.com/<bucket>/<objectPath>
  if (parsed.hostname === "storage.googleapis.com") {
    const parts = parsed.pathname.replace(/^\/+/, "").split("/");
    if (parts.length < 2) return null;
    const bucket = decodeURIComponent(parts[0]);
    if (expectedBucket && bucket !== expectedBucket) return null;
    return decodeURIComponent(parts.slice(1).join("/"));
  }

  return null;
}

/**
 * Delete explicit object paths from Firebase Cloud Storage, ignoring missing files.
 */
export async function deleteStoragePaths(
  paths: Iterable<string>
): Promise<void> {
  const uniquePaths = Array.from(
    new Set(
      Array.from(paths)
        .map((p) => p.trim().replace(/^\/+/, ""))
        .filter((p) => p.length > 0 && !p.includes(".."))
    )
  );

  if (uniquePaths.length === 0) return;

  const bucket = getProductStorageBucket();

  const results = await Promise.allSettled(
    uniquePaths.map((storagePath) =>
      bucket.file(storagePath).delete({ ignoreNotFound: true })
    )
  );

  results.forEach((result, idx) => {
    if (result.status === "rejected") {
      console.error(
        `FIREBASE_STORAGE_DELETE_ERROR (${uniquePaths[idx]}):`,
        result.reason
      );
    }
  });
}

/**
 * Delete product images from Firebase Cloud Storage given stored paths and/or URLs.
 */
export async function deleteProductImagesFromStorage(params: {
  storagePaths?: unknown;
  imageUrls?: unknown;
}): Promise<void> {
  const paths = new Set<string>();
  const bucketName = FIREBASE_STORAGE_BUCKET;

  if (Array.isArray(params.storagePaths)) {
    for (const entry of params.storagePaths) {
      if (typeof entry === "string" && entry.trim()) {
        paths.add(entry.trim());
      }
    }
  }

  const urlCandidates: string[] = [];
  if (Array.isArray(params.imageUrls)) {
    for (const entry of params.imageUrls) {
      if (typeof entry === "string" && entry.trim()) {
        urlCandidates.push(entry);
      }
    }
  } else if (typeof params.imageUrls === "string" && params.imageUrls.trim()) {
    urlCandidates.push(params.imageUrls);
  }

  for (const url of urlCandidates) {
    const extracted = extractStoragePathFromUrl(url, bucketName);
    if (extracted) {
      paths.add(extracted);
    }
  }

  await deleteStoragePaths(paths);
}
