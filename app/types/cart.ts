import type { ShopProduct } from "@/app/types/shop";

/**
 * Canonical cart representation stored in both:
 * - Firestore: users/{uid}/cart/current -> { items: { [productId]: quantity } }
 * - Guest localStorage: { [productId]: quantity }
 */
export type CartItemsMap = Record<string, number>;

export const MAX_CART_ITEM_QTY = 99;
export const MAX_CART_UNIQUE_ITEMS = 50;

const VALID_PRODUCT_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export function sanitizeProductId(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || !VALID_PRODUCT_ID_RE.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function sanitizeCartQuantity(
  raw: unknown,
  options?: { allowZero?: boolean }
): number {
  const num =
    typeof raw === "number"
      ? raw
      : typeof raw === "string"
        ? Number(raw.trim())
        : Number.NaN;

  if (!Number.isFinite(num)) return 0;
  const rounded = Math.floor(num);

  if (rounded <= 0) {
    return options?.allowZero ? 0 : 0;
  }

  return Math.min(MAX_CART_ITEM_QTY, rounded);
}

export function sanitizeCartItemsMap(raw: unknown): CartItemsMap {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }

  const record = raw as Record<string, unknown>;
  const cleaned: CartItemsMap = {};
  let count = 0;

  for (const [key, value] of Object.entries(record)) {
    if (count >= MAX_CART_UNIQUE_ITEMS) break;
    const productId = sanitizeProductId(key);
    const quantity = sanitizeCartQuantity(value);
    if (productId && quantity > 0) {
      cleaned[productId] = quantity;
      count++;
    }
  }

  return cleaned;
}

export interface CartApiResponse {
  success: boolean;
  items: CartItemsMap;
  products?: Record<string, ShopProduct | null>;
  error?: string;
}

export interface CartProductsApiResponse {
  success: boolean;
  products: Record<string, ShopProduct | null>;
  error?: string;
}
