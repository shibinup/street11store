import { NextRequest, NextResponse } from "next/server";
import {
  unstable_cache,
  revalidateTag,
} from "next/cache";
import { adminDb, adminAuth, FIREBASE_STORAGE_BUCKET } from "@/app/lib/firebaseAdmin";
import {
  deleteProductImagesFromStorage,
  deleteStoragePaths,
  extractStoragePathFromUrl,
  PRODUCT_IMAGE_MAX_COUNT,
  PRODUCT_IMAGE_MIN_COUNT,
  uploadProductImagesToStorage,
  validateProductImageFiles,
  type UploadedProductImage,
} from "@/app/lib/productStorageServer";
import { FieldValue } from "firebase-admin/firestore";
import {
  getShopPresetCacheTag,
  isValidCustomizationForSection,
  normalizeCustomizationFilter,
  normalizeProductSection,
  normalizeSleeveFilter,
  type ProductSection,
  type SleeveFilter,
} from "@/app/types/shop";

const MAX_NAME_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 2000;

const ALLOWED_SECTIONS = ["normal", "kids", "imported"] as const;
const ALLOWED_SLEEVE_VARIANTS = [
  "full-sleeve",
  "half-sleeve",
  "five-sleeve",
] as const;

type SleeveVariant = (typeof ALLOWED_SLEEVE_VARIANTS)[number];

const ADMIN_PRODUCTS_CACHE_TAG = "admin-products";
const HOME_PRODUCT_CACHE = "homeproducts";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

/**
 * Private API response.
 *
 * Prevents browser, CDN and shared HTTP response caching.
 * Does not disable the internal Next.js server data cache.
 */
function privateJson(
  data: unknown,
  status = 200
) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "Vary": "Authorization",
    },
  });
}

/**
 * Verify Firebase admin authentication.
 *
 * Authentication is performed on EVERY GET and PATCH request.
 */
async function verifyAdmin(request: NextRequest) {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return {
      success: false as const,
      status: 401,
      message: "Unauthorized. Please login.",
    };
  }

  const token = authorization.slice(7).trim();

  if (!token) {
    return {
      success: false as const,
      status: 401,
      message: "Authentication token is missing.",
    };
  }

  try {
    // true checks token revocation and disabled users.
    const decodedToken = await adminAuth.verifyIdToken(
      token,
      true
    );

    if (decodedToken.admin !== true) {
      return {
        success: false as const,
        status: 403,
        message: "Forbidden: admin only.",
      };
    }

    return {
      success: true as const,
      uid: decodedToken.uid,
    };
  } catch {
    return {
      success: false as const,
      status: 401,
      message: "Invalid, expired or revoked authentication token.",
    };
  }
}

/**
 * Convert Firestore Timestamp to ISO string.
 */
function formatTimestamp(value: unknown): string | null {
  if (!value) return null;

  if (
    typeof value === "object" &&
    "toDate" in value &&
    typeof (value as { toDate?: unknown }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  return null;
}

/**
 * Format product data for API response.
 */
function formatProduct(id: string, data: FirebaseFirestore.DocumentData) {
  const images = Array.isArray(data.images)
    ? data.images
    : data.imageUrl
      ? [data.imageUrl]
      : [];

  return {
    id,
    name: data.name || "",
    price: data.price || 0,
    currency: data.currency || "INR",
    description: data.description || "",
    section: normalizeProductSection(data.section),
    customizationMethod:
      data.customizationMethod || "normal",
    sleeveVariant: data.sleeveVariant || "full-sleeve",
    images,
    imageUrl: data.imageUrl || images[0] || null,
    createdAt: formatTimestamp(data.createdAt),
    updatedAt: formatTimestamp(data.updatedAt),
  };
}

/**
 * =========================================================
 * SECURE SERVER-SIDE CACHE
 * =========================================================
 *
 * Each product has an independent cache entry.
 *
 * Example:
 * product ID abc123 -> cache entry abc123
 * product ID xyz789 -> cache entry xyz789
 *
 * Cache duration:
 * stale:     5 minutes
 * revalidate: 7 days
 * expire:    7 days + 1 second
 *
 * This function does NOT receive a Firebase token.
 * It only receives the product ID.
 *
 * Authentication must happen before calling this function.
 */
async function getCachedProduct(productId: string) {
  const getProduct = unstable_cache(
    async () => {
      const productRef = adminDb
        .collection("products")
        .doc(productId);

      const snapshot = await productRef.get();

      if (!snapshot.exists) {
        return null;
      }

      const data = snapshot.data();

      if (!data) {
        return null;
      }

      return formatProduct(snapshot.id, data);
    },
    // Cache key (unique per product ID).
    ["admin-product", productId],
    {
      // 7 days.
      revalidate: 604800,

      // Product-specific cache tag.
      // Also shares the admin product-list invalidation tag.
      tags: [
        ADMIN_PRODUCTS_CACHE_TAG,
        `product:${productId}`,
      ],
    }
  );

  return getProduct();
}

/**
 * Invalidate product caches after successful update.
 *
 * expire: 0 forces the next request to fetch fresh data.
 * Only the affected section/sleeve shop preset tags are invalidated so
 * unrelated cached shop views stay warm.
 */
function invalidateProductCaches(
  productId: string,
  sections: ProductSection[],
  sleeves: SleeveFilter[]
) {
  revalidateTag(ADMIN_PRODUCTS_CACHE_TAG, {
    expire: 0,
  });

  revalidateTag(`product:${productId}`, {
    expire: 0,
  });

  revalidateTag(HOME_PRODUCT_CACHE, "max");
  revalidateTag(getShopPresetCacheTag("all"), "max");

  for (const section of new Set(sections)) {
    revalidateTag(getShopPresetCacheTag(`section:${section}`), "max");
  }

  for (const sleeve of new Set(sleeves)) {
    if (sleeve !== "all") {
      revalidateTag(getShopPresetCacheTag(`sleeve:${sleeve}`), "max");
    }
  }
}

/**
 * =========================================================
 * GET: Fetch one product by ID
 * =========================================================
 *
 * URL:
 * /api/adminProducts/[id]
 *
 * Security:
 * - Firebase authentication on every request.
 * - Admin custom claim on every request.
 *
 * Caching:
 * - Product data cached for 7 days.
 * - Separate cache for every product ID.
 * - No shared HTTP response caching.
 */
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    // 1. Verify admin on EVERY request.
    const authResult = await verifyAdmin(request);

    if (!authResult.success) {
      return privateJson(
        {
          success: false,
          message: authResult.message,
        },
        authResult.status
      );
    }

    // 2. Get product ID.
    const { id } = await context.params;

    if (!id || !id.trim() || id.includes("/")) {
      return privateJson(
        {
          success: false,
          message: "Valid product ID is required.",
        },
        400
      );
    }

    // 3. Get product from server-side cache.
    //
    // Cache hit:
    // No Firestore read.
    //
    // Cache miss:
    // Fetch from Firestore and cache the result.
    const product = await getCachedProduct(id);

    // 4. Check whether product exists.
    if (!product) {
      return privateJson(
        {
          success: false,
          message: "Product not found.",
        },
        404
      );
    }

    // 5. Return product.
    return privateJson({
      success: true,
      product,
    });

  } catch (error) {
    console.error("GET_ADMIN_PRODUCT_ERROR:", error);

    return privateJson(
      {
        success: false,
        message: "Failed to fetch product.",
      },
      500
    );
  }
}

/**
 * =========================================================
 * PATCH: Update an existing product
 * =========================================================
 *
 * URL:
 * /api/adminProducts/[id]
 *
 * Supports:
 * - Name
 * - Price
 * - Description
 * - Customization method
 * - Optional image replacement
 */
export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  let uploadedImages: UploadedProductImage[] = [];
  let firestoreUpdated = false;

  try {
    // 1. Verify admin authentication.
    const authResult = await verifyAdmin(request);

    if (!authResult.success) {
      return privateJson(
        {
          success: false,
          message: authResult.message,
        },
        authResult.status
      );
    }

    // 2. Get product ID.
    const { id } = await context.params;

    if (!id || !id.trim() || id.includes("/")) {
      return privateJson(
        {
          success: false,
          message: "Valid product ID is required.",
        },
        400
      );
    }

    // 3. Find existing product.
    const productRef = adminDb
      .collection("products")
      .doc(id);

    const productSnapshot = await productRef.get();

    if (!productSnapshot.exists) {
      return privateJson(
        {
          success: false,
          message: "Product not found.",
        },
        404
      );
    }

    const existingProduct = productSnapshot.data()!;

    // 4. Read FormData.
    const formData = await request.formData();

    const name = formData.get("name");
    const priceValue = formData.get("price");
    const description = formData.get("description");
    const rawSection = formData.get("section");

    const customizationMethod = formData.get(
      "customizationMethod"
    );
    const rawSleeveVariant = formData.get("sleeveVariant");
    const rawKeptImages = formData.get("keptImages");

    const files = formData.getAll("images");

    // 5. Validate required fields.
    if (
      typeof name !== "string" ||
      typeof priceValue !== "string" ||
      typeof description !== "string" ||
      typeof customizationMethod !== "string"
    ) {
      return privateJson(
        {
          success: false,
          message: "All product fields are required.",
        },
        400
      );
    }

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();

    if (
      !trimmedName ||
      trimmedName.length > MAX_NAME_LENGTH
    ) {
      return privateJson(
        {
          success: false,
          message:
            "Product name is required (maximum 100 characters).",
        },
        400
      );
    }

    if (
      !trimmedDescription ||
      trimmedDescription.length > MAX_DESCRIPTION_LENGTH
    ) {
      return privateJson(
        {
          success: false,
          message:
            "Description is required (maximum 2000 characters).",
        },
        400
      );
    }

    // 6. Validate section, customization method, and sleeve variant.
    const sectionInput =
      rawSection === null
        ? normalizeProductSection(existingProduct.section)
        : typeof rawSection === "string"
          ? rawSection.trim().toLowerCase()
          : "";

    if (!ALLOWED_SECTIONS.includes(sectionInput as ProductSection)) {
      return privateJson(
        {
          success: false,
          message: "Invalid product section.",
        },
        400
      );
    }

    const validatedSection = sectionInput as ProductSection;

    if (!isValidCustomizationForSection(customizationMethod, validatedSection)) {
      return privateJson(
        {
          success: false,
          message: "Invalid customization method.",
        },
        400
      );
    }

    const validatedCustomizationMethod =
      normalizeCustomizationFilter(customizationMethod);

    if (validatedCustomizationMethod === "all") {
      return privateJson(
        {
          success: false,
          message: "Invalid customization method.",
        },
        400
      );
    }

    const sleeveInput =
      rawSleeveVariant === null
        ? typeof existingProduct.sleeveVariant === "string" &&
          existingProduct.sleeveVariant
          ? existingProduct.sleeveVariant.trim().toLowerCase()
          : "full-sleeve"
        : typeof rawSleeveVariant === "string"
          ? rawSleeveVariant.trim().toLowerCase()
          : "";

    if (
      !ALLOWED_SLEEVE_VARIANTS.includes(sleeveInput as SleeveVariant)
    ) {
      return privateJson(
        {
          success: false,
          message: "Invalid sleeve variant.",
        },
        400
      );
    }

    const validatedSleeveVariant = sleeveInput as SleeveVariant;

    // 7. Validate price.
    if (
      !/^\d+(?:\.\d{1,2})?$/.test(priceValue.trim())
    ) {
      return privateJson(
        {
          success: false,
          message: "Please enter a valid price.",
        },
        400
      );
    }

    const price = Number(priceValue);

    if (
      !Number.isFinite(price) ||
      price <= 0 ||
      !Number.isSafeInteger(Math.round(price * 100))
    ) {
      return privateJson(
        {
          success: false,
          message: "Please enter a valid product price.",
        },
        400
      );
    }

    // 8. Validate existing images and optional keptImages list.
    const existingImages: string[] = Array.isArray(existingProduct.images)
      ? existingProduct.images.filter(
          (img): img is string => typeof img === "string" && img.length > 0
        )
      : typeof existingProduct.imageUrl === "string" && existingProduct.imageUrl
        ? [existingProduct.imageUrl]
        : [];

    const existingStoragePathsRaw: Array<string | null> = existingImages.map(
      (url, index) => {
        const stored =
          Array.isArray(existingProduct.imageStoragePaths) &&
          typeof existingProduct.imageStoragePaths[index] === "string"
            ? existingProduct.imageStoragePaths[index]
            : null;
        return (
          stored || extractStoragePathFromUrl(url, FIREBASE_STORAGE_BUCKET)
        );
      }
    );

    // Determine which existing images are retained vs removed.
    // - If `keptImages` is supplied, keep only those validated existing URLs + add new uploads.
    // - If `keptImages` is omitted (legacy client), uploading new files replaces all existing images.
    let keptPairs: Array<{ url: string; storagePath: string | null }> = [];
    let removedPairs: Array<{ url: string; storagePath: string | null }> = [];

    if (rawKeptImages !== null) {
      if (typeof rawKeptImages !== "string") {
        return privateJson(
          {
            success: false,
            message: "Invalid keptImages payload.",
          },
          400
        );
      }

      let parsedKept: unknown;
      try {
        parsedKept = JSON.parse(rawKeptImages);
      } catch {
        return privateJson(
          {
            success: false,
            message: "Invalid keptImages JSON.",
          },
          400
        );
      }

      if (
        !Array.isArray(parsedKept) ||
        !parsedKept.every((item) => typeof item === "string")
      ) {
        return privateJson(
          {
            success: false,
            message: "keptImages must be an array of image URLs.",
          },
          400
        );
      }

      const remainingIndices = new Set(existingImages.map((_, idx) => idx));
      for (const keptUrl of parsedKept) {
        const matchIdx = Array.from(remainingIndices).find(
          (idx) => existingImages[idx] === keptUrl
        );
        if (matchIdx === undefined) {
          return privateJson(
            {
              success: false,
              message: "keptImages contains an unrecognized product image.",
            },
            400
          );
        }
        remainingIndices.delete(matchIdx);
        keptPairs.push({
          url: existingImages[matchIdx],
          storagePath: existingStoragePathsRaw[matchIdx],
        });
      }

      removedPairs = Array.from(remainingIndices).map((idx) => ({
        url: existingImages[idx],
        storagePath: existingStoragePathsRaw[idx],
      }));
    } else if (files.length > 0) {
      removedPairs = existingImages.map((url, idx) => ({
        url,
        storagePath: existingStoragePathsRaw[idx],
      }));
    } else {
      keptPairs = existingImages.map((url, idx) => ({
        url,
        storagePath: existingStoragePathsRaw[idx],
      }));
    }

    // 9. Validate optional new images and combined count (1..3).
    const { error: imageValidationError, files: newImageFiles } =
      validateProductImageFiles(files, {
        min: 0,
        max: PRODUCT_IMAGE_MAX_COUNT - keptPairs.length,
      });

    if (imageValidationError) {
      return privateJson(
        {
          success: false,
          message: imageValidationError,
        },
        400
      );
    }

    const totalImageCount = keptPairs.length + newImageFiles.length;
    if (
      totalImageCount < PRODUCT_IMAGE_MIN_COUNT ||
      totalImageCount > PRODUCT_IMAGE_MAX_COUNT
    ) {
      return privateJson(
        {
          success: false,
          message: "Product must have between 1 and 3 images.",
        },
        400
      );
    }

    // 10. Upload new images to Firebase Cloud Storage if provided.
    if (newImageFiles.length > 0) {
      uploadedImages = await uploadProductImagesToStorage(newImageFiles, id);
    }

    const imageUrls = [
      ...keptPairs.map((item) => item.url),
      ...uploadedImages.map((image) => image.url),
    ];

    const finalStoragePaths = [
      ...keptPairs
        .map((item) => item.storagePath)
        .filter((p): p is string => Boolean(p)),
      ...uploadedImages.map((image) => image.storagePath),
    ];

    // 11. Prepare update data.
    const updateData: Record<string, unknown> = {
      name: trimmedName,
      price,
      currency: "INR",
      description: trimmedDescription,
      section: validatedSection,
      customizationMethod: validatedCustomizationMethod,
      sleeveVariant: validatedSleeveVariant,
      images: imageUrls,
      imageUrl: imageUrls[0],
      imageStoragePaths: finalStoragePaths,
      updatedAt: FieldValue.serverTimestamp(),
    };

    if (
      removedPairs.length > 0 &&
      "imageDeleteUrls" in existingProduct
    ) {
      updateData.imageDeleteUrls = FieldValue.delete();
    }

    // 12. Update Firestore.
    await productRef.update(updateData);

    firestoreUpdated = true;

    // 13. Immediately invalidate relevant server caches (both old and new section/sleeve).
    invalidateProductCaches(
      id,
      [normalizeProductSection(existingProduct.section), validatedSection],
      [normalizeSleeveFilter(existingProduct.sleeveVariant), validatedSleeveVariant]
    );

    // 14. Delete removed/replaced images from Firebase Cloud Storage after successful update.
    if (removedPairs.length > 0) {
      await deleteProductImagesFromStorage({
        storagePaths: removedPairs
          .map((item) => item.storagePath)
          .filter((p): p is string => Boolean(p)),
        imageUrls: removedPairs.map((item) => item.url),
      });
    }

    // 15. Fetch updated product.
    const updatedSnapshot = await productRef.get();

    const updatedData = updatedSnapshot.data();

    if (!updatedData) {
      throw new Error(
        "Product updated but could not be retrieved."
      );
    }

    const updatedProduct = formatProduct(
      updatedSnapshot.id,
      updatedData
    );

    // 16. Return success.
    return privateJson({
      success: true,
      message: "Product updated successfully.",
      product: updatedProduct,
    });

  } catch (error) {
    console.error("UPDATE_ADMIN_PRODUCT_ERROR:", error);

    // Cleanup newly uploaded images only if
    // Firestore update did not succeed.
    if (
      !firestoreUpdated &&
      uploadedImages.length > 0
    ) {
      await deleteStoragePaths(
        uploadedImages.map((image) => image.storagePath)
      );
    }

    return privateJson(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to update product.",
      },
      500
    );
  }
}