import {
  sanitizeCartItemsMap,
  type CartItemsMap,
} from "@/app/types/cart";

export const GUEST_CART_STORAGE_KEY = "street11_cart";

export function readGuestCart(): CartItemsMap {
  if (typeof window === "undefined") return {};

  try {
    const raw = window.localStorage.getItem(GUEST_CART_STORAGE_KEY);
    if (!raw) return {};

    const parsed: unknown = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === "object" &&
      !Array.isArray(parsed) &&
      "items" in parsed &&
      typeof (parsed as { items?: unknown }).items === "object"
    ) {
      return sanitizeCartItemsMap((parsed as { items: unknown }).items);
    }

    return sanitizeCartItemsMap(parsed);
  } catch {
    return {};
  }
}

export function writeGuestCart(items: CartItemsMap): void {
  if (typeof window === "undefined") return;

  try {
    const cleaned = sanitizeCartItemsMap(items);
    if (Object.keys(cleaned).length === 0) {
      window.localStorage.removeItem(GUEST_CART_STORAGE_KEY);
      return;
    }

    window.localStorage.setItem(
      GUEST_CART_STORAGE_KEY,
      JSON.stringify(cleaned)
    );
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully
  }
}

export function clearGuestCart(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(GUEST_CART_STORAGE_KEY);
  } catch {
    // Ignore storage errors gracefully
  }
}
