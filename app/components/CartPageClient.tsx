"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/components/AuthProvider";
import { useCart } from "@/app/components/CartProvider";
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

  const { subtotal, availableItemCount, unavailableCount, missingSizeCount } =
    useMemo(() => {
      let total = 0;
      let available = 0;
      let unavailable = 0;
      let missingSize = 0;

      for (const entry of entries) {
        if (entry.product === null) {
          unavailable += 1;
          continue;
        }
        if (entry.product) {
          total += entry.product.price * entry.quantity;
          available += entry.quantity;
          if (!isValidSizeForSection(entry.size, entry.product.section)) {
            missingSize += 1;
          }
        }
      }

      return {
        subtotal: total,
        availableItemCount: available,
        unavailableCount: unavailable,
        missingSizeCount: missingSize,
      };
    }, [entries]);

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

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-black">
      {/* HEADER BAND */}
      <section className="border-b border-black/15 bg-[#EFECE4]/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-black/15 text-[11px] font-mono uppercase tracking-widest text-black">
                <span className="w-2 h-2 rounded-full bg-black" />
                <span>
                  {isGuest
                    ? "Guest Cart "
                    : `Synced Vault Cart • ${user?.email || "Signed In"}`}
                </span>
              </div>

              <h1 className="font-bebas text-5xl sm:text-6xl lg:text-7xl uppercase tracking-wide text-black leading-[0.95]">
                 Cart
              </h1>

              <p className="font-bebas text-xl sm:text-2xl tracking-wider uppercase text-black/75">
                {isLoading
                  ? "Checking your kit locker..."
                  : totalItems === 0
                    ? "No kits selected yet"
                    : `${totalItems} ${totalItems === 1 ? "Kit" : "Kits"} across ${uniqueCount} ${uniqueCount === 1 ? "item" : "items"}`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {isMutating && (
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-black/20 font-mono text-[11px] uppercase tracking-wider text-black">
                  <span className="w-2 h-2 rounded-full bg-black animate-pulse" />
                  Saving
                </span>
              )}

              <button
                type="button"
                onClick={() => void refreshCart()}
                disabled={isLoading || isLoadingProducts}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border-2 border-black/20 hover:border-black text-black font-bebas text-xl uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50"
              >
                <RefreshIcon className="w-4 h-4" />
                <span>Refresh</span>
              </button>

              <Link
                href="/shop"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-black border-2 border-black text-[#FAF9F6] hover:bg-neutral-800 font-bebas text-xl uppercase tracking-wider transition-all"
              >
                <span>Add More Kits</span>
                <ArrowIcon className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-12">
        {/* GUEST SYNC CALLOUT */}
        {!isLoading && isGuest && (
          <div className="mb-6 sm:mb-8 rounded-2xl bg-white border-2 border-black/15 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
            <div className="space-y-1">
              <p className="font-bebas text-2xl uppercase tracking-wide text-black leading-none">
                Guest Mode Active
              </p>
              <p className="text-xs sm:text-sm text-black/75 font-sans">
              Sign in with Google to sync your cart automatically to your Street 11
                account across devices.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              disabled={isSigningIn}
              className="shrink-0 inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl border-2 border-black bg-[#FAF9F6] hover:bg-black hover:text-[#FAF9F6] text-black font-bebas text-xl uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50"
            >
              <GoogleIcon className="w-4 h-4 shrink-0" />
              <span>
                {isSigningIn ? "Signing In..." : "Sign In & Sync Cart"}
              </span>
            </button>
          </div>
        )}

        {/* ERROR BANNER */}
        {error && (
          <div
            role="alert"
            className="mb-6 rounded-2xl bg-[#EFECE4] border-2 border-black p-4 flex items-center justify-between gap-4"
          >
            <p className="font-bebas text-xl uppercase tracking-wide text-black">
              {error}
            </p>
            <button
              type="button"
              onClick={clearError}
              aria-label="Dismiss error"
              className="w-8 h-8 rounded-lg border border-black/20 hover:bg-black hover:text-[#FAF9F6] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <CloseIcon className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* LOADING SKELETON */}
        {isLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            <div className="lg:col-span-8 space-y-4">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-white border border-black/15 p-4 sm:p-5 flex gap-4 animate-pulse"
                >
                  <div className="w-24 sm:w-28 aspect-[4/5] rounded-xl bg-[#EFECE4] shrink-0" />
                  <div className="flex-1 space-y-3 py-1">
                    <div className="h-4 w-28 rounded bg-[#EFECE4]" />
                    <div className="h-7 w-2/3 rounded bg-[#EFECE4]" />
                    <div className="h-4 w-1/2 rounded bg-[#EFECE4]" />
                    <div className="h-10 w-36 rounded-xl bg-[#EFECE4]" />
                  </div>
                </div>
              ))}
            </div>
            <div className="lg:col-span-4 rounded-2xl bg-white border border-black/15 p-6 space-y-4 animate-pulse">
              <div className="h-8 w-44 rounded bg-[#EFECE4]" />
              <div className="h-4 w-full rounded bg-[#EFECE4]" />
              <div className="h-4 w-3/4 rounded bg-[#EFECE4]" />
              <div className="h-14 w-full rounded-xl bg-[#EFECE4]" />
            </div>
          </div>
        ) : entries.length === 0 ? (
          /* EMPTY CART STATE */
          <div className="rounded-2xl bg-white border-2 border-black/15 p-8 sm:p-14 text-center max-w-2xl mx-auto space-y-5 shadow-editorial">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#EFECE4] border-2 border-black flex items-center justify-center">
              <CartIcon className="w-8 h-8 text-black" />
            </div>

            <div className="space-y-2">
              <span className="inline-block px-3 py-1 rounded-full bg-[#EFECE4] border border-black/15 text-[11px] font-mono uppercase tracking-widest text-black">
                0 Items in Locker
              </span>
              <h2 className="font-bebas text-4xl sm:text-5xl uppercase tracking-wide text-black leading-none">
                Your Vault Cart Is Empty
              </h2>
              <p className="text-sm sm:text-base text-black/75 max-w-md mx-auto">
                Browse our official matchday kits, custom embroidery jerseys,
                and sublimation drops to build your order.
              </p>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/shop"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-black border-2 border-black text-[#FAF9F6] hover:bg-neutral-800 font-bebas text-2xl uppercase tracking-wider transition-all"
              >
                <span>Browse Shop Collection</span>
                <ArrowIcon className="w-5 h-5" />
              </Link>
              <Link
                href="/"
                className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 rounded-xl bg-[#F7F5F0] border-2 border-black/20 hover:border-black text-black font-bebas text-2xl uppercase tracking-wider transition-all"
              >
                Back Home
              </Link>
            </div>
          </div>
        ) : (
          /* CART ITEMS + STICKY ORDER SUMMARY */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* LEFT: CART ITEMS LIST */}
            <div className="lg:col-span-8 space-y-4">
              <div className="flex items-center justify-between gap-3 pb-2 border-b border-black/15">
                <h2 className="font-bebas text-3xl uppercase tracking-wide text-black">
                  Cart Items ({uniqueCount})
                </h2>

                {!showConfirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="font-bebas text-lg uppercase tracking-wider text-black/70 hover:text-black underline underline-offset-4 cursor-pointer"
                  >
                    Clear Cart
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] uppercase text-black/75">
                      Clear all?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmClear(false);
                        void clearCart();
                      }}
                      className="px-3 py-1 rounded-lg bg-black text-[#FAF9F6] font-bebas text-base uppercase tracking-wider cursor-pointer"
                    >
                      Yes, Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="px-3 py-1 rounded-lg bg-white border border-black/25 text-black font-bebas text-base uppercase tracking-wider cursor-pointer"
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
                      className="rounded-2xl bg-white border border-black/15 p-4 sm:p-5 flex gap-4 animate-pulse"
                    >
                      <div className="w-24 sm:w-28 aspect-[4/5] rounded-xl bg-[#EFECE4] shrink-0" />
                      <div className="flex-1 space-y-3 py-1">
                        <div className="h-4 w-28 rounded bg-[#EFECE4]" />
                        <div className="h-7 w-2/3 rounded bg-[#EFECE4]" />
                        <div className="h-4 w-1/2 rounded bg-[#EFECE4]" />
                        <div className="h-10 w-36 rounded-xl bg-[#EFECE4]" />
                      </div>
                    </div>
                  );
                }

                // Product deleted or unavailable in Firestore
                if (product === null) {
                  return (
                    <div
                      key={itemKey}
                      className="rounded-2xl bg-[#EFECE4]/70 border-2 border-black/20 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <span className="inline-block px-2 py-0.5 rounded bg-white border border-black/20 font-mono text-[10px] uppercase tracking-wider text-black">
                          Unavailable
                        </span>
                        <h3 className="font-bebas text-2xl uppercase tracking-wide text-black">
                          Kit No Longer Available
                        </h3>
                        <p className="font-mono text-xs text-black/65">
                          Product ID: {productId}
                          {size ? ` • Size: ${size}` : ""} • Qty: {quantity}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => void removeItem(itemKey)}
                        className="self-start sm:self-center px-4 py-2 rounded-xl bg-black text-[#FAF9F6] hover:bg-neutral-800 font-bebas text-lg uppercase tracking-wider transition-all cursor-pointer"
                      >
                        Remove Item
                      </button>
                    </div>
                  );
                }

                const imgSrc =
                  product.imageUrl || product.images[0] || FALLBACK_IMG;
                const lineTotal = product.price * quantity;
                const productHref = `/shop/${encodeURIComponent(product.id)}`;
                const allowedSizes = getSizesForSection(product.section);
                const hasValidSize = isValidSizeForSection(
                  size,
                  product.section
                );

                return (
                  <article
                    key={itemKey}
                    className="rounded-2xl bg-white border-2 border-black/15 hover:border-black/40 transition-colors p-3.5 sm:p-5 shadow-xs"
                  >
                    <div className="flex flex-col sm:flex-row gap-4 sm:gap-5">
                      {/* PRODUCT IMAGE */}
                      <Link
                        href={productHref}
                        className="relative w-full sm:w-32 md:w-36 aspect-[4/3] sm:aspect-[4/5] rounded-xl overflow-hidden bg-[#EFECE4] border border-black/15 shrink-0 group"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={imgSrc}
                          alt={product.name}
                          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            e.currentTarget.src = FALLBACK_IMG;
                          }}
                        />
                      </Link>

                      {/* ITEM DETAILS & CONTROLS */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {hasValidSize ? (
                                  <span className="px-2 py-0.5 rounded bg-black border border-black font-mono text-[10px] font-bold uppercase tracking-wider text-[#FAF9F6]">
                                    Size: {size}
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-400 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-800">
                                    Select Size Required
                                  </span>
                                )}
                                <span className="px-2 py-0.5 rounded bg-[#EFECE4] border border-black/15 font-mono text-[10px] font-bold uppercase tracking-wider text-black">
                                  {formatCustomizationMethod(
                                    product.customizationMethod
                                  )}
                                </span>
                                {product.sleeveVariant && (
                                  <span className="px-2 py-0.5 rounded bg-[#F7F5F0] border border-black/15 font-mono text-[10px] uppercase tracking-wider text-black">
                                    {product.sleeveVariant.replace("-", " ")}
                                  </span>
                                )}
                                <span className="px-2 py-0.5 rounded bg-[#F7F5F0] border border-black/10 font-mono text-[10px] uppercase tracking-wider text-black/70">
                                  {product.category}
                                </span>
                              </div>

                              <Link
                                href={productHref}
                                className="block font-bebas text-2xl sm:text-3xl uppercase tracking-wide text-black hover:underline underline-offset-4 leading-tight break-words"
                              >
                                {product.name}
                              </Link>
                            </div>

                            {/* REMOVE BUTTON */}
                            <button
                              type="button"
                              onClick={() => void removeItem(itemKey)}
                              aria-label={`Remove ${product.name} from cart`}
                              className="w-9 h-9 rounded-xl border border-black/20 hover:border-black hover:bg-black hover:text-[#FAF9F6] flex items-center justify-center transition-all cursor-pointer shrink-0"
                            >
                              <CloseIcon className="w-4 h-4" />
                            </button>
                          </div>

                          <p className="text-xs sm:text-sm text-black/70 line-clamp-2 leading-relaxed">
                            {product.description}
                          </p>
                        </div>

                        {/* PRICE, SIZE & QUANTITY STEPPER */}
                        <div className="pt-3 border-t border-black/10 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-3">
                            <div className="inline-flex items-center rounded-xl border-2 border-black bg-[#FAF9F6] overflow-hidden">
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
                                className="w-10 h-10 flex items-center justify-center font-bebas text-2xl hover:bg-[#EFECE4] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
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
                                className="w-12 h-10 text-center font-bebas text-2xl bg-white border-x-2 border-black focus:outline-none focus:bg-[#F7F5F0]"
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
                                className="w-10 h-10 flex items-center justify-center font-bebas text-2xl hover:bg-[#EFECE4] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                              >
                                +
                              </button>
                            </div>

                            <label className="inline-flex items-center gap-1.5 rounded-xl border-2 border-black/20 bg-[#FAF9F6] px-2.5 h-10">
                              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-black/65">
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
                                className="bg-transparent font-bebas text-xl uppercase tracking-wider text-black focus:outline-none cursor-pointer"
                              >
                                {!hasValidSize && (
                                  <option value="" disabled>
                                    Pick
                                  </option>
                                )}
                                {allowedSizes.map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </select>
                            </label>

                            <span className="font-mono text-xs text-black/65">
                              ₹{product.price.toLocaleString("en-IN")} each
                            </span>
                          </div>

                          <div className="text-right">
                            <span className="block font-mono text-[10px] uppercase tracking-widest text-black/55">
                              Item Total
                            </span>
                            <span className="font-bebas text-3xl tracking-wide text-black leading-none">
                              ₹{lineTotal.toLocaleString("en-IN")}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* RIGHT: STICKY ORDER SUMMARY */}
            <aside className="lg:col-span-4 lg:sticky lg:top-28 space-y-4">
              <div className="rounded-2xl bg-white border-2 border-black p-5 sm:p-6 space-y-5 shadow-editorial">
                <div className="pb-3 border-b border-black/15 flex items-center justify-between">
                  <h2 className="font-bebas text-3xl uppercase tracking-wide text-black leading-none">
                    Order Summary
                  </h2>
                  <span className="px-2.5 py-0.5 rounded bg-[#EFECE4] border border-black/20 font-mono text-[11px] font-bold uppercase">
                    {availableItemCount}{" "}
                    {availableItemCount === 1 ? "Kit" : "Kits"}
                  </span>
                </div>

                {unavailableCount > 0 && (
                  <p className="font-mono text-xs bg-[#EFECE4] border border-black/20 rounded-xl px-3 py-2 text-black">
                    {unavailableCount} unavailable{" "}
                    {unavailableCount === 1 ? "item is" : "items are"} excluded
                    from the subtotal.
                  </p>
                )}

                <dl className="space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="font-bebas text-xl uppercase tracking-wider text-black/75">
                      Subtotal
                    </dt>
                    <dd className="font-bebas text-2xl tracking-wide text-black">
                      ₹{subtotal.toLocaleString("en-IN")}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <dt className="font-bebas text-xl uppercase tracking-wider text-black/75">
                      Shipping
                    </dt>
                    <dd className="font-mono text-xs uppercase tracking-wider text-black/70">
                      Pan-India Express
                    </dd>
                  </div>

                  <div className="pt-3 border-t-2 border-black/15 flex items-baseline justify-between gap-3">
                    <dt className="font-bebas text-2xl uppercase tracking-wider text-black">
                      Estimated Total
                    </dt>
                    <dd className="font-bebas text-4xl tracking-wide text-black leading-none">
                      ₹{subtotal.toLocaleString("en-IN")}
                    </dd>
                  </div>
                </dl>

                <div className="space-y-2.5 pt-1">
                  {missingSizeCount > 0 && (
                    <p className="font-mono text-xs bg-amber-50 border border-amber-300 rounded-xl px-3 py-2 text-amber-900">
                      Please select a size for all items before proceeding to
                      checkout.
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => router.push("/checkout?mode=cart")}
                    disabled={availableItemCount === 0 || missingSizeCount > 0}
                    className="w-full py-3.5 px-6 rounded-xl bg-black border-2 border-black text-[#FAF9F6] hover:bg-neutral-800 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed font-bebas text-2xl uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm"
                  >
                    <span>Proceed to Checkout</span>
                    <ArrowIcon className="w-5 h-5" />
                  </button>

                  <Link
                    href="/shop"
                    className="w-full py-3 px-6 rounded-xl bg-[#F7F5F0] border-2 border-black/20 hover:border-black text-black font-bebas text-xl uppercase tracking-wider transition-all flex items-center justify-center"
                  >
                    Continue Shopping
                  </Link>
                </div>

                {/* TRUST NOTES */}
                <div className="pt-4 border-t border-black/10 space-y-2.5 text-xs text-black/75">
                  <div className="flex items-center gap-2.5">
                    <TruckIcon className="w-4 h-4 shrink-0 text-black" />
                    <span className="font-mono text-[11px] uppercase tracking-wider">
                      Fast Dispatch Across India
                    </span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </section>
    </div>
  );
}
