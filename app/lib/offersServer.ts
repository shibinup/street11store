import "server-only";

import { randomUUID } from "node:crypto";
import { revalidateTag, unstable_cache } from "next/cache";
import { FieldValue, type DocumentData } from "firebase-admin/firestore";
import { adminDb, FIREBASE_STORAGE_BUCKET } from "@/app/lib/firebaseAdmin";
import { isOfferCurrentlyActive } from "@/app/lib/offersEngine";
import {
  deleteStoragePaths,
  extractStoragePathFromUrl,
  getProductStorageBucket,
  PRODUCT_IMAGE_ALLOWED_TYPES,
  PRODUCT_IMAGE_MAX_FILE_SIZE,
} from "@/app/lib/productStorageServer";
import {
  OFFER_ACCENT_THEMES,
  OFFER_APPLY_MODES,
  OFFER_DISCOUNT_TYPES,
  OFFER_SCOPES,
  OFFER_TYPES,
  normalizeCouponCode,
  sanitizeOfferHref,
  type AdminOfferRecord,
  type OfferAccentTheme,
  type OfferApplyMode,
  type OfferDiscountType,
  type OfferScope,
  type OfferSleeveVariant,
  type OfferType,
  type PublicOffer,
} from "@/app/types/offer";
import { sanitizeProductId } from "@/app/types/cart";
import {
  ALL_CUSTOMIZATION_METHODS,
  type ProductCustomizationMethod,
  type ProductSection,
} from "@/app/types/shop";

export const OFFERS_COLLECTION = "offers";
export const OFFERS_CACHE_TAG = "offers";
const OFFERS_CACHE_TTL_SECONDS = 300; // 5 minutes so timed start/end transitions promptly

const ALLOWED_SECTIONS: ProductSection[] = ["normal", "kids", "imported"];
const ALLOWED_SLEEVES: OfferSleeveVariant[] = [
  "full-sleeve",
  "half-sleeve",
  "five-sleeve",
];

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function toIsoStringOrNull(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const ms = Date.parse(trimmed);
    return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return new Date(value).toISOString();
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }
  if (typeof value === "object") {
    const obj = value as {
      toDate?: () => Date;
      _seconds?: number;
      seconds?: number;
    };
    if (typeof obj.toDate === "function") {
      try {
        return obj.toDate().toISOString();
      } catch {
        return null;
      }
    }
    const seconds = obj._seconds ?? obj.seconds;
    if (typeof seconds === "number" && Number.isFinite(seconds)) {
      return new Date(seconds * 1000).toISOString();
    }
  }
  return null;
}

function asNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number.parseFloat(value.trim());
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function asNullablePositiveNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = asNumber(value, Number.NaN);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.round(parsed * 100) / 100;
}

function asNullablePositiveInt(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = asNumber(value, Number.NaN);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.floor(parsed);
}

function mapStringArray<T extends string>(
  raw: unknown,
  allowed?: readonly T[]
): T[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: T[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const val = item.trim() as T;
    if (!val || seen.has(val)) continue;
    if (allowed && !allowed.includes(val)) continue;
    seen.add(val);
    cleaned.push(val);
  }
  return cleaned;
}

export function serializeAdminOfferDoc(
  id: string,
  data: DocumentData
): AdminOfferRecord {
  const offerType: OfferType = OFFER_TYPES.includes(data.offerType as OfferType)
    ? (data.offerType as OfferType)
    : "seasonal";

  const discountType: OfferDiscountType = OFFER_DISCOUNT_TYPES.includes(
    data.discountType as OfferDiscountType
  )
    ? (data.discountType as OfferDiscountType)
    : "percentage";

  const applyMode: OfferApplyMode = OFFER_APPLY_MODES.includes(
    data.applyMode as OfferApplyMode
  )
    ? (data.applyMode as OfferApplyMode)
    : "automatic";

  const scope: OfferScope = OFFER_SCOPES.includes(data.scope as OfferScope)
    ? (data.scope as OfferScope)
    : "all";

  const accentTheme: OfferAccentTheme = OFFER_ACCENT_THEMES.includes(
    data.accentTheme as OfferAccentTheme
  )
    ? (data.accentTheme as OfferAccentTheme)
    : "obsidian";

  return {
    id,
    title: String(data.title ?? "").trim() || "Special Offer",
    subtitle: String(data.subtitle ?? "").trim(),
    offerType,
    customLabel: String(data.customLabel ?? "").trim(),
    discountType,
    discountValue:
      discountType === "none" ? 0 : Math.max(0, asNumber(data.discountValue, 0)),
    maxDiscountAmount: asNullablePositiveNumber(data.maxDiscountAmount),
    minOrderValue: asNullablePositiveNumber(data.minOrderValue),
    applyMode,
    couponCode:
      applyMode === "coupon" ? normalizeCouponCode(data.couponCode) : null,
    scope,
    sections: mapStringArray<ProductSection>(data.sections, ALLOWED_SECTIONS),
    customizationMethods: mapStringArray<ProductCustomizationMethod>(
      data.customizationMethods,
      ALL_CUSTOMIZATION_METHODS
    ),
    sleeveVariants: mapStringArray<OfferSleeveVariant>(
      data.sleeveVariants,
      ALLOWED_SLEEVES
    ),
    productIds: Array.isArray(data.productIds)
      ? Array.from(
          new Set(
            data.productIds
              .map((p) => sanitizeProductId(p))
              .filter((p): p is string => Boolean(p))
          )
        )
      : [],
    bannerImageUrl:
      typeof data.bannerImageUrl === "string" && data.bannerImageUrl.trim()
        ? data.bannerImageUrl.trim()
        : null,
    bannerImageStoragePath:
      typeof data.bannerImageStoragePath === "string" &&
      data.bannerImageStoragePath.trim()
        ? data.bannerImageStoragePath.trim()
        : null,
    ctaText: String(data.ctaText ?? "").trim() || "Shop Offer",
    ctaHref: sanitizeOfferHref(data.ctaHref),
    accentTheme,
    showInBanner: Boolean(data.showInBanner),
    showInMarquee: Boolean(data.showInMarquee),
    priority: Math.floor(asNumber(data.priority, 0)),
    startsAt: toIsoStringOrNull(data.startsAt),
    endsAt: toIsoStringOrNull(data.endsAt),
    isActive: data.isActive !== false,
    usageLimit: asNullablePositiveInt(data.usageLimit),
    usageCount: Math.max(0, Math.floor(asNumber(data.usageCount, 0))),
    createdAt: toIsoStringOrNull(data.createdAt),
    updatedAt: toIsoStringOrNull(data.updatedAt),
    createdBy:
      typeof data.createdBy === "string" && data.createdBy.trim()
        ? data.createdBy.trim()
        : null,
  };
}

export function toPublicOffer(record: AdminOfferRecord): PublicOffer {
  const {
    bannerImageStoragePath: _storagePath,
    createdBy: _createdBy,
    updatedAt: _updatedAt,
    ...publicFields
  } = record;
  void _storagePath;
  void _createdBy;
  void _updatedAt;
  return publicFields;
}

export function invalidateOffersCache() {
  revalidateTag(OFFERS_CACHE_TAG, { expire: 0 });
  revalidateTag("shop-products", "max");
  revalidateTag("homeproducts", "max");
}

/**
 * Uncached live read of active offers directly from Firestore.
 * Used by checkout order creation & coupon validation for zero-trust pricing.
 */
export async function getLiveActiveOffers(): Promise<PublicOffer[]> {
  const snapshot = await adminDb
    .collection(OFFERS_COLLECTION)
    .where("isActive", "==", true)
    .get();

  const nowMs = Date.now();
  const offers = snapshot.docs
    .map((doc) => toPublicOffer(serializeAdminOfferDoc(doc.id, doc.data())))
    .filter((offer) => isOfferCurrentlyActive(offer, nowMs));

  offers.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return Date.parse(b.createdAt || "") - Date.parse(a.createdAt || "");
  });

  return offers;
}

/**
 * Cached public read of all enabled offers (filtered at read time by current clock
 * so scheduled/expired offers flip cleanly without stale state).
 */
const getCachedEnabledOffers = unstable_cache(
  async (): Promise<PublicOffer[]> => {
    const snapshot = await adminDb
      .collection(OFFERS_COLLECTION)
      .where("isActive", "==", true)
      .get();

    const offers = snapshot.docs.map((doc) =>
      toPublicOffer(serializeAdminOfferDoc(doc.id, doc.data()))
    );

    offers.sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      return Date.parse(b.createdAt || "") - Date.parse(a.createdAt || "");
    });

    return offers;
  },
  ["public-active-offers"],
  {
    revalidate: OFFERS_CACHE_TTL_SECONDS,
    tags: [OFFERS_CACHE_TAG],
  }
);

export async function getPublicActiveOffers(): Promise<PublicOffer[]> {
  const enabled = await getCachedEnabledOffers();
  const nowMs = Date.now();
  return enabled.filter((offer) => isOfferCurrentlyActive(offer, nowMs));
}

export async function getOfferByIdLive(
  offerId: string
): Promise<AdminOfferRecord | null> {
  const cleanId = offerId.trim();
  if (!cleanId || cleanId.includes("/")) return null;

  const snap = await adminDb.collection(OFFERS_COLLECTION).doc(cleanId).get();
  if (!snap.exists || !snap.data()) return null;

  return serializeAdminOfferDoc(snap.id, snap.data()!);
}

export async function listAllAdminOffers(): Promise<AdminOfferRecord[]> {
  const snapshot = await adminDb.collection(OFFERS_COLLECTION).get();
  const offers = snapshot.docs.map((doc) =>
    serializeAdminOfferDoc(doc.id, doc.data())
  );

  offers.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return Date.parse(b.createdAt || "") - Date.parse(a.createdAt || "");
  });

  return offers;
}

export interface ValidatedOfferWritePayload {
  title: string;
  subtitle: string;
  offerType: OfferType;
  customLabel: string;
  discountType: OfferDiscountType;
  discountValue: number;
  maxDiscountAmount: number | null;
  minOrderValue: number | null;
  applyMode: OfferApplyMode;
  couponCode: string | null;
  scope: OfferScope;
  sections: ProductSection[];
  customizationMethods: ProductCustomizationMethod[];
  sleeveVariants: OfferSleeveVariant[];
  productIds: string[];
  ctaText: string;
  ctaHref: string | null;
  accentTheme: OfferAccentTheme;
  showInBanner: boolean;
  showInMarquee: boolean;
  priority: number;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  usageLimit: number | null;
}

export function validateOfferPayload(
  raw: Record<string, unknown>
):
  | { ok: true; data: ValidatedOfferWritePayload }
  | { ok: false; error: string } {
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  if (!title || title.length > 80) {
    return {
      ok: false,
      error: "Offer title is required (maximum 80 characters).",
    };
  }

  const subtitle =
    typeof raw.subtitle === "string" ? raw.subtitle.trim().slice(0, 220) : "";

  const offerTypeRaw =
    typeof raw.offerType === "string" ? raw.offerType.trim().toLowerCase() : "";
  if (!OFFER_TYPES.includes(offerTypeRaw as OfferType)) {
    return { ok: false, error: "Please select a valid offer type." };
  }
  const offerType = offerTypeRaw as OfferType;

  const customLabel =
    typeof raw.customLabel === "string"
      ? raw.customLabel.trim().slice(0, 40)
      : "";

  const discountTypeRaw =
    typeof raw.discountType === "string"
      ? raw.discountType.trim().toLowerCase()
      : "";
  if (!OFFER_DISCOUNT_TYPES.includes(discountTypeRaw as OfferDiscountType)) {
    return { ok: false, error: "Please select a valid discount type." };
  }
  const discountType = discountTypeRaw as OfferDiscountType;

  let discountValue = 0;
  if (discountType === "percentage") {
    discountValue = asNumber(raw.discountValue, Number.NaN);
    if (!Number.isFinite(discountValue) || discountValue <= 0 || discountValue > 95) {
      return {
        ok: false,
        error: "Percentage discount must be between 1% and 95%.",
      };
    }
    discountValue = Math.round(discountValue * 100) / 100;
  } else if (discountType === "fixed") {
    discountValue = asNumber(raw.discountValue, Number.NaN);
    if (!Number.isFinite(discountValue) || discountValue <= 0 || discountValue > 100000) {
      return {
        ok: false,
        error: "Fixed discount must be a valid positive INR amount.",
      };
    }
    discountValue = Math.round(discountValue * 100) / 100;
  }

  const maxDiscountAmount =
    discountType === "percentage"
      ? asNullablePositiveNumber(raw.maxDiscountAmount)
      : null;

  const minOrderValue = asNullablePositiveNumber(raw.minOrderValue);

  const applyModeRaw =
    typeof raw.applyMode === "string"
      ? raw.applyMode.trim().toLowerCase()
      : "automatic";
  if (!OFFER_APPLY_MODES.includes(applyModeRaw as OfferApplyMode)) {
    return { ok: false, error: "Please select a valid apply mode." };
  }
  const applyMode = applyModeRaw as OfferApplyMode;

  let couponCode: string | null = null;
  if (applyMode === "coupon") {
    couponCode = normalizeCouponCode(raw.couponCode);
    if (!couponCode || couponCode.length < 3) {
      return {
        ok: false,
        error:
          "Coupon code must be at least 3 alphanumeric characters (e.g. SUMMER20).",
      };
    }
    if (discountType === "none") {
      return {
        ok: false,
        error: "Coupon offers must include a percentage or fixed discount.",
      };
    }
  }

  const scopeRaw =
    typeof raw.scope === "string" ? raw.scope.trim().toLowerCase() : "all";
  if (!OFFER_SCOPES.includes(scopeRaw as OfferScope)) {
    return { ok: false, error: "Please select a valid offer target scope." };
  }
  const scope = scopeRaw as OfferScope;

  const parseArrayField = (val: unknown): unknown[] => {
    if (Array.isArray(val)) return val;
    if (typeof val === "string" && val.trim()) {
      try {
        const parsed = JSON.parse(val);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return val.split(",").map((s) => s.trim()).filter(Boolean);
      }
    }
    return [];
  };

  const sections =
    scope === "section"
      ? mapStringArray<ProductSection>(
          parseArrayField(raw.sections),
          ALLOWED_SECTIONS
        )
      : [];
  const customizationMethods =
    scope === "customization"
      ? mapStringArray<ProductCustomizationMethod>(
          parseArrayField(raw.customizationMethods),
          ALL_CUSTOMIZATION_METHODS
        )
      : [];
  const sleeveVariants =
    scope === "sleeve"
      ? mapStringArray<OfferSleeveVariant>(
          parseArrayField(raw.sleeveVariants),
          ALLOWED_SLEEVES
        )
      : [];
  const productIds =
    scope === "products"
      ? Array.from(
          new Set(
            parseArrayField(raw.productIds)
              .map((p) => sanitizeProductId(p))
              .filter((p): p is string => Boolean(p))
          )
        ).slice(0, 100)
      : [];

  if (scope === "section" && sections.length === 0) {
    return { ok: false, error: "Select at least one product section." };
  }
  if (scope === "customization" && customizationMethods.length === 0) {
    return { ok: false, error: "Select at least one customization style." };
  }
  if (scope === "sleeve" && sleeveVariants.length === 0) {
    return { ok: false, error: "Select at least one sleeve cut." };
  }
  if (scope === "products" && productIds.length === 0) {
    return { ok: false, error: "Select at least one product for this offer." };
  }

  const accentThemeRaw =
    typeof raw.accentTheme === "string"
      ? raw.accentTheme.trim().toLowerCase()
      : "obsidian";
  const accentTheme: OfferAccentTheme = OFFER_ACCENT_THEMES.includes(
    accentThemeRaw as OfferAccentTheme
  )
    ? (accentThemeRaw as OfferAccentTheme)
    : "obsidian";

  const ctaText =
    typeof raw.ctaText === "string" && raw.ctaText.trim()
      ? raw.ctaText.trim().slice(0, 40)
      : "Shop Offer";
  const ctaHref = sanitizeOfferHref(raw.ctaHref);

  const parseBoolean = (v: unknown, fallback = false): boolean => {
    if (typeof v === "boolean") return v;
    if (typeof v === "string") {
      if (v === "true" || v === "1" || v === "on") return true;
      if (v === "false" || v === "0" || v === "") return false;
    }
    return fallback;
  };

  const showInBanner = parseBoolean(raw.showInBanner, true);
  const showInMarquee = parseBoolean(raw.showInMarquee, false);
  const isActive = parseBoolean(raw.isActive, true);

  const priority = Math.max(
    -100,
    Math.min(1000, Math.floor(asNumber(raw.priority, 10)))
  );

  const startsAt = toIsoStringOrNull(raw.startsAt);
  const endsAt = toIsoStringOrNull(raw.endsAt);

  if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) {
    return {
      ok: false,
      error: "Offer end date/time must be after the start date/time.",
    };
  }

  const usageLimit = asNullablePositiveInt(raw.usageLimit);

  return {
    ok: true,
    data: {
      title,
      subtitle,
      offerType,
      customLabel,
      discountType,
      discountValue,
      maxDiscountAmount,
      minOrderValue,
      applyMode,
      couponCode,
      scope,
      sections,
      customizationMethods,
      sleeveVariants,
      productIds,
      ctaText,
      ctaHref,
      accentTheme,
      showInBanner,
      showInMarquee,
      priority,
      startsAt,
      endsAt,
      isActive,
      usageLimit,
    },
  };
}

export async function isCouponCodeTaken(
  couponCode: string,
  excludeOfferId?: string
): Promise<boolean> {
  const normalized = normalizeCouponCode(couponCode);
  if (!normalized) return false;

  const snap = await adminDb
    .collection(OFFERS_COLLECTION)
    .where("couponCode", "==", normalized)
    .get();

  return snap.docs.some((doc) => doc.id !== excludeOfferId);
}

export async function uploadOfferBannerImage(
  file: File,
  offerId: string
): Promise<{ url: string; storagePath: string }> {
  if (
    !PRODUCT_IMAGE_ALLOWED_TYPES.includes(
      file.type as (typeof PRODUCT_IMAGE_ALLOWED_TYPES)[number]
    )
  ) {
    throw new Error("Only JPG, PNG, and WEBP banner images are allowed.");
  }
  if (file.size === 0 || file.size > PRODUCT_IMAGE_MAX_FILE_SIZE) {
    throw new Error("Banner image must be smaller than 5MB.");
  }

  const bucket = getProductStorageBucket();
  const ext = MIME_TO_EXT[file.type] || "jpg";
  const safeOfferId = offerId.replace(/[^a-zA-Z0-9_-]/g, "") || "offer";
  const storagePath = `offers/${safeOfferId}/${randomUUID()}-banner.${ext}`;

  const buffer = Buffer.from(await file.arrayBuffer());
  const downloadToken = randomUUID();

  await bucket.file(storagePath).save(buffer, {
    resumable: false,
    metadata: {
      contentType: file.type,
      cacheControl: "public, max-age=31536000, immutable",
      metadata: {
        firebaseStorageDownloadTokens: downloadToken,
        originalFileName: file.name,
        offerId: safeOfferId,
      },
    },
  });

  const url =
    `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/` +
    `${encodeURIComponent(storagePath)}?alt=media&token=${downloadToken}`;

  return { url, storagePath };
}

export async function deleteOfferBannerImage(params: {
  storagePath?: string | null;
  url?: string | null;
}): Promise<void> {
  const paths: string[] = [];
  if (params.storagePath && params.storagePath.trim()) {
    paths.push(params.storagePath.trim());
  } else if (params.url) {
    const extracted = extractStoragePathFromUrl(
      params.url,
      FIREBASE_STORAGE_BUCKET
    );
    if (extracted) {
      paths.push(extracted);
    }
  }
  if (paths.length > 0) {
    await deleteStoragePaths(paths);
  }
}

export function buildFirestoreOfferUpdate(
  validated: ValidatedOfferWritePayload,
  extra?: Record<string, unknown>
): Record<string, unknown> {
  return {
    ...validated,
    ...extra,
    updatedAt: FieldValue.serverTimestamp(),
  };
}
