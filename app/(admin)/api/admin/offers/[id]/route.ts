import { NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  privateAdminJson,
  verifyAdminRequest,
} from "@/app/lib/adminAuthServer";
import { adminDb } from "@/app/lib/firebaseAdmin";
import {
  buildFirestoreOfferUpdate,
  deleteOfferBannerImage,
  getOfferByIdLive,
  invalidateOffersCache,
  isCouponCodeTaken,
  OFFERS_COLLECTION,
  serializeAdminOfferDoc,
  uploadOfferBannerImage,
  validateOfferPayload,
} from "@/app/lib/offersServer";

interface RouteContext {
  params: Promise<{ id: string }>;
}

async function parsePatchRequest(req: NextRequest): Promise<{
  payload: Record<string, unknown>;
  bannerFile: File | null;
  removeBanner: boolean;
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

    const removeBanner =
      payload.removeBanner === "true" || payload.removeBanner === "1";

    return { payload, bannerFile, removeBanner };
  }

  const json = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const payload =
    json && typeof json === "object" && !Array.isArray(json) ? json : {};
  const removeBanner = payload.removeBanner === true || payload.removeBanner === "true";
  return { payload, bannerFile: null, removeBanner };
}

/**
 * GET /api/admin/offers/[id]
 */
export async function GET(req: NextRequest, context: RouteContext) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const cleanId = decodeURIComponent(id || "").trim();
    if (!cleanId || cleanId.includes("/")) {
      return privateAdminJson(
        { success: false, error: "Valid offer ID is required." },
        400
      );
    }

    const offer = await getOfferByIdLive(cleanId);
    if (!offer) {
      return privateAdminJson(
        { success: false, error: "Offer not found." },
        404
      );
    }

    return privateAdminJson({ success: true, offer });
  } catch (error) {
    console.error("ADMIN_OFFER_GET_ERROR:", error);
    return privateAdminJson(
      { success: false, error: "Failed to fetch offer." },
      500
    );
  }
}

/**
 * PATCH /api/admin/offers/[id]
 * Supports either a quick status toggle ({ isActive: boolean }) OR full offer edit.
 */
export async function PATCH(req: NextRequest, context: RouteContext) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) return auth.response;

  let uploadedStoragePath: string | null = null;
  let firestoreUpdated = false;

  try {
    const { id } = await context.params;
    const cleanId = decodeURIComponent(id || "").trim();
    if (!cleanId || cleanId.includes("/")) {
      return privateAdminJson(
        { success: false, error: "Valid offer ID is required." },
        400
      );
    }

    const offerRef = adminDb.collection(OFFERS_COLLECTION).doc(cleanId);
    const snap = await offerRef.get();
    if (!snap.exists || !snap.data()) {
      return privateAdminJson(
        { success: false, error: "Offer not found." },
        404
      );
    }

    const existing = serializeAdminOfferDoc(snap.id, snap.data()!);
    const { payload, bannerFile, removeBanner } = await parsePatchRequest(req);

    // Fast path: quick active/inactive toggle
    const keys = Object.keys(payload);
    if (
      !bannerFile &&
      !removeBanner &&
      keys.length === 1 &&
      keys[0] === "isActive" &&
      typeof payload.isActive === "boolean"
    ) {
      await offerRef.update({
        isActive: payload.isActive,
        updatedAt: FieldValue.serverTimestamp(),
      });
      invalidateOffersCache();

      return privateAdminJson({
        success: true,
        message: payload.isActive ? "Offer activated." : "Offer paused.",
        offer: {
          ...existing,
          isActive: payload.isActive,
          updatedAt: new Date().toISOString(),
        },
      });
    }

    const validated = validateOfferPayload(payload);
    if (!validated.ok) {
      return privateAdminJson(
        { success: false, error: validated.error },
        400
      );
    }

    if (validated.data.applyMode === "coupon" && validated.data.couponCode) {
      const taken = await isCouponCodeTaken(validated.data.couponCode, cleanId);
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

    const extra: Record<string, unknown> = {};
    let shouldDeleteOldBanner = false;

    if (bannerFile) {
      const uploaded = await uploadOfferBannerImage(bannerFile, cleanId);
      uploadedStoragePath = uploaded.storagePath;
      extra.bannerImageUrl = uploaded.url;
      extra.bannerImageStoragePath = uploaded.storagePath;
      shouldDeleteOldBanner = Boolean(
        existing.bannerImageStoragePath || existing.bannerImageUrl
      );
    } else if (removeBanner) {
      extra.bannerImageUrl = null;
      extra.bannerImageStoragePath = null;
      shouldDeleteOldBanner = Boolean(
        existing.bannerImageStoragePath || existing.bannerImageUrl
      );
    }

    const updateDoc = buildFirestoreOfferUpdate(validated.data, extra);
    await offerRef.update(updateDoc);
    firestoreUpdated = true;
    invalidateOffersCache();

    if (shouldDeleteOldBanner) {
      await deleteOfferBannerImage({
        storagePath: existing.bannerImageStoragePath,
        url: existing.bannerImageUrl,
      });
    }

    const refreshed = await offerRef.get();
    const updatedOffer = refreshed.data()
      ? serializeAdminOfferDoc(refreshed.id, refreshed.data()!)
      : existing;

    return privateAdminJson({
      success: true,
      message: "Offer updated successfully.",
      offer: updatedOffer,
    });
  } catch (error) {
    console.error("ADMIN_OFFER_UPDATE_ERROR:", error);
    if (!firestoreUpdated && uploadedStoragePath) {
      await deleteOfferBannerImage({ storagePath: uploadedStoragePath });
    }
    return privateAdminJson(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to update offer.",
      },
      500
    );
  }
}

/**
 * DELETE /api/admin/offers/[id]
 */
export async function DELETE(req: NextRequest, context: RouteContext) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const cleanId = decodeURIComponent(id || "").trim();
    if (!cleanId || cleanId.includes("/")) {
      return privateAdminJson(
        { success: false, error: "Valid offer ID is required." },
        400
      );
    }

    const offerRef = adminDb.collection(OFFERS_COLLECTION).doc(cleanId);
    const snap = await offerRef.get();
    if (!snap.exists || !snap.data()) {
      return privateAdminJson(
        { success: false, error: "Offer not found." },
        404
      );
    }

    const existing = serializeAdminOfferDoc(snap.id, snap.data()!);
    await offerRef.delete();
    invalidateOffersCache();

    if (existing.bannerImageStoragePath || existing.bannerImageUrl) {
      await deleteOfferBannerImage({
        storagePath: existing.bannerImageStoragePath,
        url: existing.bannerImageUrl,
      });
    }

    return privateAdminJson({
      success: true,
      message: "Offer deleted successfully.",
      offerId: cleanId,
    });
  } catch (error) {
    console.error("ADMIN_OFFER_DELETE_ERROR:", error);
    return privateAdminJson(
      { success: false, error: "Failed to delete offer." },
      500
    );
  }
}
