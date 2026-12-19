"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/components/AuthProvider";
import { useCart } from "@/app/components/CartProvider";
import { useOffers } from "@/app/components/OffersProvider";
import { computeCartPricing } from "@/app/lib/offersEngine";
import {
  clearAppliedCouponCode,
  readAppliedCouponCode,
  saveAppliedCouponCode,
} from "@/app/lib/checkoutUtils";
import { getOfferBadgeLabel } from "@/app/types/offer";
import {
  ArrowIcon,
  CartIcon,
  CloseIcon,
  GoogleIcon,
  RefreshIcon,
  TruckIcon,
} from "@/app/components/icons";
import { MAX_CART_ITEM_QTY } from "@/app/types/cart";
import {
  getSizesForSection,
  isValidSizeForSection,
  type ProductSize,
} from "@/app/types/order";
import {
  formatCustomizationMethod,
  type ShopProduct,
} from "@/app/types/shop";

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1517466787929-bc90951d0974?q=80&w=800&auto=format&fit=crop";

interface ResolvedCartEntry {
  itemKey: string;
  productId: string;
  size: ProductSize | null;
  quantity: number;
  product: ShopProduct | null | undefined;
}

export default function CartPageClient() {
  const router = useRouter();
  const { user, signInWithGoogle, isSigningIn } = useAuth();
  const {
    items,
    productsById,
    totalItems,
    uniqueCount,
    isLoading,
    isLoadingProducts,
    isMutating,
    error,
    isGuest,
    updateQuantity,
    updateItemSize,
    removeItem,
    clearCart,
    ensureProductsLoaded,
    refreshCart,
    clearError,
  } = useCart();

  const [confirmClear, setConfirmClear] = useState(false);
  const showConfirmClear = confirmClear && uniqueCount > 0;
  const { offers } = useOffers();

  // Read the clock only on the client, after mount, so Date.now() is never
  // evaluated during prerender. Refreshes every minute so offer expiry/start
  // times are respected while the page stays open.
  const [nowMs, setNowMs] = useState<number | null>(null);
  useEffect(() => {
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string>(() =>
    readAppliedCouponCode()
  );
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponSuccess, setCouponSuccess] = useState<string | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  // Resolve product details only for IDs missing from client cache
  useEffect(() => {
    if (isLoading) return;
    if (uniqueCount > 0) {
      void ensureProductsLoaded();
    }
  }, [isLoading, uniqueCount, ensureProductsLoaded]);

  const entries: ResolvedCartEntry[] = useMemo(
    () =>
      Object.entries(items).map(([itemKey, entry]) => ({
        itemKey,
        productId: entry.productId,
        size: entry.size,
        quantity: entry.quantity,
        product:
          entry.productId in productsById
            ? productsById[entry.productId]
            : undefined,
      })),
    [items, productsById]
  );

  const {
    pricing,
    availableItemCount,
    unavailableCount,
    missingSizeCount,
    itemPricingByKey,
  } = useMemo(() => {
    const pricedInputs: {
      itemKey: string;
      productId: string;
      price: number;
      quantity: number;
      section?: string | null;
      customizationMethod?: string | null;
      sleeveVariant?: string | null;
    }[] = [];
    let available = 0;
    let unavailable = 0;
    let missingSize = 0;

    for (const entry of entries) {
      if (entry.product === null) {
        unavailable += 1;
        continue;
      }
      if (entry.product) {
        pricedInputs.push({
          itemKey: entry.itemKey,
          productId: entry.product.id,
          price: entry.product.price,
          quantity: entry.quantity,
          section: entry.product.section,
          customizationMethod: entry.product.customizationMethod,
          sleeveVariant: entry.product.sleeveVariant,
        });
        available += entry.quantity;
        if (!isValidSizeForSection(entry.size, entry.product.section)) {
          missingSize += 1;
        }
      }
    }

    // Until the client clock is known, price without offers. `nowMs` is always
    // passed so computeCartPricing never falls back to Date.now() during render.
    const computed = computeCartPricing(
      pricedInputs,
      nowMs === null ? [] : offers,
      {
        couponCode: appliedCoupon || null,
        nowMs: nowMs ?? 0,
      }
    );
    const byKey = new Map(
      pricedInputs.map((input, idx) => [input.itemKey, computed.items[idx]])
    );

    return {
      pricing: computed,
      availableItemCount: available,
      unavailableCount: unavailable,
      missingSizeCount: missingSize,
      itemPricingByKey: byKey,
    };
  }, [entries, offers, appliedCoupon, nowMs]);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError(null);
    setCouponSuccess(null);

    const code = couponInput.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    if (!code) {
      setCouponError("Please enter a promo code.");
      return;
    }

    const validItems = entries
      .filter((entry) => entry.product)
      .map((entry) => ({
        productId: entry.product!.id,
        quantity: entry.quantity,
      }));

    if (validItems.length === 0) {
      setCouponError("Add available kits before applying a promo code.");
      return;
    }

    setValidatingCoupon(true);
    try {
      const res = await fetch("/api/offers/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, items: validItems }),
      });
      const data = (await res.json().catch(() => null)) as {
        success?: boolean;
        code?: string;
        discountAmount?: number;
        error?: string;
      } | null;
      if (!res.ok || !data?.success || !data.code) {
        throw new Error(data?.error || "Invalid promo code.");
      }
      setAppliedCoupon(data.code);
      saveAppliedCouponCode(data.code);
      setCouponInput("");
      setCouponSuccess(
        `Applied ${data.code} — you save ₹${(data.discountAmount ?? 0).toLocaleString("en-IN")}!`
      );
    } catch (err) {
      setCouponError(
        err instanceof Error ? err.message : "Could not apply promo code."
      );
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon("");
    clearAppliedCouponCode();
    setCouponError(null);
    setCouponSuccess(null);
  };

  const handleQtyInput = (itemKey: string, rawValue: string) => {
    const digits = rawValue.replace(/\D/g, "");
    if (!digits) {
      void updateQuantity(itemKey, 1);
      return;
    }
    const parsed = Math.min(
      MAX_CART_ITEM_QTY,
      Math.max(1, Number.parseInt(digits, 10))
    );
    void updateQuantity(itemKey, parsed);
  };

  const itemsLabel = isLoading
    ? "Loading your cart…"
    : totalItems === 0
      ? "Your cart is empty"
      : `${totalItems} ${totalItems === 1 ? "item" : "items"}`;

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-black">
      {/* HEADER */}
      <section className="bg-[#EFECE4]/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="font-bebas text-4xl sm:text-5xl uppercase tracking-wide leading-none">
                Shopping Cart
              </h1>
              <p className="mt-2 text-sm text-black/60">
                {itemsLabel}
                {!isGuest && user?.email ? ` · ${user.email}` : ""}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {isMutating && (
                <span className="text-xs text-black/55 mr-1">Saving…</span>
              )}

              <button
                type="button"
                onClick={() => void refreshCart()}
                disabled={isLoading || isLoadingProducts}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-white text-sm font-medium text-black/80 hover:text-black hover:bg-white/70 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshIcon className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>

              <Link
                href="/shop"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-black text-sm font-medium text-[#FAF9F6] hover:bg-neutral-800 transition-colors"
              >
                <span>Continue shopping</span>
                <ArrowIcon className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* GUEST SYNC NOTICE */}
        {!isLoading && isGuest && (
          <div className="mb-5 rounded-xl bg-white px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-black/70">
              <span className="font-semibold text-black">
                Shopping as a guest.
              </span>{" "}
              Sign in with Google to keep your cart synced across devices.
            </p>

            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              disabled={isSigningIn}
              className="shrink-0 inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg bg-[#F7F5F0] hover:bg-[#EFECE4] text-sm font-medium text-black transition-colors cursor-pointer disabled:opacity-50"
            >
              <GoogleIcon className="w-4 h-4 shrink-0" />
              <span>{isSigningIn ? "Signing in…" : "Sign in with Google"}</span>
            </button>
          </div>
        )}

        {/* ERROR BANNER */}
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl bg-red-50 px-4 py-3 flex items-center justify-between gap-4"
          >
            <p className="text-sm text-red-800">{error}</p>
            <button
              type="button"
              onClick={clearError}
              aria-label="Dismiss error"
              className="w-7 h-7 rounded-md hover:bg-red-100 text-red-800 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <CloseIcon className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* LOADING SKELETON */}
        {isLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-white p-3 sm:p-4 flex gap-4 animate-pulse"
                >
                  <div className="w-20 sm:w-24 aspect-[4/5] rounded-lg bg-[#EFECE4] shrink-0" />
                  <div className="flex-1 space-y-3 py-1">
                    <div className="h-3 w-24 rounded bg-[#EFECE4]" />
                    <div className="h-5 w-2/3 rounded bg-[#EFECE4]" />
                    <div className="h-8 w-32 rounded-lg bg-[#EFECE4]" />
                  </div>
                </div>
              ))}
            </div>
            <div className="lg:col-span-4 rounded-xl bg-white p-5 space-y-4 animate-pulse">
              <div className="h-6 w-36 rounded bg-[#EFECE4]" />
              <div className="h-4 w-full rounded bg-[#EFECE4]" />
              <div className="h-4 w-3/4 rounded bg-[#EFECE4]" />
              <div className="h-11 w-full rounded-lg bg-[#EFECE4]" />
            </div>
          </div>
        ) : entries.length === 0 ? (
          /* EMPTY CART STATE */
          <div className="rounded-xl bg-white px-6 py-12 sm:py-16 text-center max-w-xl mx-auto">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#F7F5F0] flex items-center justify-center">
              <CartIcon className="w-6 h-6 text-black/70" />
            </div>

            <h2 className="mt-5 font-bebas text-3xl sm:text-4xl uppercase tracking-wide leading-none">
              Your cart is empty
            </h2>
            <p className="mt-2 text-sm text-black/60 max-w-sm mx-auto">
              Browse our kits and custom jerseys to start your order.
            </p>

            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
              <Link
                href="/shop"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-6 rounded-lg bg-black text-sm font-medium text-[#FAF9F6] hover:bg-neutral-800 transition-colors"
              >
                <span>Browse shop</span>
                <ArrowIcon className="w-4 h-4" />
              </Link>
              <Link
                href="/"
                className="w-full sm:w-auto inline-flex items-center justify-center h-11 px-6 rounded-lg bg-[#F7F5F0] hover:bg-[#EFECE4] text-sm font-medium text-black transition-colors"
              >
                Back home
              </Link>
            </div>
          </div>
        ) : (
          /* CART ITEMS + STICKY ORDER SUMMARY */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* LEFT: CART ITEMS LIST */}
            <div className="lg:col-span-8 space-y-3">
              <div className="flex items-center justify-between gap-3 pb-1">
                <h2 className="text-sm font-semibold text-black/80">
                  Items ({uniqueCount})
                </h2>

                {!showConfirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="text-sm text-black/55 hover:text-black underline underline-offset-4 cursor-pointer"
                  >
                    Clear cart
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-black/60">Clear all items?</span>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmClear(false);
                        void clearCart();
                      }}
                      className="h-7 px-3 rounded-md bg-black text-xs font-medium text-[#FAF9F6] cursor-pointer"
                    >
                      Yes, clear
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="h-7 px-3 rounded-md bg-white text-xs font-medium text-black cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>

              {entries.map(({ itemKey, productId, size, quantity, product }) => {
                // Loading product metadata from /api/cart/products
                if (product === undefined) {
                  return (
                    <div
                      key={itemKey}
                      className="rounded-xl bg-white p-3 sm:p-4 flex gap-4 animate-pulse"
                    >
                      <div className="w-20 sm:w-24 aspect-[4/5] rounded-lg bg-[#EFECE4] shrink-0" />
                      <div className="flex-1 space-y-3 py-1">
                        <div className="h-3 w-24 rounded bg-[#EFECE4]" />
                        <div className="h-5 w-2/3 rounded bg-[#EFECE4]" />
                        <div className="h-8 w-32 rounded-lg bg-[#EFECE4]" />
                      </div>
                    </div>
                  );
                }

                // Product deleted or unavailable in Firestore
                if (product === null) {
                  return (
                    <div
                      key={itemKey}
                      className="rounded-xl bg-white p-3 sm:p-4 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-black">
                          This item is no longer available
                        </p>
                        <p className="mt-0.5 text-xs text-black/55 truncate">
                          ID {productId}
                          {size ? ` · Size ${size}` : ""} · Qty {quantity}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => void removeItem(itemKey)}
                        className="shrink-0 h-8 px-3.5 rounded-lg bg-black text-xs font-medium text-[#FAF9F6] hover:bg-neutral-800 transition-colors cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  );
                }

                const imgSrc =
                  product.imageUrl || product.images[0] || FALLBACK_IMG;
                const pricedItem = itemPricingByKey.get(itemKey);
                const unitPrice = pricedItem?.finalUnitPrice ?? product.price;
                const originalUnitPrice =
                  pricedItem?.originalUnitPrice ?? product.price;
                const hasItemDiscount =
                  Boolean(pricedItem?.appliedOffer) &&
                  unitPrice < originalUnitPrice;
                const lineTotal = pricedItem?.finalLineTotal ?? product.price * quantity;
                const originalLineTotal =
                  pricedItem?.originalLineTotal ?? product.price * quantity;
                const productHref = `/shop/${encodeURIComponent(product.id)}`;
                const allowedSizes = getSizesForSection(product.section);
                const hasValidSize = isValidSizeForSection(
                  size,
                  product.section
                );

                const meta = [
                  formatCustomizationMethod(product.customizationMethod),
                  product.sleeveVariant
                    ? product.sleeveVariant.replace("-", " ")
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ");

                return (
                  <article
                    key={itemKey}
                    className="rounded-xl bg-white p-3 sm:p-4"
                  >
                    <div className="flex gap-3 sm:gap-4">
                      {/* PRODUCT IMAGE */}
                      <Link
                        href={productHref}
                        className="relative w-28 sm:w-40 aspect-[4/5] rounded-lg overflow-hidden bg-[#EFECE4] shrink-0"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={imgSrc}
                          alt={product.name}
                          className="w-full h-full object-cover object-center"
                          onError={(e) => {
                            e.currentTarget.src = FALLBACK_IMG;
                          }}
                        />
                      </Link>

                      {/* ITEM DETAILS & CONTROLS */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <Link
                              href={productHref}
                              className="block font-bebas text-xl sm:text-2xl uppercase tracking-wide leading-tight text-black hover:underline underline-offset-4 break-words"
                            >
                              {product.name}
                            </Link>
                            <p className="mt-0.5 text-xs text-black/55">
                              {meta}
                            </p>
                            <p className="mt-1 text-xs text-black/60 flex flex-wrap items-center gap-1.5">
                              <span className="font-price text-black">
                                ₹{unitPrice.toLocaleString("en-IN")}
                              </span>
                              {hasItemDiscount && (
                                <span className="font-price text-[11px] line-through text-black/40">
                                  ₹{originalUnitPrice.toLocaleString("en-IN")}
                                </span>
                              )}
                              <span>each</span>
                              {pricedItem?.appliedOffer && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 font-mono text-[9px] font-bold uppercase text-emerald-800">
                                  {getOfferBadgeLabel(pricedItem.appliedOffer)}
                                </span>
                              )}
                            </p>
                          </div>

                          <div className="text-right shrink-0">
                            <p className="font-price text-lg sm:text-xl text-black leading-none">
                              ₹{lineTotal.toLocaleString("en-IN")}
                            </p>
                            {hasItemDiscount && (
                              <p className="mt-0.5 font-price text-[11px] text-black/40 line-through">
                                ₹{originalLineTotal.toLocaleString("en-IN")}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {/* QUANTITY */}
                            <div className="inline-flex items-center h-8 rounded-lg bg-[#F7F5F0]">
                              <button
                                type="button"
                                onClick={() =>
                                  void updateQuantity(
                                    itemKey,
                                    Math.max(1, quantity - 1)
                                  )
                                }
                                disabled={quantity <= 1}
                                aria-label={`Decrease quantity for ${product.name}`}
                                className="w-8 h-8 flex items-center justify-center text-base rounded-l-lg hover:bg-[#EFECE4] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                              >
                                −
                              </button>

                              <input
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                value={quantity}
                                onChange={(e) =>
                                  handleQtyInput(itemKey, e.target.value)
                                }
                                aria-label={`Quantity for ${product.name}`}
                                className="w-9 h-8 text-center text-sm font-medium bg-transparent focus:outline-none"
                              />

                              <button
                                type="button"
                                onClick={() =>
                                  void updateQuantity(
                                    itemKey,
                                    Math.min(MAX_CART_ITEM_QTY, quantity + 1)
                                  )
                                }
                                disabled={quantity >= MAX_CART_ITEM_QTY}
                                aria-label={`Increase quantity for ${product.name}`}
                                className="w-8 h-8 flex items-center justify-center text-base rounded-r-lg hover:bg-[#EFECE4] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                              >
                                +
                              </button>
                            </div>

                            {/* SIZE */}
                            <label
                              className={`inline-flex items-center gap-1.5 h-8 rounded-lg px-2.5 ${
                                hasValidSize ? "bg-[#F7F5F0]" : "bg-amber-50"
                              }`}
                            >
                              <span
                                className={`text-xs ${
                                  hasValidSize
                                    ? "text-black/55"
                                    : "text-amber-800"
                                }`}
                              >
                                Size
                              </span>
                              <select
                                value={hasValidSize && size ? size : ""}
                                onChange={(e) => {
                                  if (e.target.value) {
                                    void updateItemSize(itemKey, e.target.value);
                                  }
                                }}
                                aria-label={`Size for ${product.name}`}
                                className="bg-transparent text-sm font-medium text-black focus:outline-none cursor-pointer"
                              >
                                {!hasValidSize && (
                                  <option value="" disabled>
                                    Select
                                  </option>
                                )}
                                {allowedSizes.map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </select>
                            </label>
                          </div>

                          {/* REMOVE */}
                          <button
                            type="button"
                            onClick={() => void removeItem(itemKey)}
                            aria-label={`Remove ${product.name} from cart`}
                            className="text-xs text-black/50 hover:text-black underline underline-offset-4 transition-colors cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* RIGHT: STICKY ORDER SUMMARY */}
            <aside className="lg:col-span-4 lg:sticky lg:top-28">
              <div className="rounded-xl bg-white p-5 space-y-4">
                <h2 className="font-bebas text-2xl uppercase tracking-wide leading-none">
                  Order Summary
                </h2>

                {unavailableCount > 0 && (
                  <p className="text-xs bg-[#F7F5F0] rounded-lg px-3 py-2 text-black/70">
                    {unavailableCount} unavailable{" "}
                    {unavailableCount === 1 ? "item is" : "items are"} excluded
                    from the subtotal.
                  </p>
                )}

                {/* PROMO CODE */}
                <div className="pt-2 border-t border-black/10 space-y-2">
                  {appliedCoupon && pricing.appliedCouponCode ? (
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2">
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] font-bold uppercase text-emerald-900">
                          Code: {pricing.appliedCouponCode}
                        </p>
                        <p className="text-[11px] text-emerald-700">
                          Saving ₹{pricing.orderOfferDiscount.toLocaleString("en-IN")}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        className="text-xs font-mono uppercase underline text-emerald-900 hover:text-black cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={(e) => void handleApplyCoupon(e)} className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) =>
                          setCouponInput(
                            e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, "")
                          )
                        }
                        placeholder="Promo code"
                        maxLength={32}
                        className="flex-1 min-w-0 h-9 px-3 rounded-lg bg-[#F7F5F0] border border-black/15 font-mono text-xs uppercase placeholder:normal-case placeholder:font-sans focus:border-black focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={validatingCoupon}
                        className="h-9 px-3.5 rounded-lg bg-black text-[#FAF9F6] text-xs font-mono font-bold uppercase hover:bg-neutral-800 disabled:opacity-50 cursor-pointer shrink-0"
                      >
                        {validatingCoupon ? "..." : "Apply"}
                      </button>
                    </form>
                  )}
                  {couponError && (
                    <p className="text-[11px] text-red-700">{couponError}</p>
                  )}
                  {couponSuccess && !couponError && (
                    <p className="text-[11px] text-emerald-700">{couponSuccess}</p>
                  )}
                </div>

                <dl className="space-y-2.5 text-sm pt-2 border-t border-black/10">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-black/60">
                      Subtotal ({availableItemCount}{" "}
                      {availableItemCount === 1 ? "item" : "items"})
                    </dt>
                    <dd className="font-price">
                      ₹{pricing.originalSubtotal.toLocaleString("en-IN")}
                    </dd>
                  </div>

                  {pricing.totalDiscount > 0 && (
                    <div className="flex items-center justify-between gap-3 text-emerald-800">
                      <dt>
                        Offer savings
                        {pricing.appliedCouponCode
                          ? ` (${pricing.appliedCouponCode})`
                          : ""}
                      </dt>
                      <dd className="font-price">
                        −₹{pricing.totalDiscount.toLocaleString("en-IN")}
                      </dd>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-black/60">Shipping</dt>
                    <dd className="text-black/60">Calculated at checkout</dd>
                  </div>

                  <div className="pt-3 mt-1 flex items-baseline justify-between gap-3 border-t border-black/10">
                    <dt className="text-base font-semibold">Estimated total</dt>
                    <dd className="font-price text-2xl leading-none">
                      ₹{pricing.finalSubtotal.toLocaleString("en-IN")}
                    </dd>
                  </div>
                </dl>

                <div className="space-y-2 pt-1">
                  {missingSizeCount > 0 && (
                    <p className="text-xs bg-amber-50 rounded-lg px-3 py-2 text-amber-900">
                      Select a size for all items to continue.
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => router.push("/checkout?mode=cart")}
                    disabled={availableItemCount === 0 || missingSizeCount > 0}
                    className="w-full h-11 px-5 rounded-lg bg-black text-sm font-medium text-[#FAF9F6] hover:bg-neutral-800 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>Proceed to checkout</span>
                    <ArrowIcon className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2 text-xs text-black/55">
                  <TruckIcon className="w-4 h-4 shrink-0" />
                  <span>Fast dispatch across India</span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </section>
    </div>
  );
}