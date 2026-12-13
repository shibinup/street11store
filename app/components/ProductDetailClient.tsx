"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/app/components/CartProvider";
import { saveBuyNowSnapshot } from "@/app/lib/checkoutUtils";
import {
  getSizesForSection,
  type ProductSize,
} from "@/app/types/order";
import {
  formatCustomizationMethod,
  formatProductSection,
  normalizeProductSection,
  type ShopProduct,
} from "@/app/types/shop";

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1517466787929-bc90951d0974?q=80&w=800&auto=format&fit=crop";

// Put your size chart image in /public and update the file name here if needed.
const SIZE_CHART_IMG = "/sizechart.jpg";

const MIN_QTY = 1;

export interface PurchaseSelection {
  product: ShopProduct;
  size: ProductSize;
  quantity: number;
}

interface ProductDetailClientProps {
  product: ShopProduct;
  onAddToCart?: (selection: PurchaseSelection) => void;
  onBuyNow?: (selection: PurchaseSelection) => void;
}

function formatCreatedDate(iso: string): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime()) || date.getTime() <= 0) return null;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function ProductDetailClient({
  product,
  onAddToCart,
  onBuyNow,
}: ProductDetailClientProps) {
  const galleryImages = useMemo(() => {
    const raw =
      Array.isArray(product.images) && product.images.length > 0
        ? product.images
        : product.imageUrl
          ? [product.imageUrl]
          : [];
    const cleaned = raw
      .filter(
        (img): img is string =>
          typeof img === "string" && img.trim().length > 0
      )
      .slice(0, 3);
    return cleaned.length > 0 ? cleaned : [FALLBACK_IMG];
  }, [product.images, product.imageUrl]);

  const router = useRouter();
  const { addToCart } = useCart();

  const productSection = normalizeProductSection(product.section);
  const availableSizes = useMemo(
    () => getSizesForSection(productSection),
    [productSection]
  );
  const isKidsSection = productSection === "kids";

  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedSizeState, setSelectedSizeState] = useState<ProductSize>(
    availableSizes[0]
  );
  const selectedSize = availableSizes.includes(selectedSizeState)
    ? selectedSizeState
    : availableSizes[0];
  const [quantity, setQuantity] = useState<number>(MIN_QTY);
  const [showSizeChart, setShowSizeChart] = useState(false);
  const [cartFeedback, setCartFeedback] = useState<"idle" | "adding" | "added" | "error">("idle");

  const currentImage =
    galleryImages[activeIndex] ?? galleryImages[0] ?? FALLBACK_IMG;
  // kept from original (not rendered currently)
  void formatCreatedDate(product.createdAt);

  const decrement = useCallback(
    () => setQuantity((q) => Math.max(MIN_QTY, q - 1)),
    []
  );
  const increment = useCallback(() => setQuantity((q) => q + 1), []);

  const handleQtyInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, "");
    if (digits === "") {
      setQuantity(MIN_QTY);
      return;
    }
    setQuantity(Math.max(MIN_QTY, parseInt(digits, 10)));
  };

  const selection = useMemo<PurchaseSelection>(
    () => ({
      product,
      size: selectedSize,
      quantity,
    }),
    [product, selectedSize, quantity]
  );

  const handleAddToCartClick = useCallback(async () => {
    if (onAddToCart) {
      onAddToCart(selection);
      return;
    }

    setCartFeedback("adding");
    const ok = await addToCart(product, quantity, selectedSize);
    setCartFeedback(ok ? "added" : "error");
  }, [onAddToCart, selection, addToCart, product, quantity, selectedSize]);

  const handleBuyNowClick = useCallback(() => {
    if (onBuyNow) {
      onBuyNow(selection);
      return;
    }

    saveBuyNowSnapshot({
      product,
      quantity,
      size: selectedSize,
    });

    const params = new URLSearchParams({
      mode: "buy-now",
      productId: product.id,
      qty: String(quantity),
      size: selectedSize,
    });
    router.push(`/checkout?${params.toString()}`);
  }, [onBuyNow, selection, product, quantity, selectedSize, router]);

  useEffect(() => {
    if (cartFeedback !== "added") return;
    const timer = setTimeout(() => setCartFeedback("idle"), 3500);
    return () => clearTimeout(timer);
  }, [cartFeedback]);

  // Size chart modal: close on Escape + lock body scroll while open
  useEffect(() => {
    if (!showSizeChart) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowSizeChart(false);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [showSizeChart]);

  const totalPrice = product.price * quantity;

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-14">
        {/* BREADCRUMB */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-wider text-black/65 mb-6 sm:mb-8"
        >
          <Link
            href="/shop"
            className="hover:text-black underline underline-offset-4 transition-colors"
          >
            shop
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-black font-bold truncate max-w-[200px] sm:max-w-md">
            {product.name}
          </span>
        </nav>

        {/* PRODUCT DETAIL GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* LEFT: 1 TO 3 IMAGE GALLERY */}
          <div className="lg:col-span-6 space-y-3 sm:space-y-4 lg:sticky lg:top-6">
            <div className="relative aspect-[4/5] w-full rounded-2xl overflow-hidden bg-[#EFECE4] border-2 border-black/15 shadow-editorial">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentImage}
                alt={`${product.name} - Image ${activeIndex + 1}`}
                className="w-full h-full object-cover object-center"
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_IMG;
                }}
              />

              {/* TOP TAGS */}
              <div className="absolute top-3 left-3 right-3 flex flex-wrap gap-1.5 z-10">
                <span className="px-2.5 py-1 rounded bg-white/95 backdrop-blur-sm border border-black text-black font-mono text-[10px] sm:text-xs font-bold uppercase tracking-wider">
                  {formatCustomizationMethod(product.customizationMethod)}
                </span>
                {productSection !== "normal" && (
                  <span className="px-2.5 py-1 rounded bg-black text-[#FAF9F6] border border-black font-mono text-[10px] sm:text-xs font-bold uppercase tracking-wider">
                    {formatProductSection(productSection)}
                  </span>
                )}
                {product.sleeveVariant && (
                  <span className="px-2.5 py-1 rounded bg-[#FAF9F6]/95 border border-black/25 text-black font-mono text-[10px] sm:text-xs uppercase tracking-wider">
                    {product.sleeveVariant.replace("-", " ")}
                  </span>
                )}
              </div>

              {galleryImages.length > 1 && (
                <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-black text-[#FAF9F6] font-mono text-[10px] sm:text-xs tracking-widest">
                  0{activeIndex + 1} / 0{galleryImages.length}
                </div>
              )}
            </div>

            {/* THUMBNAILS (1 TO 3 IMAGES) */}
            {galleryImages.length > 1 && (
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {galleryImages.map((img, idx) => {
                  const isActive = activeIndex === idx;
                  return (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`View product image ${idx + 1}`}
                      aria-pressed={isActive}
                      className={`relative aspect-square rounded-xl overflow-hidden bg-[#EFECE4] transition-all cursor-pointer ${
                        isActive
                          ? "border-2 border-black shadow-sm"
                          : "border border-black/20 opacity-70 hover:opacity-100 hover:border-black/60"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img}
                        alt={`${product.name} thumbnail ${idx + 1}`}
                        className="w-full h-full object-cover object-center"
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_IMG;
                        }}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* RIGHT: COMPLETE PRODUCT INFORMATION */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-3 pb-5 border-b border-black/15">
              <h1 className="font-bebas text-4xl sm:text-5xl lg:text-6xl uppercase tracking-wide text-black leading-[0.95] break-words">
                {product.name}
              </h1>

              <div className="flex items-baseline gap-3 flex-wrap pt-1">
                <span className="font-bebas text-4xl sm:text-5xl text-black tracking-wide leading-none">
                  ₹{product.price.toLocaleString("en-IN")}
                </span>
                <span className="px-2.5 py-0.5 rounded bg-[#EFECE4] border border-black/20 text-[11px] font-mono uppercase font-bold text-black">
                  {product.currency || "INR"}
                </span>
              </div>
            </div>

            {/* FULL DESCRIPTION */}
            <div className="space-y-2">
              <h2 className="font-bebas text-2xl uppercase tracking-wider text-black">
                Product Description
              </h2>
              <p className="text-sm sm:text-base text-black/80 leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>

            {/* COMPLETE SPECIFICATIONS */}
            <div className="rounded-2xl bg-white border border-black/15 p-4 sm:p-5 space-y-3">
              <h2 className="font-bebas text-2xl uppercase tracking-wider text-black pb-2 border-b border-black/10">
                Kit Specifications
              </h2>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                <div className="p-3 rounded-xl bg-[#F7F5F0] border border-black/10">
                  <dt className="font-mono text-[10px] uppercase tracking-widest text-black/60">
                    Section
                  </dt>
                  <dd className="font-bebas text-xl uppercase tracking-wide text-black mt-0.5">
                    {formatProductSection(productSection)}
                  </dd>
                </div>

                {product.category && (
                  <div className="p-3 rounded-xl bg-[#F7F5F0] border border-black/10">
                    <dt className="font-mono text-[10px] uppercase tracking-widest text-black/60">
                      Category
                    </dt>
                    <dd className="font-bebas text-xl uppercase tracking-wide text-black mt-0.5">
                      {product.category}
                    </dd>
                  </div>
                )}

                <div className="p-3 rounded-xl bg-[#F7F5F0] border border-black/10">
                  <dt className="font-mono text-[10px] uppercase tracking-widest text-black/60">
                    Customization Method
                  </dt>
                  <dd className="font-bebas text-xl uppercase tracking-wide text-black mt-0.5">
                    {formatCustomizationMethod(product.customizationMethod)}
                  </dd>
                </div>

                {product.sleeveVariant && (
                  <div className="p-3 rounded-xl bg-[#F7F5F0] border border-black/10">
                    <dt className="font-mono text-[10px] uppercase tracking-widest text-black/60">
                      Sleeve Cut
                    </dt>
                    <dd className="font-bebas text-xl uppercase tracking-wide text-black mt-0.5">
                      {product.sleeveVariant.replace("-", " ")}
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            {/* SIZE SELECTOR */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h2 className="font-bebas text-2xl uppercase tracking-wider text-black">
                  Select Size{" "}
                  <span className="font-mono text-xs text-black/60 tracking-widest">
                    ({selectedSize})
                  </span>
                </h2>
                <button
                  type="button"
                  onClick={() => setShowSizeChart(true)}
                  className="text-xs font-mono uppercase tracking-wider underline underline-offset-4 text-black/70 hover:text-black transition-colors cursor-pointer"
                >
                  View Size Chart
                </button>
              </div>

              <div
                role="radiogroup"
                aria-label="Select size"
                className={
                  isKidsSection
                    ? "grid grid-cols-2 gap-2.5"
                    : "grid grid-cols-4 sm:grid-cols-7 gap-2"
                }
              >
                {availableSizes.map((size) => {
                  const isSelected = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => {
                        setSelectedSizeState(size);
                        setCartFeedback("idle");
                      }}
                      className={`h-11 px-3 rounded-xl font-bebas text-xl tracking-wider uppercase border-2 transition-all cursor-pointer active:scale-[0.97] ${
                        isSelected
                          ? "bg-black text-[#FAF9F6] border-black"
                          : "bg-white text-black border-black/20 hover:border-black"
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* QUANTITY */}
            <div className="space-y-3">
              <h2 className="font-bebas text-2xl uppercase tracking-wider text-black">
                Quantity
              </h2>
              <div className="flex items-center justify-between sm:justify-start gap-4 flex-wrap">
                <div className="inline-flex items-center rounded-xl border-2 border-black bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={decrement}
                    disabled={quantity <= MIN_QTY}
                    aria-label="Decrease quantity"
                    className="w-11 h-11 flex items-center justify-center font-bebas text-2xl hover:bg-[#EFECE4] active:bg-[#E5E1D6] disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent transition-colors cursor-pointer"
                  >
                    −
                  </button>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={quantity}
                    onChange={handleQtyInput}
                    aria-label="Quantity"
                    className="w-14 h-11 text-center font-bebas text-2xl bg-transparent border-x-2 border-black focus:outline-none focus:bg-[#F7F5F0]"
                  />
                  <button
                    type="button"
                    onClick={increment}
                    aria-label="Increase quantity"
                    className="w-11 h-11 flex items-center justify-center font-bebas text-2xl hover:bg-[#EFECE4] active:bg-[#E5E1D6] transition-colors cursor-pointer"
                  >
                    +
                  </button>
                </div>

                <p className="font-mono text-xs uppercase tracking-wider text-black/70">
                  Total:{" "}
                  <span className="font-bold text-black text-sm">
                    ₹{totalPrice.toLocaleString("en-IN")}
                  </span>
                </p>
              </div>
            </div>

            {/* ADD TO CART & BUY IT NOW BUTTONS */}
            <div className="space-y-3 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => void handleAddToCartClick()}
                  disabled={cartFeedback === "adding"}
                  className="w-full py-3.5 px-6 rounded-xl bg-white border-2 border-black text-black hover:bg-[#EFECE4] active:scale-[0.99] disabled:opacity-60 font-bebas text-2xl uppercase tracking-wider transition-all cursor-pointer"
                >
                  {cartFeedback === "adding"
                    ? "Adding..."
                    : cartFeedback === "added"
                      ? "Added to Cart ✓"
                      : "Add to Cart"}
                </button>

                <button
                  type="button"
                  onClick={handleBuyNowClick}
                  className="w-full py-3.5 px-6 rounded-xl bg-black border-2 border-black text-[#FAF9F6] hover:bg-neutral-800 active:scale-[0.99] font-bebas text-2xl uppercase tracking-wider transition-all cursor-pointer shadow-sm"
                >
                  Buy It Now
                </button>
              </div>

              {cartFeedback === "added" && (
                <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#EFECE4] border border-black/20">
                  <span className="font-mono text-xs uppercase tracking-wider text-black">
                    Added {quantity} × {product.name} (Size {selectedSize}) to cart
                  </span>
                  <Link
                    href="/cart"
                    className="font-bebas text-lg uppercase tracking-wider underline underline-offset-4 text-black shrink-0"
                  >
                    View Cart →
                  </Link>
                </div>
              )}

              {cartFeedback === "error" && (
                <p
                  role="alert"
                  className="font-mono text-xs uppercase tracking-wider text-black bg-[#EFECE4] border border-black/30 rounded-xl px-4 py-2.5"
                >
                  Could not add item to cart. Please try again.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* SIZE CHART MODAL */}
      {showSizeChart && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Size chart"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-sm"
          onClick={() => setShowSizeChart(false)}
        >
          <div
            className="relative w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl bg-[#FAF9F6] border-2 border-black shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-black/15 bg-white">
              <h2 className="font-bebas text-2xl sm:text-3xl uppercase tracking-wider">
                Size Chart
              </h2>
              <button
                type="button"
                onClick={() => setShowSizeChart(false)}
                aria-label="Close size chart"
                className="w-9 h-9 flex items-center justify-center rounded-full border-2 border-black font-bebas text-xl hover:bg-black hover:text-[#FAF9F6] transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="overflow-auto p-3 sm:p-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={SIZE_CHART_IMG}
                alt="Size chart"
                className="w-full h-auto mx-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}