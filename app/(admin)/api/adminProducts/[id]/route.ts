
import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { adminDb, adminAuth } from "@/app/lib/firebaseAdmin";
import { FieldValue } from "firebase-admin/firestore";

const MAX_IMAGES = 3;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_NAME_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 2000;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const ALLOWED_CUSTOMIZATION_METHODS = [
  "normal",
  "embroidery",
  "sublimation",
] as const;

type CustomizationMethod =
  (typeof ALLOWED_CUSTOMIZATION_METHODS)[number];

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
 * Verify Firebase admin authentication.
 */
async function verifyAdmin(request: NextRequest) {
  const authorization = request.headers.get("Authorization");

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
    const decodedToken = await adminAuth.verifyIdToken(token);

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
      message: "Invalid or expired authentication token.",
    };
  }
}

/**
 * Convert Firestore Timestamp to ISO string.
 */
function formatTimestamp(value: any): string | null {
  if (!value) return null;

  if (typeof value.toDate === "function") {
    return value.toDate().toISOString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  return null;
}

/**
 * Format product data for API response.
 */
function formatProduct(id: string, data: any) {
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
    customizationMethod:
      data.customizationMethod || "normal",
    images,
    imageUrl: data.imageUrl || images[0] || null,
    createdAt: formatTimestamp(data.createdAt),
    updatedAt: formatTimestamp(data.updatedAt),
  };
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

  formData.append("image", buffer.toString("base64"));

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
 * Delete ImgBB images.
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
 * GET: Fetch one product using document ID.
 *
 * URL:
 * /api/adminProducts/[id]
 */
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    
    // 1. Verify admin
    const authResult = await verifyAdmin(request);

    if (!authResult.success) {
      return NextResponse.json(
        {
          success: false,
          message: authResult.message,
        },
        { status: authResult.status }
      );
    }

    // 2. Get dynamic ID
    const { id } = await context.params;

    if (!id || id.trim().length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Product ID is required.",
        },
        { status: 400 }
      );
    }

    // 3. Fetch Firestore document
    const productRef = adminDb
      .collection("products")
      .doc(id);

    const productSnapshot = await productRef.get();

    if (!productSnapshot.exists) {
      return NextResponse.json(
        {
          success: false,
          message: "Product not found.",
        },
        { status: 404 }
      );
    }

    // 4. Return product
    const product = formatProduct(
      productSnapshot.id,
      productSnapshot.data()
    );

    return NextResponse.json(
      {
        success: true,
        product,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

  } catch (error) {
    console.error("GET_ADMIN_PRODUCT_ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch product.",
      },
      { status: 500 }
    );
  }
}

/**
 * PATCH: Update an existing product.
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
    // ----------------------------------
    // 1. Verify admin authentication
    // ----------------------------------

    const authResult = await verifyAdmin(request);

    if (!authResult.success) {
      return NextResponse.json(
        {
          success: false,
          message: authResult.message,
        },
        { status: authResult.status }
      );
    }

    // ----------------------------------
    // 2. Get product ID
    // ----------------------------------

    const { id } = await context.params;

    if (!id || id.trim().length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Product ID is required.",
        },
        { status: 400 }
      );
    }

    // ----------------------------------
    // 3. Find existing product
    // ----------------------------------

    const productRef = adminDb
      .collection("products")
      .doc(id);

    const productSnapshot = await productRef.get();

    if (!productSnapshot.exists) {
      return NextResponse.json(
        {
          success: false,
          message: "Product not found.",
        },
        { status: 404 }
      );
    }

    const existingProduct = productSnapshot.data()!;

    // ----------------------------------
    // 4. Read FormData
    // ----------------------------------

    const formData = await request.formData();

    const name = formData.get("name");
    const priceValue = formData.get("price");
    const description = formData.get("description");

    const customizationMethod = formData.get(
      "customizationMethod"
    );

    const files = formData.getAll("images");

    // ----------------------------------
    // 5. Validate required fields
    // ----------------------------------

    if (
      typeof name !== "string" ||
      typeof priceValue !== "string" ||
      typeof description !== "string" ||
      typeof customizationMethod !== "string"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "All product fields are required.",
        },
        { status: 400 }
      );
    }

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();

    if (
      !trimmedName ||
      trimmedName.length > MAX_NAME_LENGTH
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Product name is required (maximum 100 characters).",
        },
        { status: 400 }
      );
    }

    if (
      !trimmedDescription ||
      trimmedDescription.length > MAX_DESCRIPTION_LENGTH
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Description is required (maximum 2000 characters).",
        },
        { status: 400 }
      );
    }

    // ----------------------------------
    // 6. Validate customization method
    // ----------------------------------

    if (
      !ALLOWED_CUSTOMIZATION_METHODS.includes(
        customizationMethod as CustomizationMethod
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid customization method.",
        },
        { status: 400 }
      );
    }

    const validatedCustomizationMethod =
      customizationMethod as CustomizationMethod;

    // ----------------------------------
    // 7. Validate price
    // ----------------------------------

    if (
      !/^\d+(?:\.\d{1,2})?$/.test(priceValue.trim())
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Please enter a valid price.",
        },
        { status: 400 }
      );
    }

    const price = Number(priceValue);

    if (
      !Number.isFinite(price) ||
      price <= 0 ||
      !Number.isSafeInteger(Math.round(price * 100))
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Please enter a valid product price.",
        },
        { status: 400 }
      );
    }

    // ----------------------------------
    // 8. Validate existing images
    // ----------------------------------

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
      return NextResponse.json(
        {
          success: false,
          message: "Existing product images are invalid.",
        },
        { status: 400 }
      );
    }

    // ----------------------------------
    // 9. Validate optional new images
    // ----------------------------------

    const imageValidationError = validateImages(files);

    if (imageValidationError) {
      return NextResponse.json(
        {
          success: false,
          message: imageValidationError,
        },
        { status: 400 }
      );
    }

    // ----------------------------------
    // 10. Upload new images if provided
    // ----------------------------------

    let imageUrls = existingImages;

    if (files.length > 0) {
      uploadedImages = [];

      // Sequential uploads ensure successful uploads
      // are tracked if a later upload fails.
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

    // ----------------------------------
    // 11. Prepare update data
    // ----------------------------------

    const updateData: Record<string, unknown> = {
      name: trimmedName,

      price,

      currency: "INR",

      description: trimmedDescription,

      customizationMethod: validatedCustomizationMethod,

      images: imageUrls,

      imageUrl: imageUrls[0],

      updatedAt: FieldValue.serverTimestamp(),
    };

    // Store ImgBB delete URLs for future image replacements.
    if (files.length > 0) {
      updateData.imageDeleteUrls = uploadedImages
        .map((image) => image.deleteUrl)
        .filter((url): url is string => Boolean(url));
    }

    // ----------------------------------
    // 12. Update Firestore
    // ----------------------------------

    await productRef.update(updateData);

    firestoreUpdated = true;

    revalidateTag("shop-products", "max");
    revalidateTag(`product:${id}`, "max");

    // ----------------------------------
    // 13. Delete previous ImgBB images
    // after successful Firestore update
    // ----------------------------------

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
          });
        })
      );
    }

    // ----------------------------------
    // 14. Fetch updated product
    // ----------------------------------

    const updatedSnapshot = await productRef.get();

    const updatedProduct = formatProduct(
      updatedSnapshot.id,
      updatedSnapshot.data()
    );

    // ----------------------------------
    // 15. Return success
    // ----------------------------------

    return NextResponse.json(
      {
        success: true,
        message: "Product updated successfully.",
        product: updatedProduct,
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("UPDATE_ADMIN_PRODUCT_ERROR:", error);

    // ----------------------------------
    // 16. Cleanup newly uploaded images
    // if Firestore update failed
    // ----------------------------------

    if (!firestoreUpdated && uploadedImages.length > 0) {
      await deleteImgBBImages(uploadedImages);
    }

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to update product.",
      },
      { status: 500 }
    );
  }
}
