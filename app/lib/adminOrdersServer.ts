import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/app/lib/firebaseAdmin";
import type { AppliedOfferSummary } from "@/app/types/offer";
import type {
  AdminOrderRecord,
  CheckoutMode,
  OrderCustomerDetails,
  OrderFulfillmentStatus,
  OrderLineItem,
  OrderPaymentStatus,
} from "@/app/types/order";

const ORDERS_COLLECTION = "orders";
const DEFAULT_PENDING_LIMIT = 50;
const MAX_PENDING_LIMIT = 100;
const MAX_NOTE_LENGTH = 500;

/**
 * Unprocessed fulfillment statuses shown by default on `/admin/orders`.
 * Shipped, rejected, delivered, cancelled, and abandoned unpaid orders are excluded
 * at the Firestore query level to avoid unnecessary document reads.
 */
const UNPROCESSED_FULFILLMENT_STATUSES: OrderFulfillmentStatus[] = [
  "confirmed",
  "processing",
];

function toIsoTimestamp(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === "string") return value;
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
    const parsed = Number.parseFloat(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function asNullableNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number.parseFloat(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function normalizePaymentStatus(value: unknown): OrderPaymentStatus {
  if (
    value === "created" ||
    value === "paid" ||
    value === "failed" ||
    value === "refunded"
  ) {
    return value;
  }
  return "created";
}

function normalizeFulfillmentStatus(value: unknown): OrderFulfillmentStatus {
  if (
    value === "pending_payment" ||
    value === "confirmed" ||
    value === "processing" ||
    value === "shipped" ||
    value === "rejected" ||
    value === "delivered" ||
    value === "cancelled"
  ) {
    return value;
  }
  return "pending_payment";
}

function normalizeCheckoutMode(value: unknown): CheckoutMode {
  return value === "buy-now" ? "buy-now" : "cart";
}

function normalizeItems(rawItems: unknown): OrderLineItem[] {
  if (!Array.isArray(rawItems)) return [];
  return rawItems
    .filter((entry): entry is Record<string, unknown> =>
      Boolean(entry && typeof entry === "object")
    )
    .map((item) => ({
      productId: String(item.productId ?? ""),
      name: String(item.name ?? "Matchday Jersey"),
      unitPrice: asNumber(item.unitPrice, 0),
      originalUnitPrice: asNullableNumber(item.originalUnitPrice) ?? undefined,
      discountPerUnit: asNullableNumber(item.discountPerUnit) ?? undefined,
      quantity: Math.max(1, Math.floor(asNumber(item.quantity, 1))),
      lineTotal: asNumber(item.lineTotal, 0),
      originalLineTotal: asNullableNumber(item.originalLineTotal) ?? undefined,
      offerId:
        typeof item.offerId === "string" && item.offerId ? item.offerId : null,
      offerTitle:
        typeof item.offerTitle === "string" && item.offerTitle
          ? item.offerTitle
          : null,
      offerBadgeLabel:
        typeof item.offerBadgeLabel === "string" && item.offerBadgeLabel
          ? item.offerBadgeLabel
          : null,
      size: typeof item.size === "string" && item.size ? item.size : null,
      section:
        typeof item.section === "string" && item.section ? item.section : null,
      customizationMethod: String(item.customizationMethod ?? "normal"),
      sleeveVariant:
        typeof item.sleeveVariant === "string" && item.sleeveVariant
          ? item.sleeveVariant
          : null,
      imageUrl:
        typeof item.imageUrl === "string" && item.imageUrl
          ? item.imageUrl
          : null,
    }));
}

function normalizeCustomer(
  rawCustomer: unknown,
  topLevelPhone: unknown,
  topLevelPhoneE164: unknown
): OrderCustomerDetails {
  const c =
    rawCustomer && typeof rawCustomer === "object"
      ? (rawCustomer as Record<string, unknown>)
      : {};

  const phone =
    typeof c.phone === "string" && c.phone.trim()
      ? c.phone.trim()
      : typeof topLevelPhone === "string" && topLevelPhone.trim()
        ? topLevelPhone.trim()
        : null;

  const phoneE164 =
    typeof c.phoneE164 === "string" && c.phoneE164.trim()
      ? c.phoneE164.trim()
      : typeof topLevelPhoneE164 === "string" && topLevelPhoneE164.trim()
        ? topLevelPhoneE164.trim()
        : null;

  return {
    name: String(c.name ?? ""),
    address: String(c.address ?? ""),
    pincode: String(c.pincode ?? ""),
    country: String(c.country ?? "India"),
    city: String(c.city ?? ""),
    state: String(c.state ?? ""),
    whatsapp: String(c.whatsapp ?? ""),
    whatsappE164: String(c.whatsappE164 ?? c.whatsapp ?? ""),
    phone,
    phoneE164,
    email: typeof c.email === "string" && c.email.trim() ? c.email.trim() : null,
  };
}

export function serializeOrderDoc(
  id: string,
  data: FirebaseFirestore.DocumentData
): AdminOrderRecord {
  const customer = normalizeCustomer(data.customer, data.phone, data.phoneE164);

  return {
    id,
    orderNumber: String(data.orderNumber ?? id),
    razorpayOrderId: String(data.razorpayOrderId ?? id),
    razorpayPaymentId:
      typeof data.razorpayPaymentId === "string" && data.razorpayPaymentId
        ? data.razorpayPaymentId
        : null,
    razorpayContact:
      typeof data.razorpayContact === "string" && data.razorpayContact
        ? data.razorpayContact
        : null,
    paymentMethod:
      typeof data.paymentMethod === "string" && data.paymentMethod
        ? data.paymentMethod
        : null,
    mode: normalizeCheckoutMode(data.mode),
    uid: typeof data.uid === "string" && data.uid ? data.uid : null,
    isGuest: Boolean(data.isGuest),
    status: normalizePaymentStatus(data.status),
    fulfillmentStatus: normalizeFulfillmentStatus(data.fulfillmentStatus),
    currency: "INR",
    originalSubtotal: asNumber(data.originalSubtotal, asNumber(data.subtotal, 0)),
    itemDiscountTotal: asNumber(data.itemDiscountTotal, 0),
    orderDiscountAmount: asNumber(data.orderDiscountAmount, 0),
    discountAmount: asNumber(data.discountAmount, 0),
    couponCode:
      typeof data.couponCode === "string" && data.couponCode.trim()
        ? data.couponCode.trim()
        : null,
    appliedOffers: Array.isArray(data.appliedOffers)
      ? (data.appliedOffers.filter(
          (entry): entry is AppliedOfferSummary =>
            Boolean(entry && typeof entry === "object" && "offerId" in entry)
        ) as AppliedOfferSummary[])
      : [],
    subtotal: asNumber(data.subtotal, 0),
    shippingFee: asNumber(data.shippingFee, 0),
    totalAmount: asNumber(data.totalAmount, 0),
    amountPaise: asNumber(data.amountPaise, 0),
    paidAmountPaise: asNullableNumber(data.paidAmountPaise),
    paidAmount: asNullableNumber(data.paidAmount),
    totalQuantity: Math.max(0, Math.floor(asNumber(data.totalQuantity, 0))),
    items: normalizeItems(data.items),
    phone: customer.phone ?? null,
    phoneE164: customer.phoneE164 ?? null,
    customer,
    cartCleared: Boolean(data.cartCleared),
    verifiedVia:
      data.verifiedVia === "verify_endpoint" || data.verifiedVia === "webhook"
        ? data.verifiedVia
        : null,
    failureReason:
      typeof data.failureReason === "string" && data.failureReason
        ? data.failureReason
        : null,
    processedBy:
      typeof data.processedBy === "string" && data.processedBy
        ? data.processedBy
        : null,
    trackingNote:
      typeof data.trackingNote === "string" && data.trackingNote
        ? data.trackingNote
        : null,
    rejectionReason:
      typeof data.rejectionReason === "string" && data.rejectionReason
        ? data.rejectionReason
        : null,
    createdAt: toIsoTimestamp(data.createdAt),
    updatedAt: toIsoTimestamp(data.updatedAt),
    paidAt: toIsoTimestamp(data.paidAt),
    shippedAt: toIsoTimestamp(data.shippedAt),
    rejectedAt: toIsoTimestamp(data.rejectedAt),
  };
}

/**
 * Fetches only unprocessed orders (confirmed / processing — i.e., paid and neither
 * shipped nor rejected by admin) to minimize Firestore reads.
 */
export async function listUnprocessedAdminOrders(
  requestedLimit = DEFAULT_PENDING_LIMIT
): Promise<AdminOrderRecord[]> {
  const limit =
    Number.isFinite(requestedLimit) && requestedLimit > 0
      ? Math.min(Math.floor(requestedLimit), MAX_PENDING_LIMIT)
      : DEFAULT_PENDING_LIMIT;

  const snapshot = await adminDb
    .collection(ORDERS_COLLECTION)
    .where("fulfillmentStatus", "in", UNPROCESSED_FULFILLMENT_STATUSES)
    .limit(limit)
    .get();

  const orders = snapshot.docs.map((doc) =>
    serializeOrderDoc(doc.id, doc.data())
  );

  // Sort newest first in memory so no Firestore composite index is required.
  orders.sort((a, b) => {
    const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return tB - tA;
  });

  return orders;
}

/**
 * Looks up a single order by exact Order ID (`razorpayOrderId` document ID or `orderNumber`)
 * without scanning the collection (at most 1 document read).
 */
export async function findAdminOrderById(
  rawOrderId: string
): Promise<AdminOrderRecord | null> {
  const trimmed = rawOrderId.trim();
  if (!trimmed || trimmed.includes("/")) {
    return null;
  }

  const ordersRef = adminDb.collection(ORDERS_COLLECTION);

  // 1. Razorpay order ID (stored directly as the Firestore document ID)
  if (trimmed.startsWith("order_")) {
    const docSnap = await ordersRef.doc(trimmed).get();
    if (!docSnap.exists || !docSnap.data()) return null;
    return serializeOrderDoc(docSnap.id, docSnap.data()!);
  }

  // 2. Store orderNumber (e.g. S11-20261209-A1B2C3)
  if (/^S11-/i.test(trimmed)) {
    const querySnap = await ordersRef
      .where("orderNumber", "==", trimmed.toUpperCase())
      .limit(1)
      .get();
    if (querySnap.empty) return null;
    const first = querySnap.docs[0];
    return serializeOrderDoc(first.id, first.data());
  }

  // 3. Fallback: try direct doc ID first, then exact orderNumber match
  const directSnap = await ordersRef.doc(trimmed).get();
  if (directSnap.exists && directSnap.data()) {
    return serializeOrderDoc(directSnap.id, directSnap.data()!);
  }

  const fallbackQuery = await ordersRef
    .where("orderNumber", "==", trimmed)
    .limit(1)
    .get();
  if (fallbackQuery.empty) return null;
  const matched = fallbackQuery.docs[0];
  return serializeOrderDoc(matched.id, matched.data());
}

export type AdminOrderAction = "ship" | "reject";

export async function updateAdminOrderAction(params: {
  orderId: string;
  action: AdminOrderAction;
  note?: string;
  adminUid: string;
}): Promise<
  | { ok: true; order: AdminOrderRecord; message: string }
  | { ok: false; status: number; error: string }
> {
  const cleanId = params.orderId.trim();
  if (!cleanId || cleanId.includes("/")) {
    return { ok: false, status: 400, error: "Valid order ID is required." };
  }

  const cleanNote =
    typeof params.note === "string"
      ? params.note.trim().slice(0, MAX_NOTE_LENGTH)
      : "";

  const orderRef = adminDb.collection(ORDERS_COLLECTION).doc(cleanId);

  const txResult = await adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(orderRef);
    if (!snap.exists || !snap.data()) {
      return {
        ok: false as const,
        status: 404,
        error: "Order not found.",
      };
    }

    const current = snap.data()!;
    const currentStatus = normalizePaymentStatus(current.status);
    const currentFulfillment = normalizeFulfillmentStatus(
      current.fulfillmentStatus
    );

    if (params.action === "ship") {
      if (currentStatus !== "paid") {
        return {
          ok: false as const,
          status: 400,
          error: "Cannot mark an unpaid order as shipped.",
        };
      }
      if (currentFulfillment === "shipped") {
        return {
          ok: false as const,
          status: 400,
          error: "Order is already marked as shipped.",
        };
      }

      const nowIso = new Date().toISOString();
      const updates: Record<string, unknown> = {
        fulfillmentStatus: "shipped",
        shippedAt: FieldValue.serverTimestamp(),
        processedBy: params.adminUid,
        updatedAt: FieldValue.serverTimestamp(),
      };
      if (cleanNote) {
        updates.trackingNote = cleanNote;
      }

      tx.update(orderRef, updates);

      const serialized = serializeOrderDoc(snap.id, {
        ...current,
        ...updates,
        shippedAt: nowIso,
        updatedAt: nowIso,
      });

      return {
        ok: true as const,
        order: serialized,
        message: `Order ${serialized.orderNumber} marked as shipped.`,
      };
    }

    // Reject action
    if (currentFulfillment === "rejected") {
      return {
        ok: false as const,
        status: 400,
        error: "Order is already rejected.",
      };
    }

    const nowIso = new Date().toISOString();
    const updates: Record<string, unknown> = {
      fulfillmentStatus: "rejected",
      rejectedAt: FieldValue.serverTimestamp(),
      processedBy: params.adminUid,
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (cleanNote) {
      updates.rejectionReason = cleanNote;
    }

    tx.update(orderRef, updates);

    const serialized = serializeOrderDoc(snap.id, {
      ...current,
      ...updates,
      rejectedAt: nowIso,
      updatedAt: nowIso,
    });

    return {
      ok: true as const,
      order: serialized,
      message: `Order ${serialized.orderNumber} marked as rejected.`,
    };
  });

  return txResult;
}
