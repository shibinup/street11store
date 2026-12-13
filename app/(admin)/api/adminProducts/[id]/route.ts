import { NextRequest, NextResponse } from "next/server";
import {
  unstable_cache,
  revalidateTag,
} from "next/cache";
import { adminDb, adminAuth } from "@/app/lib/firebaseAdmin";
import { FieldValue } from "firebase-admin/firestore";
import {
  isValidCustomizationForSection,
  normalizeCustomizationFilter,
  normalizeProductSection,
  type ProductSection,
} from "@/app/types/shop";



const MAX_IMAGES = 3;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_NAME_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 2000;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const ALLOWED_SECTIONS = ["normal", "kids", "imported"] as const;
const ALLOWED_SLEEVE_VARIANTS = [
  "full-sleeve",
  "half-sleeve",
  "five-sleeve",
] as const;

type SleeveVariant = (typeof ALLOWED_SLEEVE_VARIANTS)[number];

const ADMIN_PRODUCTS_CACHE_TAG = "admin-products";
const SHOP_PRODUCTS_CACHE_TAG = "shop-products";
const HOME_PRODUCT_CACHE="homeproducts"

interface UploadedImage {
  url: string;
  deleteUrl: string | null;
  name: string;
}

interface ImgBBResponse {
  success: boolean;
  data?: {
    url: string;
    delete_url?: string;
  };
  error?: {
    message?: string;
  };
}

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
 * Upload image to ImgBB.
 */
async function uploadToImgBB(
  file: File
): Promise<UploadedImage> {
  const apiKey = process.env.IMGBB_API_KEY;

  if (!apiKey) {
    throw new Error("ImgBB API key is not configured.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  const formData = new FormData();

  formData.append(
    "image",
    buffer.toString("base64")
  );

  formData.append(
    "name",
    file.name.replace(/\.[^/.]+$/, "")
  );

  const response = await fetch(
    `https://api.imgbb.com/1/upload?key=${apiKey}`,
    {
      method: "POST",
      body: formData,
      signal: AbortSignal.timeout(30000),
      cache: "no-store",
    }
  );

  const result = (await response.json()) as ImgBBResponse;

  if (
    !response.ok ||
    !result.success ||
    !result.data?.url
  ) {
    throw new Error(
      result.error?.message ||
        "Failed to upload image to ImgBB."
    );
  }

  return {
    url: result.data.url,
    deleteUrl: result.data.delete_url || null,
    name: file.name,
  };
}

/**
 * Delete newly uploaded ImgBB images if Firestore update fails.
 */
async function deleteImgBBImages(
  images: UploadedImage[]
): Promise<void> {
  await Promise.allSettled(
    images.map(async (image) => {
      if (!image.deleteUrl) return;

      const response = await fetch(image.deleteUrl, {
        method: "GET",
        signal: AbortSignal.timeout(15000),
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(
          `Failed to delete ImgBB image: ${image.name}`
        );
      }
    })
  );
}

/**
 * Validate image files.
 */
function validateImages(files: FormDataEntryValue[]) {
  if (files.length > MAX_IMAGES) {
    return "Maximum 3 images are allowed.";
  }

  for (const file of files) {
    if (!(file instanceof File)) {
      return "Invalid image file.";
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return "Only JPG, PNG and WEBP images are allowed.";
    }

    if (
      file.size === 0 ||
      file.size > MAX_FILE_SIZE
    ) {
      return "Each image must be smaller than 5MB.";
    }
  }

  return null;
}

/**
 * Invalidate product caches after successful update.
 *
 * expire: 0 forces the next request to fetch fresh data.
 */
function invalidateProductCaches(productId: string) {
  revalidateTag(ADMIN_PRODUCTS_CACHE_TAG, {
    expire: 0,
  });

  revalidateTag(`product:${productId}`, {
    expire: 0,
  });


  
   revalidateTag(HOME_PRODUCT_CACHE, "max");

  // Existing public shop caches.
  revalidateTag(SHOP_PRODUCTS_CACHE_TAG, "max");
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
  let uploadedImages: UploadedImage[] = [];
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

    // 8. Validate existing images.
    const existingImages: string[] =
      Array.isArray(existingProduct.images)
        ? existingProduct.images
        : existingProduct.imageUrl
          ? [existingProduct.imageUrl]
          : [];

    if (
      existingImages.length < 1 ||
      existingImages.length > MAX_IMAGES
    ) {
      return privateJson(
        {
          success: false,
          message: "Existing product images are invalid.",
        },
        400
      );
    }

    // 9. Validate optional new images.
    const imageValidationError = validateImages(files);

    if (imageValidationError) {
      return privateJson(
        {
          success: false,
          message: imageValidationError,
        },
        400
      );
    }

    // 10. Upload new images if provided.
    let imageUrls = existingImages;

    if (files.length > 0) {
      uploadedImages = [];

      for (const file of files) {
        if (file instanceof File) {
          const uploaded = await uploadToImgBB(file);
          uploadedImages.push(uploaded);
        }
      }

      imageUrls = uploadedImages.map(
        (image) => image.url
      );
    }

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
      updatedAt: FieldValue.serverTimestamp(),
    };

    // Store ImgBB delete URLs for future replacements.
    if (files.length > 0) {
      updateData.imageDeleteUrls = uploadedImages
        .map((image) => image.deleteUrl)
        .filter((url): url is string => Boolean(url));
    }

    // 12. Update Firestore.
    await productRef.update(updateData);

    firestoreUpdated = true;

    // 13. Immediately invalidate relevant server caches.
    //
    // Next GET request will fetch fresh product data.
    invalidateProductCaches(id);

    // 14. Delete previous ImgBB images after successful update.
    if (files.length > 0) {
      const oldDeleteUrls: string[] =
        Array.isArray(existingProduct.imageDeleteUrls)
          ? existingProduct.imageDeleteUrls
          : [];

      await Promise.allSettled(
        oldDeleteUrls.map(async (url) => {
          await fetch(url, {
            method: "GET",
            signal: AbortSignal.timeout(15000),
            cache: "no-store",
          });
        })
      );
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
      await deleteImgBBImages(uploadedImages);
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