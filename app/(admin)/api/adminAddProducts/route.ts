
import { NextRequest, NextResponse } from "next/server";
import { adminDb, adminAuth } from "@/app/lib/firebaseAdmin";

import { FieldValue } from "firebase-admin/firestore";
import {
  isValidCustomizationForSection,
  normalizeCustomizationFilter,
  type ProductSection,
} from "@/app/types/shop";

const MAX_IMAGES = 3;

const MIN_IMAGES = 1;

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

type SleeveVariant =
  (typeof ALLOWED_SLEEVE_VARIANTS)[number];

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

/**

 * Upload image to ImgBB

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

      result.error?.message || "Failed to upload image to ImgBB."

    );

  }

  return {

    url: result.data.url,

    deleteUrl: result.data.delete_url || null,

    name: file.name,

  };

}

/**

 * Delete uploaded ImgBB images if Firestore saving fails.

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

 * POST: Add new product

 */

export async function POST(request: NextRequest) {

  let uploadedImages: UploadedImage[] = [];

  try {

    // ----------------------------------

    // 1. Verify Firebase authentication

    // ----------------------------------

    const authorization =

      request.headers.get("Authorization");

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

      decodedToken = await adminAuth.verifyIdToken(token);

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

    // ----------------------------------

    // 7. Validate image count

    // ----------------------------------

    if (

      files.length < MIN_IMAGES ||

      files.length > MAX_IMAGES

    ) {

      return NextResponse.json(

        {

          success: false,

          message: "Upload minimum 1 and maximum 3 images.",

        },

        { status: 400 }

      );

    }

    const imageFiles: File[] = [];

    for (const file of files) {

      if (!(file instanceof File)) {

        return NextResponse.json(

          {

            success: false,

            message: "Invalid image file.",

          },

          { status: 400 }

        );

      }

      // Check image format

      if (!ALLOWED_TYPES.includes(file.type)) {

        return NextResponse.json(

          {

            success: false,

            message: "Only JPG, PNG and WEBP images are allowed.",

          },

          { status: 400 }

        );

      }

      // Check file size

      if (

        file.size === 0 ||

        file.size > MAX_FILE_SIZE

      ) {

        return NextResponse.json(

          {

            success: false,

            message: "Each image must be smaller than 5MB.",

          },

          { status: 400 }

        );

      }

      imageFiles.push(file);

    }

    // ----------------------------------

    // 8. Upload images to ImgBB

    // ----------------------------------

    uploadedImages = await Promise.all(

      imageFiles.map((file) => uploadToImgBB(file))

    );

    const imageUrls = uploadedImages.map(

      (image) => image.url

    );

    // ----------------------------------

    // 9. Create Firestore product

    // ----------------------------------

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

      createdAt: FieldValue.serverTimestamp(),

      updatedAt: FieldValue.serverTimestamp(),

    };

    const productRef = await adminDb

      .collection("products")

      .add(productData);

   

    // ----------------------------------

    // 10. Return success response

    // ----------------------------------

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

    // ----------------------------------

    // 11. Cleanup uploaded images

    // if Firestore operation failed

    // ----------------------------------

    if (uploadedImages.length > 0) {

      await deleteImgBBImages(uploadedImages);

    }

    return NextResponse.json(

      {

        success: false,

        message:

          error instanceof Error

            ? error.message

            : "Internal server error.",

      },

      { status: 500 }

    );

  }

}
