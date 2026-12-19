import type { AppliedOfferSummary } from "@/app/types/offer";

export type CheckoutMode = "buy-now" | "cart";

export type OrderPaymentStatus = "created" | "paid" | "failed" | "refunded";

export type OrderFulfillmentStatus =
  | "pending_payment"
  | "confirmed"
  | "processing"
  | "shipped"
  | "rejected"
  | "delivered"
  | "cancelled";

export const VALID_PRODUCT_SIZES = ["S", "M", "L", "XL", "2XL"] as const;
export const KIDS_PRODUCT_SIZES = ["0-6 years", "7-14 years"] as const;
export const ALL_PRODUCT_SIZES = [
  ...VALID_PRODUCT_SIZES,
  ...KIDS_PRODUCT_SIZES,
] as const;
export type AdultProductSize = (typeof VALID_PRODUCT_SIZES)[number];
export type KidsProductSize = (typeof KIDS_PRODUCT_SIZES)[number];
export type ProductSize = (typeof ALL_PRODUCT_SIZES)[number];

export interface OrderCustomerDetails {
  name: string;
  address: string;
  pincode: string;
  country: string;
  city: string;
  state: string;
  whatsapp: string;
  whatsappE164: string;
  phone?: string | null;
  phoneE164?: string | null;
  email?: string | null;
}

export interface OrderLineItem {
  productId: string;
  name: string;
  unitPrice: number;
  originalUnitPrice?: number;
  discountPerUnit?: number;
  quantity: number;
  lineTotal: number;
  originalLineTotal?: number;
  offerId?: string | null;
  offerTitle?: string | null;
  offerBadgeLabel?: string | null;
  size?: string | null;
  section?: string | null;
  customizationMethod: string;
  sleeveVariant?: string | null;
  imageUrl?: string | null;
}

export interface OrderDocument {
  orderNumber: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string | null;
  razorpayContact?: string | null;
  paymentMethod?: string | null;
  mode: CheckoutMode;
  uid?: string | null;
  isGuest: boolean;
  status: OrderPaymentStatus;
  fulfillmentStatus: OrderFulfillmentStatus;
  currency: "INR";
  originalSubtotal?: number;
  itemDiscountTotal?: number;
  orderDiscountAmount?: number;
  discountAmount?: number;
  couponCode?: string | null;
  appliedOffers?: AppliedOfferSummary[];
  offerUsageCounted?: boolean;
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  amountPaise: number;
  paidAmountPaise?: number | null;
  paidAmount?: number | null;
  amountVerified?: boolean;
  totalQuantity: number;
  items: OrderLineItem[];
  phone?: string | null;
  phoneE164?: string | null;
  customer: OrderCustomerDetails;
  cartCleared: boolean;
  verifiedVia?: "verify_endpoint" | "webhook" | null;
  failureReason?: string | null;
  shippedAt?: unknown;
  rejectedAt?: unknown;
  processedBy?: string | null;
  trackingNote?: string | null;
  rejectionReason?: string | null;
  createdAt: unknown;
  updatedAt: unknown;
  paidAt?: unknown;
}

export interface AdminOrderRecord {
  id: string;
  orderNumber: string;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  razorpayContact: string | null;
  paymentMethod: string | null;
  mode: CheckoutMode;
  uid: string | null;
  isGuest: boolean;
  status: OrderPaymentStatus;
  fulfillmentStatus: OrderFulfillmentStatus;
  currency: "INR";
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
  paidAmountPaise: number | null;
  paidAmount: number | null;
  totalQuantity: number;
  items: OrderLineItem[];
  phone: string | null;
  phoneE164: string | null;
  customer: OrderCustomerDetails;
  cartCleared: boolean;
  verifiedVia: "verify_endpoint" | "webhook" | null;
  failureReason: string | null;
  processedBy: string | null;
  trackingNote: string | null;
  rejectionReason: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  paidAt: string | null;
  shippedAt: string | null;
  rejectedAt: string | null;
}

export interface CreateOrderItemInput {
  productId: string;
  quantity: number;
  size?: string;
}

export interface CreateRazorpayOrderResponse {
  success: boolean;
  keyId?: string;
  razorpayOrderId?: string;
  orderNumber?: string;
  amountPaise?: number;
  currency?: "INR";
  originalSubtotal?: number;
  itemDiscountTotal?: number;
  orderDiscountAmount?: number;
  discountAmount?: number;
  couponCode?: string | null;
  appliedOffers?: AppliedOfferSummary[];
  subtotal?: number;
  shippingFee?: number;
  totalAmount?: number;
  totalQuantity?: number;
  customer?: {
    name: string;
    whatsapp: string;
    phone?: string | null;
    email?: string | null;
  };
  error?: string;
}

export interface VerifyRazorpayPaymentResponse {
  success: boolean;
  orderId?: string;
  orderNumber?: string;
  razorpayPaymentId?: string;
  status?: OrderPaymentStatus;
  mode?: CheckoutMode;
  clearClientCart?: boolean;
  originalSubtotal?: number;
  itemDiscountTotal?: number;
  orderDiscountAmount?: number;
  discountAmount?: number;
  couponCode?: string | null;
  appliedOffers?: AppliedOfferSummary[];
  subtotal?: number;
  shippingFee?: number;
  totalAmount?: number;
  totalQuantity?: number;
  items?: OrderLineItem[];
  customer?: {
    name: string;
    whatsapp: string;
    phone?: string | null;
    email?: string | null;
  };
  error?: string;
}

export function sanitizeOrderSize(raw: unknown): ProductSize | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  const upper = trimmed.toUpperCase();
  if ((VALID_PRODUCT_SIZES as readonly string[]).includes(upper)) {
    return upper as AdultProductSize;
  }
  const kidsNormalized = trimmed.toLowerCase().replace(/\s+/g, " ");
  if ((KIDS_PRODUCT_SIZES as readonly string[]).includes(kidsNormalized)) {
    return kidsNormalized as KidsProductSize;
  }
  return undefined;
}

export function getSizesForSection(
  section?: unknown
): readonly ProductSize[] {
  const normalized =
    typeof section === "string"
      ? section.toLowerCase().trim().replace(/\s+/g, "-")
      : "";
  if (normalized === "kids" || normalized === "kids-section") {
    return KIDS_PRODUCT_SIZES;
  }
  return VALID_PRODUCT_SIZES;
}

export function isValidSizeForSection(
  rawSize: unknown,
  section?: unknown
): rawSize is ProductSize {
  const size = sanitizeOrderSize(rawSize);
  if (!size) return false;
  return (getSizesForSection(section) as readonly string[]).includes(size);
}

/**
 * Normalizes a user-supplied WhatsApp number into digits-only E.164 (without leading `+`).
 * - Strips leading international `00` dialing prefix when followed by a country code.
 * - 10-digit Indian mobile numbers starting with 6-9 automatically get `91` prepended.
 * - Numbers starting with `0` followed by 10 digits are normalized to `91` + 10 digits.
 */
export function normalizeWhatsAppDigits(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00") && digits.length > 10) {
    digits = digits.slice(2);
  }
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return `91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("0") && /^0[6-9]\d{9}$/.test(digits)) {
    return `91${digits.slice(1)}`;
  }
  return digits;
}

export function formatE164WithPlus(digits: string): string {
  const clean = digits.replace(/\D/g, "");
  return clean ? `+${clean}` : "";
}

export type ParsedPhoneResult =
  | { ok: true; value: string | null; e164: string | null }
  | { ok: false; error: string };

/**
 * Validates and normalizes a required or optional phone/WhatsApp number (7–15 digits).
 */
export function parsePhoneNumber(
  raw: unknown,
  options: { required: boolean; label: string }
): ParsedPhoneResult {
  if (raw === undefined || raw === null) {
    if (options.required) {
      return {
        ok: false,
        error: `Please enter a valid ${options.label} (7–15 digits).`,
      };
    }
    return { ok: true, value: null, e164: null };
  }

  if (typeof raw !== "string") {
    return {
      ok: false,
      error: `Please enter a valid ${options.label} (7–15 digits).`,
    };
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    if (options.required) {
      return {
        ok: false,
        error: `Please enter a valid ${options.label} (7–15 digits).`,
      };
    }
    return { ok: true, value: null, e164: null };
  }

  const rawDigits = trimmed.replace(/\D/g, "");
  if (rawDigits.length < 7 || rawDigits.length > 15) {
    return {
      ok: false,
      error: `Please enter a valid ${options.label} (7–15 digits).`,
    };
  }

  const normalizedDigits = normalizeWhatsAppDigits(trimmed);
  return {
    ok: true,
    value: trimmed,
    e164: formatE164WithPlus(normalizedDigits),
  };
}
