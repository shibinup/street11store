import { sanitizeOrderSize, type ProductSize } from "@/app/types/order";
import type { ShopProduct } from "@/app/types/shop";

export interface CartItemEntry {
  productId: string;
  size: ProductSize | null;
  quantity: number;
}

/**
 * Canonical cart representation stored in both:
 * - Firestore: users/{uid}/cart/current -> { items: { [itemKey]: { productId, size, quantity } } }
 * - Guest localStorage: { [itemKey]: { productId, size, quantity } }
 *
 * `itemKey` is `${productId}:${size}` when a size is selected, or `${productId}`
 * for legacy cart entries created before size tracking.
 */
export type CartItemsMap = Record<string, CartItemEntry>;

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

export function makeCartItemKey(
  productId: string,
  size?: ProductSize | string | null
): string {
  const normalizedSize = sanitizeOrderSize(size);
  return normalizedSize ? `${productId}:${normalizedSize}` : productId;
}

export function parseCartItemKey(
  rawKey: unknown
): { productId: string; size: ProductSize | null } | null {
  if (typeof rawKey !== "string") return null;
  const trimmed = rawKey.trim();
  if (!trimmed) return null;

  const colonIdx = trimmed.indexOf(":");
  if (colonIdx === -1) {
    const productId = sanitizeProductId(trimmed);
    return productId ? { productId, size: null } : null;
  }

  const productId = sanitizeProductId(trimmed.slice(0, colonIdx));
  const size = sanitizeOrderSize(trimmed.slice(colonIdx + 1));
  if (!productId || !size) {
    return null;
  }
  return { productId, size };
}

export function sanitizeCartItemKey(rawKey: unknown): string | null {
  const parsed = parseCartItemKey(rawKey);
  if (!parsed) return null;
  return makeCartItemKey(parsed.productId, parsed.size);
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
    const parsedKey = parseCartItemKey(key);

    if (
      value &&
      typeof value === "object" &&
      !Array.isArray(value)
    ) {
      const obj = value as Record<string, unknown>;
      const productId =
        sanitizeProductId(obj.productId) ?? parsedKey?.productId ?? null;
      const size =
        sanitizeOrderSize(obj.size) ?? parsedKey?.size ?? null;
      const quantity = sanitizeCartQuantity(obj.quantity);

      if (!productId || quantity <= 0) continue;

      const itemKey = makeCartItemKey(productId, size);
      if (cleaned[itemKey]) {
        cleaned[itemKey].quantity = Math.min(
          MAX_CART_ITEM_QTY,
          cleaned[itemKey].quantity + quantity
        );
      } else {
        if (count >= MAX_CART_UNIQUE_ITEMS) break;
        cleaned[itemKey] = { productId, size, quantity };
        count++;
      }
      continue;
    }

    // Backward compatibility with legacy { [productId]: quantity } entries
    if (!parsedKey) continue;
    const quantity = sanitizeCartQuantity(value);
    if (quantity <= 0) continue;

    const itemKey = makeCartItemKey(parsedKey.productId, parsedKey.size);
    if (cleaned[itemKey]) {
      cleaned[itemKey].quantity = Math.min(
        MAX_CART_ITEM_QTY,
        cleaned[itemKey].quantity + quantity
      );
    } else {
      if (count >= MAX_CART_UNIQUE_ITEMS) break;
      cleaned[itemKey] = {
        productId: parsedKey.productId,
        size: parsedKey.size,
        quantity,
      };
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
