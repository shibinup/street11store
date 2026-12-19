import { NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  privateAdminJson,
  verifyAdminRequest,
} from "@/app/lib/adminAuthServer";
import { adminDb } from "@/app/lib/firebaseAdmin";
import {
  deleteOfferBannerImage,
  invalidateOffersCache,
  isCouponCodeTaken,
  listAllAdminOffers,
  OFFERS_COLLECTION,
  serializeAdminOfferDoc,
  uploadOfferBannerImage,
  validateOfferPayload,
} from "@/app/lib/offersServer";

async function parseRequestBody(req: NextRequest): Promise<{
  payload: Record<string, unknown>;
  bannerFile: File | null;
}> {
  const contentType = req.headers.get("content-type") || "";
  if (contentType.includes("multipart/form-data")) {
    const formData = await req.formData();
    const payload: Record<string, unknown> = {};
    let bannerFile: File | null = null;

    for (const [key, value] of formData.entries()) {
      if (key === "bannerImage") {
        if (value instanceof File && value.size > 0) {
          bannerFile = value;
        }
        continue;
      }
      payload[key] = value;
    }

    return { payload, bannerFile };
  }

  const json = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  return {
    payload: json && typeof json === "object" && !Array.isArray(json) ? json : {},
    bannerFile: null,
  };
}

/**
 * GET /api/admin/offers
 * Returns all offers (active, scheduled, expired, inactive) for admin management.
 */
export async function GET(req: NextRequest) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) return auth.response;

  try {
    const offers = await listAllAdminOffers();
    return privateAdminJson({
      success: true,
      count: offers.length,
      offers,
    });
  } catch (error) {
    console.error("ADMIN_OFFERS_LIST_ERROR:", error);
    return privateAdminJson(
      { success: false, error: "Failed to load offers." },
      500
    );
  }
}

/**
 * POST /api/admin/offers
 * Creates a new offer (seasonal, flash sale, festival, clearance, bundle, custom, etc.).
 * Accepts either multipart/form-data (for optional banner upload) or application/json.
 */
export async function POST(req: NextRequest) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) return auth.response;

  let uploadedStoragePath: string | null = null;

  try {
    const { payload, bannerFile } = await parseRequestBody(req);
    const validated = validateOfferPayload(payload);

    if (!validated.ok) {
      return privateAdminJson(
        { success: false, error: validated.error },
        400
      );
    }

    if (validated.data.applyMode === "coupon" && validated.data.couponCode) {
      const taken = await isCouponCodeTaken(validated.data.couponCode);
      if (taken) {
        return privateAdminJson(
          {
            success: false,
            error: `Coupon code "${validated.data.couponCode}" is already used by another offer.`,
          },
          409
        );
      }
    }

    const offerRef = adminDb.collection(OFFERS_COLLECTION).doc();
    let bannerImageUrl: string | null = null;

    if (bannerFile) {
      const uploaded = await uploadOfferBannerImage(bannerFile, offerRef.id);
      bannerImageUrl = uploaded.url;
      uploadedStoragePath = uploaded.storagePath;
    }

    const docData = {
      ...validated.data,
      bannerImageUrl,
      bannerImageStoragePath: uploadedStoragePath,
      usageCount: 0,
      createdBy: auth.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };

    await offerRef.set(docData);
    invalidateOffersCache();

    const nowIso = new Date().toISOString();
    const createdOffer = serializeAdminOfferDoc(offerRef.id, {
      ...docData,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    return privateAdminJson(
      {
        success: true,
        message: "Offer created successfully.",
        offer: createdOffer,
      },
      201
    );
  } catch (error) {
    console.error("ADMIN_OFFER_CREATE_ERROR:", error);
    if (uploadedStoragePath) {
      await deleteOfferBannerImage({ storagePath: uploadedStoragePath });
    }
    return privateAdminJson(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to create offer.",
      },
      500
    );
  }
}
