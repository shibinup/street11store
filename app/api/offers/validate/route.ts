import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/app/lib/firebaseAdmin";
import {
  computeCartPricing,
  validateCouponAgainstItems,
} from "@/app/lib/offersEngine";
import { getLiveActiveOffers } from "@/app/lib/offersServer";
import {
  MAX_CART_ITEM_QTY,
  MAX_CART_UNIQUE_ITEMS,
  sanitizeCartQuantity,
  sanitizeProductId,
} from "@/app/types/cart";
import { normalizeCouponCode } from "@/app/types/offer";
import { normalizeProductSection } from "@/app/types/shop";

function noStoreJson(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
    },
  });
}

/**
 * POST /api/offers/validate
 * Authoritatively validates a promo/coupon code against live Firestore products and offers.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as {
      code?: unknown;
      items?: unknown;
    } | null;

    if (!body || typeof body !== "object") {
      return noStoreJson(
        { success: false, error: "Invalid request payload." },
        400
      );
    }

    const code = normalizeCouponCode(body.code);
    if (!code) {
      return noStoreJson(
        { success: false, error: "Please enter a promo code." },
        400
      );
    }

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return noStoreJson(
        { success: false, error: "Add items to your cart before applying a code." },
        400
      );
    }

    const requested: { productId: string; quantity: number }[] = [];
    for (const entry of body.items.slice(0, MAX_CART_UNIQUE_ITEMS)) {
      if (!entry || typeof entry !== "object") continue;
      const obj = entry as Record<string, unknown>;
      const productId = sanitizeProductId(obj.productId);
      const quantity = Math.min(
        MAX_CART_ITEM_QTY,
        sanitizeCartQuantity(obj.quantity ?? 1)
      );
      if (productId && quantity > 0) {
        requested.push({ productId, quantity });
      }
    }

    if (requested.length === 0) {
      return noStoreJson(
        { success: false, error: "No valid products found to validate promo code." },
        400
      );
    }

    const uniqueIds = Array.from(new Set(requested.map((r) => r.productId)));
    const refs = uniqueIds.map((id) => adminDb.collection("products").doc(id));
    const [snaps, liveOffers] = await Promise.all([
      adminDb.getAll(...refs),
      getLiveActiveOffers(),
    ]);
    const snapMap = new Map(snaps.map((s) => [s.id, s]));

    const pricedInputs = requested
      .map((item) => {
        const snap = snapMap.get(item.productId);
        if (!snap || !snap.exists) return null;
        const data = snap.data() ?? {};
        const price =
          typeof data.price === "number"
            ? data.price
            : Number.parseFloat(String(data.price ?? 0));
        if (!Number.isFinite(price) || price <= 0) return null;
        return {
          productId: snap.id,
          price,
          quantity: item.quantity,
          section: normalizeProductSection(data.section),
          customizationMethod: String(data.customizationMethod || "normal").toLowerCase(),
          sleeveVariant: data.sleeveVariant
            ? String(data.sleeveVariant).toLowerCase()
            : null,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    if (pricedInputs.length === 0) {
      return noStoreJson(
        { success: false, error: "Products in your bag could not be verified." },
        404
      );
    }

    // Apply automatic item-level offers first, then validate the coupon on discounted subtotals
    const prePriced = computeCartPricing(pricedInputs, liveOffers);
    const check = validateCouponAgainstItems(
      code,
      prePriced.items.map((item, idx) => ({
        productId: item.productId,
        price: item.finalUnitPrice,
        quantity: item.quantity,
        section: pricedInputs[idx].section,
        customizationMethod: pricedInputs[idx].customizationMethod,
        sleeveVariant: pricedInputs[idx].sleeveVariant,
      })),
      liveOffers
    );

    if (!check.ok) {
      return noStoreJson({ success: false, error: check.error }, 400);
    }

    return noStoreJson({
      success: true,
      code: check.couponCode,
      discountAmount: check.discountAmount,
      eligibleSubtotal: check.eligibleSubtotal,
      offer: {
        id: check.offer.id,
        title: check.offer.title,
        offerType: check.offer.offerType,
        customLabel: check.offer.customLabel,
        discountType: check.offer.discountType,
        discountValue: check.offer.discountValue,
        maxDiscountAmount: check.offer.maxDiscountAmount,
        minOrderValue: check.offer.minOrderValue,
      },
    });
  } catch (error) {
    console.error("OFFER_VALIDATE_ERROR:", error);
    return noStoreJson(
      { success: false, error: "Unable to validate promo code right now." },
      500
    );
  }
}
