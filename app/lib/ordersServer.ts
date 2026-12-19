import "server-only";

import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getUserCartItems } from "@/app/lib/cartServer";
import { calculateShippingFee } from "@/app/lib/checkoutUtils";
import { adminAuth, adminDb } from "@/app/lib/firebaseAdmin";
import {
  computeCartPricing,
  validateCouponAgainstItems,
} from "@/app/lib/offersEngine";
import {
  getLiveActiveOffers,
  invalidateOffersCache,
  OFFERS_COLLECTION,
} from "@/app/lib/offersServer";
import {
  createRazorpayOrder,
  getRazorpayCredentials,
} from "@/app/lib/razorpayServer";
import {
  getOfferBadgeLabel,
  normalizeCouponCode,
  type AppliedOfferSummary,
} from "@/app/types/offer";
import {
  MAX_CART_ITEM_QTY,
  MAX_CART_UNIQUE_ITEMS,
  makeCartItemKey,
  sanitizeCartQuantity,
  sanitizeProductId,
} from "@/app/types/cart";
import {
  getSizesForSection,
  isValidSizeForSection,
  parsePhoneNumber,
  sanitizeOrderSize,
  type CheckoutMode,
  type CreateOrderItemInput,
  type OrderCustomerDetails,
  type OrderDocument,
  type OrderLineItem,
  type ProductSize,
} from "@/app/types/order";
import { normalizeProductSection } from "@/app/types/shop";

const ORDERS_COLLECTION = "orders";
const PRODUCTS_COLLECTION = "products";
const USERS_COLLECTION = "users";
const CART_SUBCOLLECTION = "cart";
const CURRENT_CART_DOC = "current";

export interface VerifiedUserContext {
  uid: string;
  email: string | null;
}

/**
 * Verifies the Firebase ID token when an Authorization header is provided.
 * Returns `null` for guest checkouts (no Authorization header).
 * Throws an Error if an Authorization header is present but invalid/expired.
 */
export async function verifyOptionalCheckoutUser(
  req: NextRequest
): Promise<VerifiedUserContext | null> {
  const authHeader = req.headers.get("authorization");
  if (!authHeader) return null;

  if (!authHeader.startsWith("Bearer ")) {
    throw new Error("Invalid authorization header format.");
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new Error("Missing authentication token.");
  }

  const decoded = await adminAuth.verifyIdToken(token);
  return {
    uid: decoded.uid,
    email: typeof decoded.email === "string" ? decoded.email.trim() : null,
  };
}

function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `S11-${y}${m}${d}-${suffix}`;
}

export function validateIndiaCustomerPayload(
  raw: unknown,
  authEmail: string | null
): { ok: true; customer: OrderCustomerDetails } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Customer delivery details are required." };
  }

  const data = raw as Record<string, unknown>;
  const name = typeof data.name === "string" ? data.name.trim() : "";
  const address = typeof data.address === "string" ? data.address.trim() : "";
  const pincode = typeof data.pincode === "string" ? data.pincode.trim() : "";
  const country = typeof data.country === "string" ? data.country.trim() : "";
  const city = typeof data.city === "string" ? data.city.trim() : "";
  const state = typeof data.state === "string" ? data.state.trim() : "";

  if (country !== "India") {
    return {
      ok: false,
      error: "Online Razorpay checkout is only available for orders in India.",
    };
  }
  if (name.length < 2 || name.length > 100) {
    return { ok: false, error: "Please enter a valid full name." };
  }
  if (address.length < 5 || address.length > 500) {
    return { ok: false, error: "Please enter a complete street address." };
  }
  if (!/^\d{6}$/.test(pincode)) {
    return { ok: false, error: "Please enter a valid 6-digit Indian pincode." };
  }
  if (city.length < 2 || city.length > 100) {
    return { ok: false, error: "Please enter a valid city." };
  }
  if (state.length < 2 || state.length > 100) {
    return { ok: false, error: "Please enter a valid state." };
  }

  const whatsappParsed = parsePhoneNumber(data.whatsapp, {
    required: true,
    label: "WhatsApp number",
  });
  if (!whatsappParsed.ok || !whatsappParsed.value || !whatsappParsed.e164) {
    return {
      ok: false,
      error: whatsappParsed.ok
        ? "Please enter a valid WhatsApp number (7–15 digits)."
        : whatsappParsed.error,
    };
  }

  const phoneParsed = parsePhoneNumber(data.phone, {
    required: true,
    label: "phone number",
  });
  if (!phoneParsed.ok || !phoneParsed.value || !phoneParsed.e164) {
    return {
      ok: false,
      error: phoneParsed.ok
        ? "Please enter a valid phone number (7–15 digits)."
        : phoneParsed.error,
    };
  }

  return {
    ok: true,
    customer: {
      name,
      address,
      pincode,
      country: "India",
      city,
      state,
      whatsapp: whatsappParsed.value,
      whatsappE164: whatsappParsed.e164,
      phone: phoneParsed.value,
      phoneE164: phoneParsed.e164,
      email: authEmail,
    },
  };
}

/**
 * Resolves authoritative line items and pricing directly from Firestore `products`.
 * Client-submitted prices, totals, or shipping fees are never accepted.
 */
async function resolveAuthoritativeOrderItems(params: {
  mode: CheckoutMode;
  uid: string | null;
  rawItems: unknown;
  rawBuyNow: unknown;
  rawCouponCode?: unknown;
}): Promise<
  | {
      ok: true;
      items: OrderLineItem[];
      originalSubtotal: number;
      itemDiscountTotal: number;
      orderDiscountAmount: number;
      discountAmount: number;
      couponCode: string | null;
      appliedOffers: AppliedOfferSummary[];
      subtotal: number;
      shippingFee: number;
      totalAmount: number;
      amountPaise: number;
      totalQuantity: number;
    }
  | { ok: false; status: number; error: string }
> {
  const requestedItems: CreateOrderItemInput[] = [];

  if (params.mode === "buy-now") {
    if (
      !params.rawBuyNow ||
      typeof params.rawBuyNow !== "object" ||
      Array.isArray(params.rawBuyNow)
    ) {
      return {
        ok: false,
        status: 400,
        error: "Product details are required for Buy Now checkout.",
      };
    }

    const buyNowObj = params.rawBuyNow as Record<string, unknown>;
    const productId = sanitizeProductId(buyNowObj.productId);
    const quantity = sanitizeCartQuantity(buyNowObj.quantity ?? 1);
    const size = sanitizeOrderSize(buyNowObj.size);

    if (!productId || quantity <= 0 || quantity > MAX_CART_ITEM_QTY) {
      return {
        ok: false,
        status: 400,
        error: "Valid productId and quantity are required for Buy Now.",
      };
    }

    if (!size) {
      return {
        ok: false,
        status: 400,
        error: "Please select a valid product size.",
      };
    }

    requestedItems.push({ productId, quantity, size });
  } else {
    // Cart mode: parse client-submitted items (including sizes)
    const clientSizesByKey = new Map<string, ProductSize>();
    const clientSizesByProduct = new Map<string, ProductSize>();
    const clientItems: CreateOrderItemInput[] = [];

    if (Array.isArray(params.rawItems)) {
      for (const entry of params.rawItems.slice(0, MAX_CART_UNIQUE_ITEMS)) {
        if (!entry || typeof entry !== "object") continue;
        const record = entry as Record<string, unknown>;
        const productId = sanitizeProductId(record.productId);
        const quantity = sanitizeCartQuantity(record.quantity ?? 1);
        const size = sanitizeOrderSize(record.size);
        if (productId && quantity > 0) {
          if (size) {
            clientSizesByKey.set(makeCartItemKey(productId, size), size);
            if (!clientSizesByProduct.has(productId)) {
              clientSizesByProduct.set(productId, size);
            }
          }
          clientItems.push({ productId, quantity, size });
        }
      }
    }

    if (params.uid) {
      // Signed-in user: authoritative source of truth is Firestore `users/{uid}/cart/current`
      const serverCart = await getUserCartItems(params.uid);
      const serverEntries = Object.entries(serverCart);
      if (serverEntries.length === 0) {
        return {
          ok: false,
          status: 400,
          error: "Your cart is empty.",
        };
      }

      for (const [itemKey, entry] of serverEntries.slice(
        0,
        MAX_CART_UNIQUE_ITEMS
      )) {
        const resolvedSize =
          entry.size ??
          clientSizesByKey.get(itemKey) ??
          clientSizesByProduct.get(entry.productId);

        if (!resolvedSize) {
          return {
            ok: false,
            status: 400,
            error: "Please select a size for every item in your cart before checkout.",
          };
        }

        requestedItems.push({
          productId: entry.productId,
          quantity: entry.quantity,
          size: resolvedSize,
        });
      }
    } else {
      // Guest cart checkout
      if (clientItems.length === 0) {
        return {
          ok: false,
          status: 400,
          error: "Your cart is empty.",
        };
      }
      // Deduplicate by (productId, size) so different sizes of the same kit stay separate
      const deduped = new Map<string, CreateOrderItemInput>();
      for (const item of clientItems) {
        if (!item.size) {
          return {
            ok: false,
            status: 400,
            error: "Please select a size for every item in your cart before checkout.",
          };
        }
        const key = makeCartItemKey(item.productId, item.size);
        const existing = deduped.get(key);
        if (existing) {
          existing.quantity = Math.min(
            MAX_CART_ITEM_QTY,
            existing.quantity + item.quantity
          );
        } else {
          deduped.set(key, { ...item });
        }
      }
      requestedItems.push(...deduped.values());
    }
  }

  // Fetch live product documents AND live active offers directly from Firestore
  // (bypassing stale caches for zero-trust price & promotion integrity).
  const uniqueProductIds = Array.from(
    new Set(requestedItems.map((item) => item.productId))
  );
  const productRefs = uniqueProductIds.map((productId) =>
    adminDb.collection(PRODUCTS_COLLECTION).doc(productId)
  );
  const [snapshots, liveOffers] = await Promise.all([
    adminDb.getAll(...productRefs),
    getLiveActiveOffers().catch(() => []),
  ]);
  const snapMap = new Map(snapshots.map((snap) => [snap.id, snap]));

  const validatedItems: {
    productId: string;
    name: string;
    originalPrice: number;
    quantity: number;
    size: ProductSize | null;
    section: string;
    customizationMethod: string;
    sleeveVariant: string | null;
    imageUrl: string | null;
  }[] = [];

  for (const item of requestedItems) {
    const snap = snapMap.get(item.productId);
    if (!snap || !snap.exists) {
      return {
        ok: false,
        status: 404,
        error: `Product "${item.productId}" is no longer available.`,
      };
    }

    const data = snap.data() ?? {};
    const productSection = normalizeProductSection(data.section);

    if (!isValidSizeForSection(item.size, productSection)) {
      const allowed = getSizesForSection(productSection).join(", ");
      return {
        ok: false,
        status: 400,
        error: `Please select a valid size (${allowed}) for "${String(data.name || item.productId)}".`,
      };
    }

    const unitPrice =
      typeof data.price === "number"
        ? data.price
        : Number.parseFloat(String(data.price ?? 0));

    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      return {
        ok: false,
        status: 400,
        error: `Invalid price configured for product "${String(data.name || item.productId)}".`,
      };
    }

    const images = Array.isArray(data.images)
      ? data.images.filter((v): v is string => typeof v === "string" && v.length > 0)
      : [];

    validatedItems.push({
      productId: snap.id,
      name: String(data.name || "Matchday Jersey"),
      originalPrice: unitPrice,
      quantity: item.quantity,
      size: item.size ?? null,
      section: productSection,
      customizationMethod: String(data.customizationMethod || "normal").toLowerCase(),
      sleeveVariant: data.sleeveVariant ? String(data.sleeveVariant).toLowerCase() : null,
      imageUrl:
        typeof data.imageUrl === "string" && data.imageUrl.length > 0
          ? data.imageUrl
          : images[0] ?? null,
    });
  }

  // If the customer supplied a coupon code, validate strictly and fail loudly if invalid
  const requestedCouponCode = normalizeCouponCode(params.rawCouponCode);
  if (requestedCouponCode) {
    const prePriced = computeCartPricing(
      validatedItems.map((entry) => ({
        productId: entry.productId,
        price: entry.originalPrice,
        quantity: entry.quantity,
        section: entry.section,
        customizationMethod: entry.customizationMethod,
        sleeveVariant: entry.sleeveVariant,
      })),
      liveOffers
    );

    const check = validateCouponAgainstItems(
      requestedCouponCode,
      prePriced.items.map((entry, idx) => ({
        productId: entry.productId,
        price: entry.finalUnitPrice,
        quantity: entry.quantity,
        section: validatedItems[idx].section,
        customizationMethod: validatedItems[idx].customizationMethod,
        sleeveVariant: validatedItems[idx].sleeveVariant,
      })),
      liveOffers
    );

    if (!check.ok) {
      return {
        ok: false,
        status: 400,
        error: check.error,
      };
    }
  }

  const pricing = computeCartPricing(
    validatedItems.map((entry) => ({
      productId: entry.productId,
      price: entry.originalPrice,
      quantity: entry.quantity,
      section: entry.section,
      customizationMethod: entry.customizationMethod,
      sleeveVariant: entry.sleeveVariant,
    })),
    liveOffers,
    { couponCode: requestedCouponCode }
  );

  const lineItems: OrderLineItem[] = validatedItems.map((entry, idx) => {
    const priced = pricing.items[idx];
    return {
      productId: entry.productId,
      name: entry.name,
      unitPrice: priced.finalUnitPrice,
      originalUnitPrice: priced.originalUnitPrice,
      discountPerUnit: priced.discountPerUnit,
      quantity: entry.quantity,
      lineTotal: priced.finalLineTotal,
      originalLineTotal: priced.originalLineTotal,
      offerId: priced.appliedOffer?.id ?? null,
      offerTitle: priced.appliedOffer?.title ?? null,
      offerBadgeLabel: priced.appliedOffer
        ? getOfferBadgeLabel(priced.appliedOffer)
        : null,
      size: entry.size,
      section: entry.section,
      customizationMethod: entry.customizationMethod,
      sleeveVariant: entry.sleeveVariant,
      imageUrl: entry.imageUrl,
    };
  });

  const totalQuantity = validatedItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = pricing.subtotalAfterItemOffers;
  const orderDiscountAmount = pricing.orderOfferDiscount;
  const shippingFee = calculateShippingFee(totalQuantity);
  const totalAmount =
    Math.round(Math.max(1, subtotal - orderDiscountAmount + shippingFee) * 100) / 100;
  const amountPaise = Math.round(totalAmount * 100);

  if (!Number.isSafeInteger(amountPaise) || amountPaise < 100) {
    return {
      ok: false,
      status: 400,
      error: "Calculated order total is invalid.",
    };
  }

  return {
    ok: true,
    items: lineItems,
    originalSubtotal: pricing.originalSubtotal,
    itemDiscountTotal: pricing.itemDiscountTotal,
    orderDiscountAmount,
    discountAmount: pricing.totalDiscount,
    couponCode: pricing.appliedCouponCode,
    appliedOffers: pricing.appliedOffers,
    subtotal,
    shippingFee,
    totalAmount,
    amountPaise,
    totalQuantity,
  };
}

/**
 * Creates a Razorpay order and saves the initial `created` order document in `orders/{razorpayOrderId}`.
 */
export async function createPendingRazorpayOrder(params: {
  mode: CheckoutMode;
  user: VerifiedUserContext | null;
  customer: OrderCustomerDetails;
  rawItems: unknown;
  rawBuyNow: unknown;
  rawCouponCode?: unknown;
}): Promise<
  | {
      ok: true;
      keyId: string;
      order: OrderDocument;
    }
  | { ok: false; status: number; error: string }
> {
  const resolved = await resolveAuthoritativeOrderItems({
    mode: params.mode,
    uid: params.user?.uid ?? null,
    rawItems: params.rawItems,
    rawBuyNow: params.rawBuyNow,
    rawCouponCode: params.rawCouponCode,
  });

  if (!resolved.ok) {
    return resolved;
  }

  const { keyId } = getRazorpayCredentials();
  const orderNumber = generateOrderNumber();

  const razorpayOrder = await createRazorpayOrder({
    amountPaise: resolved.amountPaise,
    currency: "INR",
    receipt: orderNumber,
    notes: {
      orderNumber,
      mode: params.mode,
      uid: params.user?.uid ?? "guest",
      customerName: params.customer.name.slice(0, 60),
      whatsapp: params.customer.whatsappE164.slice(0, 20),
      ...(resolved.couponCode ? { couponCode: resolved.couponCode } : {}),
      ...(params.customer.phoneE164
        ? { phone: params.customer.phoneE164.slice(0, 20) }
        : {}),
    },
  });

  const orderDoc: OrderDocument = {
    orderNumber,
    razorpayOrderId: razorpayOrder.id,
    razorpayPaymentId: null,
    razorpayContact: null,
    paymentMethod: null,
    mode: params.mode,
    uid: params.user?.uid ?? null,
    isGuest: !params.user,
    status: "created",
    fulfillmentStatus: "pending_payment",
    currency: "INR",
    originalSubtotal: resolved.originalSubtotal,
    itemDiscountTotal: resolved.itemDiscountTotal,
    orderDiscountAmount: resolved.orderDiscountAmount,
    discountAmount: resolved.discountAmount,
    couponCode: resolved.couponCode,
    appliedOffers: resolved.appliedOffers,
    offerUsageCounted: false,
    subtotal: resolved.subtotal,
    shippingFee: resolved.shippingFee,
    totalAmount: resolved.totalAmount,
    amountPaise: resolved.amountPaise,
    totalQuantity: resolved.totalQuantity,
    items: resolved.items,
    phone: params.customer.phone ?? null,
    phoneE164: params.customer.phoneE164 ?? null,
    customer: params.customer,
    cartCleared: false,
    verifiedVia: null,
    failureReason: null,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
    paidAt: null,
  };

  await adminDb
    .collection(ORDERS_COLLECTION)
    .doc(razorpayOrder.id)
    .set(orderDoc);

  return {
    ok: true,
    keyId,
    order: orderDoc,
  };
}

export interface MarkOrderPaidResult {
  found: boolean;
  alreadyPaid: boolean;
  order?: OrderDocument;
}

/**
 * Atomically transitions an order in Firestore `orders/{razorpayOrderId}` to `paid`.
 * - Runs inside a Firestore transaction to prevent duplicate processing when
 *   both `/api/razorpay/verify` and `/api/razorpay/webhook` arrive concurrently.
 * - Atomically clears `users/{uid}/cart/current` in the same transaction when `mode === "cart"`.
 */
export async function markOrderAsPaidAndFulfill(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  verifiedAmountPaise?: number;
  verifiedCurrency?: string;
  paymentMethod?: string | null;
  phone?: string | null;
  phoneE164?: string | null;
  razorpayContact?: string | null;
  source: "verify_endpoint" | "webhook";
}): Promise<MarkOrderPaidResult> {
  const orderRef = adminDb
    .collection(ORDERS_COLLECTION)
    .doc(params.razorpayOrderId);

  const txOutcome = await adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(orderRef);
    if (!snap.exists) {
      return { found: false as const };
    }

    const order = snap.data() as OrderDocument;

    if (
      typeof params.verifiedAmountPaise === "number" &&
      params.verifiedAmountPaise !== order.amountPaise
    ) {
      throw new Error(
        `Payment amount mismatch: expected ${order.amountPaise} paise, received ${params.verifiedAmountPaise} paise.`
      );
    }

    if (
      params.verifiedCurrency &&
      params.verifiedCurrency.toUpperCase() !== order.currency
    ) {
      throw new Error(
        `Payment currency mismatch: expected ${order.currency}, received ${params.verifiedCurrency}.`
      );
    }

    const resolvedPhone =
      order.customer?.phone ?? order.phone ?? params.phone ?? null;
    const resolvedPhoneE164 =
      order.customer?.phoneE164 ?? order.phoneE164 ?? params.phoneE164 ?? null;
    const shouldSetCustomerPhone = Boolean(params.phone && !order.customer?.phone);
    const shouldSetTopLevelPhone = Boolean(resolvedPhone && !order.phone);
    const shouldSetRazorpayContact = Boolean(
      params.razorpayContact && !order.razorpayContact
    );
    const updatedCustomer: OrderCustomerDetails = shouldSetCustomerPhone
      ? {
          ...order.customer,
          phone: params.phone ?? null,
          phoneE164: params.phoneE164 ?? null,
        }
      : order.customer;
    const updatedRazorpayContact = shouldSetRazorpayContact
      ? params.razorpayContact ?? null
      : order.razorpayContact ?? null;

    if (order.status === "paid") {
      // Idempotent guard: still clear cart if somehow missed
      const needsCartClear =
        order.mode === "cart" && Boolean(order.uid) && !order.cartCleared;

      if (needsCartClear && order.uid) {
        const cartRef = adminDb
          .collection(USERS_COLLECTION)
          .doc(order.uid)
          .collection(CART_SUBCOLLECTION)
          .doc(CURRENT_CART_DOC);
        tx.set(
          cartRef,
          {
            items: {},
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
      }

      const updates: Record<string, unknown> = {
        updatedAt: FieldValue.serverTimestamp(),
      };
      if (needsCartClear) {
        updates.cartCleared = true;
      }
      if (!order.razorpayPaymentId && params.razorpayPaymentId) {
        updates.razorpayPaymentId = params.razorpayPaymentId;
      }
      if (shouldSetCustomerPhone) {
        updates["customer.phone"] = params.phone ?? null;
        updates["customer.phoneE164"] = params.phoneE164 ?? null;
      }
      if (shouldSetTopLevelPhone) {
        updates.phone = resolvedPhone;
        updates.phoneE164 = resolvedPhoneE164;
      }
      if (shouldSetRazorpayContact) {
        updates.razorpayContact = updatedRazorpayContact;
      }

      if (Object.keys(updates).length > 1) {
        tx.update(orderRef, updates);
      }

      return {
        found: true as const,
        alreadyPaid: true,
        order: {
          ...order,
          phone: resolvedPhone,
          phoneE164: resolvedPhoneE164,
          customer: updatedCustomer,
          razorpayContact: updatedRazorpayContact,
          cartCleared: order.cartCleared || needsCartClear,
          razorpayPaymentId:
            order.razorpayPaymentId || params.razorpayPaymentId,
        },
      };
    }

    // Transition order from created/failed -> paid
    const shouldClearCart = order.mode === "cart" && Boolean(order.uid);
    if (shouldClearCart && order.uid) {
      const cartRef = adminDb
        .collection(USERS_COLLECTION)
        .doc(order.uid)
        .collection(CART_SUBCOLLECTION)
        .doc(CURRENT_CART_DOC);

      tx.set(
        cartRef,
        {
          items: {},
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    }

    // Atomically increment usageCount for any offers applied to this paid order
    const appliedOfferIds = Array.from(
      new Set(
        Array.isArray(order.appliedOffers)
          ? order.appliedOffers
              .map((entry) => entry?.offerId)
              .filter((id): id is string => typeof id === "string" && id.trim().length > 0)
          : []
      )
    );
    const shouldCountOfferUsage =
      !order.offerUsageCounted && appliedOfferIds.length > 0;
    if (shouldCountOfferUsage) {
      for (const offerId of appliedOfferIds) {
        const offerRef = adminDb.collection(OFFERS_COLLECTION).doc(offerId);
        tx.set(
          offerRef,
          {
            usageCount: FieldValue.increment(1),
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
      }
    }

    const updatedFields = {
      status: "paid" as const,
      fulfillmentStatus: "confirmed" as const,
      razorpayPaymentId: params.razorpayPaymentId,
      razorpayContact: updatedRazorpayContact,
      paymentMethod: params.paymentMethod ?? order.paymentMethod ?? null,
      verifiedVia: params.source,
      cartCleared: order.mode === "cart" ? shouldClearCart : false,
      offerUsageCounted: Boolean(order.offerUsageCounted || shouldCountOfferUsage),
      failureReason: null,
      paidAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };

    const firestoreUpdates: Record<string, unknown> = {
      ...updatedFields,
    };
    if (shouldSetCustomerPhone) {
      firestoreUpdates["customer.phone"] = params.phone ?? null;
      firestoreUpdates["customer.phoneE164"] = params.phoneE164 ?? null;
    }
    if (shouldSetTopLevelPhone) {
      firestoreUpdates.phone = resolvedPhone;
      firestoreUpdates.phoneE164 = resolvedPhoneE164;
    }

    tx.update(orderRef, firestoreUpdates);

    const updatedOrder: OrderDocument = {
      ...order,
      ...updatedFields,
      phone: resolvedPhone,
      phoneE164: resolvedPhoneE164,
      customer: updatedCustomer,
    };

    return {
      found: true as const,
      alreadyPaid: false,
      countedOffers: shouldCountOfferUsage,
      order: updatedOrder,
    };
  });

  if (!txOutcome.found) {
    return { found: false, alreadyPaid: false };
  }

  if ("countedOffers" in txOutcome && txOutcome.countedOffers) {
    try {
      invalidateOffersCache();
    } catch {
      // Non-fatal cache refresh error
    }
  }

  return {
    found: true,
    alreadyPaid: txOutcome.alreadyPaid,
    order: txOutcome.order,
  };
}

/**
 * Records a failed payment attempt on an unpaid order without overwriting already-paid orders.
 */
export async function markOrderAsFailed(params: {
  razorpayOrderId: string;
  razorpayPaymentId?: string | null;
  reason?: string | null;
}): Promise<void> {
  const orderRef = adminDb
    .collection(ORDERS_COLLECTION)
    .doc(params.razorpayOrderId);

  await adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(orderRef);
    if (!snap.exists) return;

    const order = snap.data() as OrderDocument;
    if (order.status === "paid") {
      return;
    }

    tx.update(orderRef, {
      status: "failed",
      razorpayPaymentId:
        params.razorpayPaymentId ?? order.razorpayPaymentId ?? null,
      failureReason: params.reason ?? "Payment failed.",
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
}
