import {
  formatOfferDiscountShort,
  getOfferBadgeLabel,
  getOfferRuntimeStatus,
  normalizeCouponCode,
  type AppliedOfferSummary,
  type ComputedOfferPricing,
  type OfferRecord,
  type PricedOrderItemInput,
  type PricedOrderItemResult,
  type ProductOfferPricing,
  type PublicOffer,
} from "@/app/types/offer";
import { normalizeProductSection } from "@/app/types/shop";

function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export function isOfferCurrentlyActive(
  offer: Pick<
    OfferRecord,
    "isActive" | "startsAt" | "endsAt" | "usageLimit" | "usageCount"
  >,
  nowMs = Date.now()
): boolean {
  return getOfferRuntimeStatus(offer, nowMs) === "active";
}

export function doesOfferMatchProduct(
  offer: Pick<
    OfferRecord,
    "scope" | "sections" | "customizationMethods" | "sleeveVariants" | "productIds"
  >,
  product: {
    id?: string;
    productId?: string;
    section?: string | null;
    customizationMethod?: string | null;
    sleeveVariant?: string | null;
  }
): boolean {
  const productId = (product.id ?? product.productId ?? "").trim();
  const section = normalizeProductSection(product.section);
  const method = (product.customizationMethod || "normal").toLowerCase().trim();
  const sleeve = (product.sleeveVariant || "").toLowerCase().trim();

  switch (offer.scope) {
    case "all":
      return true;
    case "section":
      return offer.sections.length > 0 && offer.sections.includes(section);
    case "customization":
      return (
        offer.customizationMethods.length > 0 &&
        offer.customizationMethods.some((m) => m.toLowerCase() === method)
      );
    case "sleeve":
      return (
        Boolean(sleeve) &&
        offer.sleeveVariants.length > 0 &&
        offer.sleeveVariants.some((s) => s.toLowerCase() === sleeve)
      );
    case "products":
      return Boolean(productId) && offer.productIds.includes(productId);
    default:
      return false;
  }
}

export function calculateOfferDiscountAmount(
  eligibleSubtotal: number,
  offer: Pick<
    OfferRecord,
    "discountType" | "discountValue" | "maxDiscountAmount"
  >,
  options?: { keepMinimumOneRupee?: boolean }
): number {
  if (!Number.isFinite(eligibleSubtotal) || eligibleSubtotal <= 0) return 0;
  if (offer.discountType === "none" || !Number.isFinite(offer.discountValue) || offer.discountValue <= 0) {
    return 0;
  }

  let discount = 0;
  if (offer.discountType === "percentage") {
    const pct = Math.min(95, Math.max(0, offer.discountValue));
    discount = (eligibleSubtotal * pct) / 100;
    if (
      typeof offer.maxDiscountAmount === "number" &&
      offer.maxDiscountAmount > 0
    ) {
      discount = Math.min(discount, offer.maxDiscountAmount);
    }
  } else if (offer.discountType === "fixed") {
    discount = offer.discountValue;
  }

  const maxAllowed = options?.keepMinimumOneRupee
    ? Math.max(0, eligibleSubtotal - 1)
    : eligibleSubtotal;

  return roundMoney(Math.max(0, Math.min(discount, maxAllowed)));
}

export function calculateUnitOfferDiscount(
  unitPrice: number,
  offer: Pick<
    OfferRecord,
    "discountType" | "discountValue" | "maxDiscountAmount"
  >
): number {
  if (!Number.isFinite(unitPrice) || unitPrice <= 1) return 0;
  return calculateOfferDiscountAmount(unitPrice, offer, {
    keepMinimumOneRupee: true,
  });
}

function isProductLevelAutomaticOffer(offer: PublicOffer): boolean {
  return (
    offer.applyMode === "automatic" &&
    offer.discountType !== "none" &&
    offer.discountValue > 0 &&
    (!offer.minOrderValue || offer.minOrderValue <= 0)
  );
}

/**
 * Picks the single best automatic product-level discount offer for a given product.
 * Prefers the largest monetary discount, then higher priority, then newer offer.
 */
export function getBestAutomaticOfferForProduct(
  product: {
    id: string;
    price: number;
    section?: string | null;
    customizationMethod?: string | null;
    sleeveVariant?: string | null;
  },
  offers: PublicOffer[],
  nowMs = Date.now()
): { offer: PublicOffer | null; discountAmount: number } {
  let bestOffer: PublicOffer | null = null;
  let bestDiscount = 0;

  for (const offer of offers) {
    if (!isOfferCurrentlyActive(offer, nowMs)) continue;
    if (!isProductLevelAutomaticOffer(offer)) continue;
    if (!doesOfferMatchProduct(offer, product)) continue;

    const discount = calculateUnitOfferDiscount(product.price, offer);
    if (discount <= 0) continue;

    const isBetter =
      !bestOffer ||
      discount > bestDiscount ||
      (discount === bestDiscount && offer.priority > bestOffer.priority) ||
      (discount === bestDiscount &&
        offer.priority === bestOffer.priority &&
        Date.parse(offer.createdAt || "") > Date.parse(bestOffer.createdAt || ""));

    if (isBetter) {
      bestOffer = offer;
      bestDiscount = discount;
    }
  }

  return { offer: bestOffer, discountAmount: bestDiscount };
}

/**
 * Finds the best promotional / threshold / coupon offer that matches a product
 * (for displaying informative badges like "15% OFF w/ code FEST15" or "10% OFF orders ₹2,000+").
 */
export function getPromoOfferForProduct(
  product: {
    id: string;
    price: number;
    section?: string | null;
    customizationMethod?: string | null;
    sleeveVariant?: string | null;
  },
  offers: PublicOffer[],
  nowMs = Date.now()
): PublicOffer | null {
  const candidates = offers.filter(
    (offer) =>
      isOfferCurrentlyActive(offer, nowMs) &&
      !isProductLevelAutomaticOffer(offer) &&
      doesOfferMatchProduct(offer, product)
  );

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return (
      Date.parse(b.createdAt || "") - Date.parse(a.createdAt || "")
    );
  });

  return candidates[0];
}

/**
 * Returns full display pricing info for a single product card or detail page.
 */
export function getProductOfferPricing(
  product: {
    id: string;
    price: number;
    section?: string | null;
    customizationMethod?: string | null;
    sleeveVariant?: string | null;
  },
  offers: PublicOffer[],
  nowMs = Date.now()
): ProductOfferPricing {
  const originalPrice = roundMoney(Math.max(0, product.price));
  const { offer: appliedOffer, discountAmount } = getBestAutomaticOfferForProduct(
    product,
    offers,
    nowMs
  );

  const promoOffer = getPromoOfferForProduct(product, offers, nowMs);

  if (appliedOffer && discountAmount > 0 && originalPrice > 0) {
    const finalPrice = roundMoney(Math.max(1, originalPrice - discountAmount));
    const discountPercent = Math.round((discountAmount / originalPrice) * 100);
    return {
      originalPrice,
      finalPrice,
      discountAmount,
      discountPercent,
      hasDiscount: true,
      appliedOffer,
      promoOffer,
      badgeText:
        appliedOffer.discountType === "percentage"
          ? `${appliedOffer.discountValue}% OFF`
          : formatOfferDiscountShort(appliedOffer),
    };
  }

  return {
    originalPrice,
    finalPrice: originalPrice,
    discountAmount: 0,
    discountPercent: 0,
    hasDiscount: false,
    appliedOffer: null,
    promoOffer,
    badgeText: promoOffer ? getOfferBadgeLabel(promoOffer) : null,
  };
}

export interface CouponValidationResult {
  ok: true;
  offer: PublicOffer;
  couponCode: string;
  eligibleSubtotal: number;
  discountAmount: number;
}

export interface CouponValidationFailure {
  ok: false;
  error: string;
}

/**
 * Validates a coupon code against the given cart/order items and active offers.
 */
export function validateCouponAgainstItems(
  rawCode: string,
  items: {
    productId: string;
    price: number;
    quantity: number;
    section?: string | null;
    customizationMethod?: string | null;
    sleeveVariant?: string | null;
  }[],
  offers: PublicOffer[],
  nowMs = Date.now()
): CouponValidationResult | CouponValidationFailure {
  const code = normalizeCouponCode(rawCode);
  if (!code) {
    return { ok: false, error: "Please enter a valid promo code." };
  }

  const offer = offers.find(
    (entry) =>
      entry.applyMode === "coupon" &&
      normalizeCouponCode(entry.couponCode) === code
  );

  if (!offer) {
    return { ok: false, error: `Promo code "${code}" is invalid or no longer active.` };
  }

  if (!offer.isActive) {
    return { ok: false, error: `Promo code "${code}" is currently disabled.` };
  }

  if (
    typeof offer.usageLimit === "number" &&
    offer.usageLimit > 0 &&
    offer.usageCount >= offer.usageLimit
  ) {
    return { ok: false, error: `Promo code "${code}" has reached its redemption limit.` };
  }

  if (offer.startsAt) {
    const startMs = Date.parse(offer.startsAt);
    if (Number.isFinite(startMs) && nowMs < startMs) {
      return { ok: false, error: `Promo code "${code}" is not active yet.` };
    }
  }

  if (offer.endsAt) {
    const endMs = Date.parse(offer.endsAt);
    if (Number.isFinite(endMs) && nowMs > endMs) {
      return { ok: false, error: `Promo code "${code}" has expired.` };
    }
  }

  if (offer.discountType === "none" || offer.discountValue <= 0) {
    return {
      ok: false,
      error: `Promo code "${code}" does not apply a monetary discount.`,
    };
  }

  const eligibleSubtotal = roundMoney(
    items.reduce((sum, item) => {
      if (!doesOfferMatchProduct(offer, item)) return sum;
      return sum + item.price * item.quantity;
    }, 0)
  );

  if (eligibleSubtotal <= 0) {
    return {
      ok: false,
      error: `Promo code "${code}" does not apply to the items in your bag.`,
    };
  }

  if (
    typeof offer.minOrderValue === "number" &&
    offer.minOrderValue > 0 &&
    eligibleSubtotal < offer.minOrderValue
  ) {
    const shortfall = Math.ceil(offer.minOrderValue - eligibleSubtotal);
    return {
      ok: false,
      error: `Add ₹${shortfall.toLocaleString("en-IN")} more in eligible kits to use "${code}" (min. ₹${offer.minOrderValue.toLocaleString("en-IN")}).`,
    };
  }

  const totalOrderSubtotal = roundMoney(
    items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  );
  const rawDiscount = calculateOfferDiscountAmount(eligibleSubtotal, offer, {
    keepMinimumOneRupee: eligibleSubtotal >= totalOrderSubtotal,
  });
  const discountAmount = roundMoney(
    Math.min(rawDiscount, Math.max(0, totalOrderSubtotal - 1))
  );

  if (discountAmount <= 0) {
    return {
      ok: false,
      error: `Promo code "${code}" cannot be applied to this order total.`,
    };
  }

  return {
    ok: true,
    offer,
    couponCode: code,
    eligibleSubtotal,
    discountAmount,
  };
}

/**
 * Full deterministic pricing engine shared between Cart, Checkout, and
 * authoritative server-side Razorpay order creation.
 *
 * Strategy (predictable, prevents accidental stacking abuse):
 * 1. Each item receives its single best automatic product-level offer (no minOrderValue).
 * 2. On top of the discounted item subtotals:
 *    - If a valid coupon code is supplied, apply the coupon offer to eligible items.
 *    - Otherwise, apply the single best active automatic threshold offer (minOrderValue > 0)
 *      whose minimum is satisfied by the eligible subtotal.
 * 3. Total merchandise payable is clamped to >= ₹1 so Razorpay always receives valid amounts.
 */
export function computeCartPricing(
  inputs: PricedOrderItemInput[],
  offers: PublicOffer[],
  options?: { couponCode?: string | null; nowMs?: number }
): ComputedOfferPricing {
  const nowMs = options?.nowMs ?? Date.now();
  const activeOffers = offers.filter((offer) =>
    isOfferCurrentlyActive(offer, nowMs)
  );

  const itemResults: PricedOrderItemResult[] = [];
  const summaryMap = new Map<string, AppliedOfferSummary>();

  let originalSubtotal = 0;
  let subtotalAfterItemOffers = 0;

  for (const input of inputs) {
    const qty = Math.max(1, Math.floor(input.quantity || 1));
    const originalUnitPrice = roundMoney(Math.max(0, input.price));
    const originalLineTotal = roundMoney(originalUnitPrice * qty);

    const { offer: appliedOffer, discountAmount: discountPerUnit } =
      getBestAutomaticOfferForProduct(
        {
          id: input.productId,
          price: originalUnitPrice,
          section: input.section,
          customizationMethod: input.customizationMethod,
          sleeveVariant: input.sleeveVariant,
        },
        activeOffers,
        nowMs
      );

    const finalUnitPrice = roundMoney(
      Math.max(1, originalUnitPrice - discountPerUnit)
    );
    const finalLineTotal = roundMoney(finalUnitPrice * qty);
    const lineDiscountTotal = roundMoney(originalLineTotal - finalLineTotal);

    originalSubtotal += originalLineTotal;
    subtotalAfterItemOffers += finalLineTotal;

    itemResults.push({
      productId: input.productId,
      quantity: qty,
      originalUnitPrice,
      discountPerUnit: appliedOffer ? roundMoney(originalUnitPrice - finalUnitPrice) : 0,
      finalUnitPrice,
      originalLineTotal,
      lineDiscountTotal,
      finalLineTotal,
      appliedOffer,
    });

    if (appliedOffer && lineDiscountTotal > 0) {
      const existing = summaryMap.get(appliedOffer.id);
      if (existing) {
        existing.discountAmount = roundMoney(
          existing.discountAmount + lineDiscountTotal
        );
      } else {
        summaryMap.set(appliedOffer.id, {
          offerId: appliedOffer.id,
          title: appliedOffer.title,
          badgeLabel: getOfferBadgeLabel(appliedOffer),
          offerType: appliedOffer.offerType,
          applyMode: appliedOffer.applyMode,
          couponCode: appliedOffer.couponCode,
          discountType: appliedOffer.discountType,
          discountValue: appliedOffer.discountValue,
          discountAmount: lineDiscountTotal,
        });
      }
    }
  }

  originalSubtotal = roundMoney(originalSubtotal);
  subtotalAfterItemOffers = roundMoney(subtotalAfterItemOffers);
  const itemDiscountTotal = roundMoney(originalSubtotal - subtotalAfterItemOffers);

  // Order-level offer (coupon code OR automatic threshold offer)
  let orderOfferDiscount = 0;
  let appliedOrderOffer: PublicOffer | null = null;
  let appliedCouponCode: string | null = null;

  const discountedItemsForOrderOffers = itemResults.map((item, idx) => ({
    productId: item.productId,
    price: item.finalUnitPrice,
    quantity: item.quantity,
    section: inputs[idx]?.section ?? null,
    customizationMethod: inputs[idx]?.customizationMethod ?? null,
    sleeveVariant: inputs[idx]?.sleeveVariant ?? null,
  }));

  const normalizedCoupon = normalizeCouponCode(options?.couponCode);
  if (normalizedCoupon) {
    const couponCheck = validateCouponAgainstItems(
      normalizedCoupon,
      discountedItemsForOrderOffers,
      activeOffers,
      nowMs
    );
    if (couponCheck.ok) {
      orderOfferDiscount = couponCheck.discountAmount;
      appliedOrderOffer = couponCheck.offer;
      appliedCouponCode = couponCheck.couponCode;
    }
  }

  if (!appliedOrderOffer) {
    // Check automatic threshold offers (minOrderValue > 0)
    const thresholdOffers = activeOffers.filter(
      (offer) =>
        offer.applyMode === "automatic" &&
        offer.discountType !== "none" &&
        offer.discountValue > 0 &&
        typeof offer.minOrderValue === "number" &&
        offer.minOrderValue > 0
    );

    let bestThresholdDiscount = 0;
    let bestThresholdOffer: PublicOffer | null = null;

    for (const offer of thresholdOffers) {
      const eligibleSubtotal = roundMoney(
        discountedItemsForOrderOffers.reduce((sum, item) => {
          if (!doesOfferMatchProduct(offer, item)) return sum;
          return sum + item.price * item.quantity;
        }, 0)
      );

      if (eligibleSubtotal < (offer.minOrderValue ?? 0)) continue;

      const rawDiscount = calculateOfferDiscountAmount(eligibleSubtotal, offer, {
        keepMinimumOneRupee: true,
      });
      const discount = roundMoney(
        Math.min(rawDiscount, Math.max(0, subtotalAfterItemOffers - 1))
      );

      if (discount <= 0) continue;

      const isBetter =
        !bestThresholdOffer ||
        discount > bestThresholdDiscount ||
        (discount === bestThresholdDiscount &&
          offer.priority > bestThresholdOffer.priority);

      if (isBetter) {
        bestThresholdOffer = offer;
        bestThresholdDiscount = discount;
      }
    }

    if (bestThresholdOffer && bestThresholdDiscount > 0) {
      appliedOrderOffer = bestThresholdOffer;
      orderOfferDiscount = bestThresholdDiscount;
    }
  }

  if (appliedOrderOffer && orderOfferDiscount > 0) {
    const existing = summaryMap.get(appliedOrderOffer.id);
    if (existing) {
      existing.discountAmount = roundMoney(
        existing.discountAmount + orderOfferDiscount
      );
    } else {
      summaryMap.set(appliedOrderOffer.id, {
        offerId: appliedOrderOffer.id,
        title: appliedOrderOffer.title,
        badgeLabel: getOfferBadgeLabel(appliedOrderOffer),
        offerType: appliedOrderOffer.offerType,
        applyMode: appliedOrderOffer.applyMode,
        couponCode: appliedOrderOffer.couponCode,
        discountType: appliedOrderOffer.discountType,
        discountValue: appliedOrderOffer.discountValue,
        discountAmount: orderOfferDiscount,
      });
    }
  }

  const totalDiscount = roundMoney(itemDiscountTotal + orderOfferDiscount);
  const finalSubtotal = roundMoney(
    Math.max(
      originalSubtotal > 0 ? 1 : 0,
      subtotalAfterItemOffers - orderOfferDiscount
    )
  );

  return {
    items: itemResults,
    originalSubtotal,
    itemDiscountTotal,
    subtotalAfterItemOffers,
    orderOfferDiscount,
    appliedOrderOffer,
    appliedCouponCode,
    totalDiscount,
    finalSubtotal,
    appliedOffers: Array.from(summaryMap.values()),
  };
}
