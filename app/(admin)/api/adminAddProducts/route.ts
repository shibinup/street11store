
import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { adminDb, adminAuth } from "@/app/lib/firebaseAdmin";
import {
  deleteStoragePaths,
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
  type ProductSection,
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

/**
 * POST: Add new product
 */
export async function POST(request: NextRequest) {
  let uploadedImages: UploadedProductImage[] = [];

  try {
    // 1. Verify Firebase authentication
    const authorization = request.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized. Please login.",
        },
        { status: 401 }
      );
    }

    const token = authorization.slice(7).trim();

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          message: "Authentication token is missing.",
        },
        { status: 401 }
      );
    }

    let decodedToken;

    try {
      decodedToken = await adminAuth.verifyIdToken(token, true);
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid or expired authentication token.",
        },
        { status: 401 }
      );
    }

    // ----------------------------------

    // 2. Verify admin permission

    // ----------------------------------

    if (decodedToken.admin !== true) {

      return NextResponse.json(

        {

          error: "Forbidden: admin only",

        },

        { status: 403 }

      );

    }

    // ----------------------------------

    // 3. Read form data

    // ----------------------------------

    const formData = await request.formData();

    const name = formData.get("name");

    const priceValue = formData.get("price");

    const description = formData.get("description");

    const rawSection = formData.get("section");

    const customizationMethod = formData.get(

      "customizationMethod"

    );

    const sleeveVariant = formData.get("sleeveVariant");

    const files = formData.getAll("images");

    // ----------------------------------

    // 4. Validate required fields

    // ----------------------------------

    if (

      typeof name !== "string" ||

      typeof priceValue !== "string" ||

      typeof description !== "string"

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

    // 5. Validate section & customization method

    // ----------------------------------

    const sectionInput =
      rawSection === null
        ? "normal"
        : typeof rawSection === "string"
          ? rawSection.trim().toLowerCase()
          : "";

    if (!ALLOWED_SECTIONS.includes(sectionInput as ProductSection)) {
      return NextResponse.json(
        {
          success: false,
          message: "Please select a valid product section.",
        },
        { status: 400 }
      );
    }

    const validatedSection = sectionInput as ProductSection;

    if (
      typeof customizationMethod !== "string" ||
      !isValidCustomizationForSection(customizationMethod, validatedSection)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Please select a valid customization method.",
        },
        { status: 400 }
      );
    }

    const validatedCustomizationMethod = normalizeCustomizationFilter(
      customizationMethod
    );

    if (validatedCustomizationMethod === "all") {
      return NextResponse.json(
        {
          success: false,
          message: "Please select a valid customization method.",
        },
        { status: 400 }
      );
    }

    // ----------------------------------
    // Validate sleeve variant
    // ----------------------------------

    if (
      typeof sleeveVariant !== "string" ||
      !ALLOWED_SLEEVE_VARIANTS.includes(sleeveVariant as SleeveVariant)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Please select a valid sleeve variant.",
        },
        { status: 400 }
      );
    }

    const validatedSleeveVariant = sleeveVariant as SleeveVariant;

    // ----------------------------------

    // 6. Validate price

    // ----------------------------------

    if (

      !/^\d+(?:\.\d{1,2})?$/.test(priceValue.trim())

    ) {

      return NextResponse.json(

        {

          success: false,

          message: "Size and price must be valid positive numbers.",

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

    // 7. Validate images
    const { error: imageValidationError, files: imageFiles } =
      validateProductImageFiles(files, {
        min: PRODUCT_IMAGE_MIN_COUNT,
        max: PRODUCT_IMAGE_MAX_COUNT,
      });

    if (imageValidationError) {
      return NextResponse.json(
        {
          success: false,
          message: imageValidationError,
        },
        { status: 400 }
      );
    }

    // 8. Pre-generate Firestore doc ID and upload images to Firebase Cloud Storage
    const productRef = adminDb.collection("products").doc();

    uploadedImages = await uploadProductImagesToStorage(
      imageFiles,
      productRef.id
    );

    const imageUrls = uploadedImages.map((image) => image.url);
    const imageStoragePaths = uploadedImages.map((image) => image.storagePath);

    // 9. Create Firestore product
    const productData = {
      name: trimmedName,
      price,
      currency: "INR",
      description: trimmedDescription,
      section: validatedSection,
      customizationMethod: validatedCustomizationMethod,
      sleeveVariant: validatedSleeveVariant,
      images: imageUrls,
      imageUrl: imageUrls[0],
      imageStoragePaths,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };

    await productRef.set(productData);

    // 10. Invalidate affected server caches (admin list, home drops, new product slot,
    // default shop view, and only the matching section/sleeve preset caches).
  
    // 11. Return success response
    return NextResponse.json(
      {
        success: true,
        message: "Product added successfully.",
        product: {
          id: productRef.id,
          name: trimmedName,
          price,
          currency: "INR",
          description: trimmedDescription,
          section: validatedSection,
          customizationMethod: validatedCustomizationMethod,
          sleeveVariant: validatedSleeveVariant,
          images: imageUrls,
          imageUrl: imageUrls[0],
          createdBy: decodedToken.uid,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("ADD_PRODUCT_ERROR:", error);

    // 11. Cleanup uploaded Firebase Storage images if Firestore operation failed
    if (uploadedImages.length > 0) {
      await deleteStoragePaths(
        uploadedImages.map((image) => image.storagePath)
      );
    }

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error ? error.message : "Internal server error.",
      },
      { status: 500 }
    );
  }
}
