"use client";

import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/app/components/CartProvider";
import { useOffers } from "@/app/components/OffersProvider";
import { saveBuyNowSnapshot } from "@/app/lib/checkoutUtils";
import {
  formatOfferDiscountShort,
  formatTimeRemaining,
  getOfferBadgeLabel,
  getOfferThemeConfig,
} from "@/app/types/offer";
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

/* ------------------------------------------------------------------ */
/* Collapsible section (closed by default)                             */
/* ------------------------------------------------------------------ */
function AccordionSection({
  title,
  defaultOpen = false,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const uid = useId();
  const panelId = `${uid}-panel`;
  const buttonId = `${uid}-button`;

  return (
    <div className="border-b border-black/10">
      <h2>
        <button
          id={buttonId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((v) => !v)}
          className="flex w-full items-center justify-between gap-4 py-4 text-left cursor-pointer group"
        >
          <span className="text-sm font-semibold tracking-wide text-black">
            {title}
          </span>
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`h-5 w-5 shrink-0 text-black/60 transition-transform duration-200 group-hover:text-black ${
              open ? "rotate-180" : ""
            }`}
          >
            <path d="M5 7.5l5 5 5-5" />
          </svg>
        </button>
      </h2>

      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        className={`grid transition-[grid-template-rows] duration-200 ease-out ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <div className="pb-5">{children}</div>
        </div>
      </div>
    </div>
  );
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
  const { getPricingForProduct } = useOffers();
  const [couponCopied, setCouponCopied] = useState(false);

  const pricing = useMemo(
    () =>
      getPricingForProduct({
        id: product.id,
        price: product.price,
        section: product.section,
        customizationMethod: product.customizationMethod,
        sleeveVariant: product.sleeveVariant,
      }),
    [getPricingForProduct, product]
  );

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
  // Kids section does not need a size chart
  const canShowSizeChart = !isKidsSection;
  const isSizeChartOpen = showSizeChart && canShowSizeChart;
  const [cartFeedback, setCartFeedback] = useState<
    "idle" | "adding" | "added" | "error"
  >("idle");

  const currentImage =
    galleryImages[activeIndex] ?? galleryImages[0] ?? FALLBACK_IMG;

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
    if (!isSizeChartOpen) return;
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
  }, [isSizeChartOpen]);

  const totalPrice = pricing.finalPrice * quantity;
  const originalTotalPrice = pricing.originalPrice * quantity;
  const activeBadgeTheme = pricing.appliedOffer
    ? getOfferThemeConfig(pricing.appliedOffer.accentTheme)
    : pricing.promoOffer
      ? getOfferThemeConfig(pricing.promoOffer.accentTheme)
      : null;
  const offerCountdown = pricing.appliedOffer?.endsAt
    ? formatTimeRemaining(pricing.appliedOffer.endsAt)
    : pricing.promoOffer?.endsAt
      ? formatTimeRemaining(pricing.promoOffer.endsAt)
      : null;

  const handleCopyPromoCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCouponCopied(true);
      setTimeout(() => setCouponCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const specs: { label: string; value: string }[] = [
    { label: "Section", value: formatProductSection(productSection) },
    {
      label: "Customization",
      value: formatCustomizationMethod(product.customizationMethod),
    },
    ...(product.sleeveVariant
      ? [
          {
            label: "Sleeve cut",
            value: product.sleeveVariant.replace("-", " "),
          },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-black">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-12">
        {/* BREADCRUMB */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-sm text-black/60 mb-6 lg:mb-8"
        >
          <Link href="/shop" className="hover:text-black transition-colors">
            Shop
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-black truncate max-w-[220px] sm:max-w-md">
            {product.name}
          </span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
          {/* GALLERY */}
          <div className="lg:col-span-5 w-full max-w-md mx-auto lg:max-w-none lg:mx-0 space-y-3 lg:sticky lg:top-8">
            <div className="relative aspect-[4/5] w-full rounded-lg overflow-hidden bg-[#EFECE4]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentImage}
                alt={`${product.name} - image ${activeIndex + 1}`}
                className="w-full h-full object-cover object-center"
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_IMG;
                }}
              />

              {productSection !== "normal" && (
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-black text-white text-xs font-medium">
                  {formatProductSection(productSection)}
                </span>
              )}

              {pricing.hasDiscount && pricing.badgeText && activeBadgeTheme && (
                <span
                  className={`absolute top-3 right-3 px-2.5 py-1 rounded-full border font-mono text-xs font-bold uppercase tracking-wider shadow-xs ${activeBadgeTheme.badgeClass}`}
                >
                  {pricing.badgeText}
                </span>
              )}
            </div>

            {galleryImages.length > 1 && (
              <div className="flex gap-2.5">
                {galleryImages.map((img, idx) => {
                  const isActive = activeIndex === idx;
                  return (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`View image ${idx + 1}`}
                      aria-pressed={isActive}
                      className={`relative h-16 w-16 sm:h-20 sm:w-20 rounded-md overflow-hidden bg-[#EFECE4] transition cursor-pointer ring-offset-2 ring-offset-[#F7F5F0] ${
                        isActive
                          ? "ring-2 ring-black"
                          : "opacity-70 hover:opacity-100"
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

          {/* PRODUCT INFO */}
          <div className="lg:col-span-7 lg:pt-2">
            <h1 className="font-bebas text-4xl sm:text-5xl uppercase tracking-wide leading-none break-words">
              {product.name}
            </h1>

            <div className="mt-3 flex flex-wrap items-baseline gap-2.5">
              <p className="text-2xl sm:text-3xl text-black">
                <span className="font-price">
                  ₹{pricing.finalPrice.toLocaleString("en-IN")}
                </span>
              </p>
              {pricing.hasDiscount && (
                <>
                  <span className="font-price text-base text-black/45 line-through">
                    ₹{pricing.originalPrice.toLocaleString("en-IN")}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 font-mono text-[11px] font-bold uppercase text-emerald-800">
                    Save ₹{pricing.discountAmount.toLocaleString("en-IN")} (
                    {pricing.discountPercent}% off)
                  </span>
                </>
              )}
              <span className="text-xs font-normal text-black/50">
                {product.currency || "INR"} · incl. taxes
              </span>
            </div>

            {/* ACTIVE OFFER DETAILS CALLOUT */}
            {(pricing.appliedOffer || pricing.promoOffer) && (
              <div className="mt-4 rounded-xl border border-black/15 bg-white p-3.5 space-y-2">
                {pricing.appliedOffer && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-emerald-700">
                        {getOfferBadgeLabel(pricing.appliedOffer)} • Auto-Applied
                      </p>
                      <p className="text-sm font-semibold text-black">
                        {pricing.appliedOffer.title}
                      </p>
                    </div>
                    {offerCountdown && (
                      <span className="shrink-0 px-2.5 py-1 rounded-full bg-[#EFECE4] font-mono text-[10px] font-bold uppercase text-black">
                        {offerCountdown}
                      </span>
                    )}
                  </div>
                )}

                {pricing.promoOffer && (
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 ${
                      pricing.appliedOffer ? "pt-2 border-t border-black/10" : ""
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">
                        {getOfferBadgeLabel(pricing.promoOffer)} •{" "}
                        {formatOfferDiscountShort(pricing.promoOffer)}
                      </p>
                      <p className="text-xs text-black/80">
                        {pricing.promoOffer.title}
                        {pricing.promoOffer.minOrderValue
                          ? ` (orders ₹${pricing.promoOffer.minOrderValue.toLocaleString("en-IN")}+)`
                          : ""}
                      </p>
                    </div>
                    {pricing.promoOffer.applyMode === "coupon" &&
                      pricing.promoOffer.couponCode && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyPromoCode(
                              pricing.promoOffer!.couponCode!
                            )
                          }
                          className="shrink-0 px-3 py-1 rounded-lg border border-dashed border-black bg-[#FAF9F6] hover:bg-black hover:text-[#FAF9F6] font-mono text-[11px] font-bold uppercase tracking-wider transition cursor-pointer"
                        >
                          {couponCopied
                            ? "Copied ✓"
                            : pricing.promoOffer.couponCode}
                        </button>
                      )}
                  </div>
                )}
              </div>
            )}

            {/* SIZE */}
            <div className="mt-8">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold">
                  Size
                  <span className="ml-2 font-normal text-black/60">
                    {selectedSize}
                  </span>
                </p>
                {canShowSizeChart && (
                  <button
                    type="button"
                    onClick={() => setShowSizeChart(true)}
                    className="text-sm text-black/70 underline underline-offset-4 hover:text-black transition-colors cursor-pointer"
                  >
                    Size chart
                  </button>
                )}
              </div>

              <div
                role="radiogroup"
                aria-label="Select size"
                className="flex flex-wrap gap-2"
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
                      className={`h-11 min-w-[3rem] px-4 rounded-md text-sm font-medium border transition cursor-pointer ${
                        isSelected
                          ? "bg-black text-white border-black"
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
            <div className="mt-6">
              <p className="text-sm font-semibold mb-3">Quantity</p>
              <div className="flex items-center gap-5 flex-wrap">
                <div className="inline-flex items-center rounded-md border border-black/25 bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={decrement}
                    disabled={quantity <= MIN_QTY}
                    aria-label="Decrease quantity"
                    className="w-11 h-11 flex items-center justify-center text-lg hover:bg-[#EFECE4] disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent transition-colors cursor-pointer"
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
                    className="w-12 h-11 text-center text-sm font-medium bg-transparent border-x border-black/15 focus:outline-none focus:bg-[#F7F5F0]"
                  />
                  <button
                    type="button"
                    onClick={increment}
                    aria-label="Increase quantity"
                    className="w-11 h-11 flex items-center justify-center text-lg hover:bg-[#EFECE4] transition-colors cursor-pointer"
                  >
                    +
                  </button>
                </div>

                <p className="text-sm text-black/60">
                  Total{" "}
                  <span className="font-price text-black">
                    ₹{totalPrice.toLocaleString("en-IN")}
                  </span>
                  {pricing.hasDiscount && (
                    <span className="ml-2 font-price text-xs text-black/40 line-through">
                      ₹{originalTotalPrice.toLocaleString("en-IN")}
                    </span>
                  )}
                </p>
              </div>
            </div>

            {/* ACTIONS */}
            <div className="mt-8 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => void handleAddToCartClick()}
                  disabled={cartFeedback === "adding"}
                  className="w-full h-12 px-6 rounded-md bg-white border border-black text-black text-sm font-semibold hover:bg-[#EFECE4] disabled:opacity-60 transition cursor-pointer"
                >
                  {cartFeedback === "adding"
                    ? "Adding..."
                    : cartFeedback === "added"
                      ? "Added to cart ✓"
                      : "Add to cart"}
                </button>

                <button
                  type="button"
                  onClick={handleBuyNowClick}
                  className="w-full h-12 px-6 rounded-md bg-black border border-black text-white text-sm font-semibold hover:bg-neutral-800 transition cursor-pointer"
                >
                  Buy it now
                </button>
              </div>

              {cartFeedback === "added" && (
                <div
                  role="status"
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-md bg-white border border-black/10 text-sm"
                >
                  <span className="text-black/80">
                    Added {quantity} × {product.name} (Size {selectedSize})
                  </span>
                  <Link
                    href="/cart"
                    className="font-semibold underline underline-offset-4 shrink-0"
                  >
                    View cart
                  </Link>
                </div>
              )}

              {cartFeedback === "error" && (
                <p
                  role="alert"
                  className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-4 py-3"
                >
                  Could not add item to cart. Please try again.
                </p>
              )}
            </div>

            {/* DETAILS (collapsed by default) — specifications first, then description */}
            <div className="mt-10 border-t border-black/10">
              <AccordionSection title="Kit specifications">
                <dl className="divide-y divide-black/10 text-sm">
                  {specs.map(({ label, value }) => (
                    <div
                      key={label}
                      className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0"
                    >
                      <dt className="text-black/60">{label}</dt>
                      <dd className="font-medium text-black capitalize text-right">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </AccordionSection>

              <AccordionSection title="Description">
                <p className="text-sm text-black/75 leading-relaxed whitespace-pre-line">
                  {product.description}
                </p>
              </AccordionSection>
            </div>
          </div>
        </div>
      </div>

      {/* SIZE CHART MODAL */}
      {isSizeChartOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Size chart"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60"
          onClick={() => setShowSizeChart(false)}
        >
          <div
            className="relative w-full max-w-3xl max-h-[92vh] flex flex-col rounded-lg bg-white shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-black/10">
              <h2 className="text-base font-semibold">Size chart</h2>
              <button
                type="button"
                onClick={() => setShowSizeChart(false)}
                aria-label="Close size chart"
                className="w-8 h-8 flex items-center justify-center rounded-full text-black/70 hover:bg-black/5 hover:text-black transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="overflow-auto p-4 sm:p-5">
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