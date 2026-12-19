import type { ShopProduct } from "@/app/types/shop";

export const STORE_WHATSAPP_NUMBER = "+91 9746642994";
export const STORE_WHATSAPP_DIGITS = "919746642994";
export const BUY_NOW_STORAGE_KEY = "street11_buy_now_item";
export const APPLIED_COUPON_STORAGE_KEY = "street11_applied_coupon";

export interface BuyNowSnapshot {
  product: ShopProduct;
  quantity: number;
  size?: string;
}

/**
 * Calculates domestic shipping fee based on total item quantity:
 * - 1–7 items: ₹70
 * - 8–12 items: ₹110
 * - 13+ items: ₹180
 */
export function calculateShippingFee(totalQuantity: number): number {
  if (!Number.isFinite(totalQuantity) || totalQuantity <= 0) return 0;
  if (totalQuantity <= 7) return 70;
  if (totalQuantity <= 12) return 110;
  return 180;
}

export function getShippingTierLabel(totalQuantity: number): string {
  if (!Number.isFinite(totalQuantity) || totalQuantity <= 0) return "0 items";
  if (totalQuantity <= 7) return "1–7 kits";
  if (totalQuantity <= 12) return "8–12 kits";
  return "13+ kits";
}

export function saveBuyNowSnapshot(snapshot: BuyNowSnapshot): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      BUY_NOW_STORAGE_KEY,
      JSON.stringify({
        product: snapshot.product,
        quantity: Math.max(1, Math.floor(snapshot.quantity || 1)),
        size: snapshot.size || "",
      })
    );
  } catch {
    // Ignore sessionStorage errors in restricted browser modes
  }
}

export function readBuyNowSnapshot(): BuyNowSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(BUY_NOW_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BuyNowSnapshot> | null;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      !parsed.product ||
      typeof parsed.product.id !== "string"
    ) {
      return null;
    }
    const qty =
      typeof parsed.quantity === "number" && Number.isFinite(parsed.quantity)
        ? Math.max(1, Math.floor(parsed.quantity))
        : 1;
    return {
      product: parsed.product,
      quantity: qty,
      size: typeof parsed.size === "string" ? parsed.size : undefined,
    };
  } catch {
    return null;
  }
}

export function clearBuyNowSnapshot(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(BUY_NOW_STORAGE_KEY);
  } catch {
    // Ignore sessionStorage errors in restricted browser modes
  }
}

export function saveAppliedCouponCode(code: string): void {
  if (typeof window === "undefined") return;
  try {
    const cleaned = code.trim().toUpperCase();
    if (cleaned) {
      window.sessionStorage.setItem(APPLIED_COUPON_STORAGE_KEY, cleaned);
    } else {
      window.sessionStorage.removeItem(APPLIED_COUPON_STORAGE_KEY);
    }
  } catch {
    // Ignore sessionStorage errors
  }
}

export function readAppliedCouponCode(): string {
  if (typeof window === "undefined") return "";
  try {
    return (window.sessionStorage.getItem(APPLIED_COUPON_STORAGE_KEY) || "")
      .trim()
      .toUpperCase();
  } catch {
    return "";
  }
}

export function clearAppliedCouponCode(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(APPLIED_COUPON_STORAGE_KEY);
  } catch {
    // Ignore sessionStorage errors
  }
}
