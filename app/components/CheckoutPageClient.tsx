"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/app/components/AuthProvider";
import { useCart } from "@/app/components/CartProvider";
import {
  ArrowIcon,
  CartIcon,
  CheckIcon,
  CloseIcon,
  ShieldIcon,
  TruckIcon,
} from "@/app/components/icons";
import {
  calculateShippingFee,
  getShippingTierLabel,
  readBuyNowSnapshot,
  STORE_WHATSAPP_NUMBER,
} from "@/app/lib/checkoutUtils";
import { MAX_CART_ITEM_QTY, sanitizeProductId } from "@/app/types/cart";
import type { ShopProduct } from "@/app/types/shop";

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1517466787929-bc90951d0974?q=80&w=800&auto=format&fit=crop";

const COUNTRIES = [
  "India",
  "United Arab Emirates",
  "United Kingdom",
  "United States",
  "Saudi Arabia",
  "Qatar",
  "Kuwait",
  "Oman",
  "Bahrain",
  "Singapore",
  "Malaysia",
  "Australia",
  "Canada",
  "Germany",
  "France",
  "Netherlands",
  "Italy",
  "Spain",
  "Japan",
  "Other",
] as const;

interface CheckoutLineItem {
  product: ShopProduct;
  quantity: number;
  size?: string;
}

interface CheckoutFormState {
  name: string;
  address: string;
  pincode: string;
  country: string;
  customCountry: string;
  city: string;
  state: string;
  whatsapp: string;
}

type FormErrors = Partial<Record<keyof CheckoutFormState, string>>;

function WhatsAppIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className={className}
      aria-hidden="true"
    >
      <path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.4A8.4 8.4 0 1 1 21 11.5Z" />
      <path d="M8.5 9.5c.5 2.2 2 3.8 4.5 4.8l1.5-1.2 2 1c-.3 1.4-1.3 2-2.6 2-3.7-.5-7-3.8-7.4-7.4 0-1.3.6-2.3 2-2.6l1 2-1 1.4Z" />
    </svg>
  );
}

export default function CheckoutPageClient() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const {
    items: cartItems,
    productsById,
    isLoading: isCartLoading,
    isLoadingProducts,
    uniqueCount,
    ensureProductsLoaded,
  } = useCart();

  const rawMode = searchParams.get("mode");
  const isBuyNowMode = rawMode === "buy-now";
  const buyNowProductId = sanitizeProductId(searchParams.get("productId"));
  const buyNowInitialQty = useMemo(() => {
    const raw = Number.parseInt(searchParams.get("qty") ?? "1", 10);
    if (!Number.isFinite(raw) || raw < 1) return 1;
    return Math.min(MAX_CART_ITEM_QTY, raw);
  }, [searchParams]);
  const buyNowInitialSize = (searchParams.get("size") ?? "").trim();

  // Single-product Buy Now state
  const [buyNowProduct, setBuyNowProduct] = useState<ShopProduct | null>(null);
  const [buyNowQty, setBuyNowQty] = useState<number>(buyNowInitialQty);
  const [buyNowSize, setBuyNowSize] = useState<string>(buyNowInitialSize);
  const [buyNowLoading, setBuyNowLoading] = useState<boolean>(isBuyNowMode);
  const [buyNowError, setBuyNowError] = useState<string | null>(null);

  // Form state (Country defaults to India)
  const [form, setForm] = useState<CheckoutFormState>({
    name: "",
    address: "",
    pincode: "",
    country: "India",
    customCountry: "",
    city: "",
    state: "",
    whatsapp: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [indiaOrderModalOpen, setIndiaOrderModalOpen] = useState(false);
  const [lastWhatsappUrl, setLastWhatsappUrl] = useState<string | null>(null);

  // Keep buyNowQty synced if URL params change
  useEffect(() => {
    setBuyNowQty(buyNowInitialQty);
  }, [buyNowInitialQty]);

  useEffect(() => {
    if (buyNowInitialSize) {
      setBuyNowSize(buyNowInitialSize);
    }
  }, [buyNowInitialSize]);

  // Pre-fill customer name from signed-in Google account when available
  useEffect(() => {
    if (user?.displayName) {
      setForm((prev) =>
        prev.name.trim() === "" ? { ...prev, name: user.displayName || "" } : prev
      );
    }
  }, [user]);

  // Load products for cart mode
  useEffect(() => {
    if (isBuyNowMode || isCartLoading) return;
    if (uniqueCount > 0) {
      void ensureProductsLoaded();
    }
  }, [isBuyNowMode, isCartLoading, uniqueCount, ensureProductsLoaded]);

  // Resolve single product for Buy Now mode
  useEffect(() => {
    if (!isBuyNowMode) {
      setBuyNowLoading(false);
      setBuyNowError(null);
      return;
    }

    if (!buyNowProductId) {
      setBuyNowProduct(null);
      setBuyNowLoading(false);
      setBuyNowError("No product selected for Buy It Now.");
      return;
    }

    let cancelled = false;

    async function resolveBuyNowProduct(targetId: string) {
      setBuyNowError(null);

      // 1. Fast snapshot from sessionStorage (set on ProductDetailClient)
      const snapshot = readBuyNowSnapshot();
      if (snapshot && snapshot.product.id === targetId) {
        if (!cancelled) {
          setBuyNowProduct(snapshot.product);
          if (!buyNowInitialSize && snapshot.size) {
            setBuyNowSize(snapshot.size);
          }
          setBuyNowLoading(false);
        }
        return;
      }

      // 2. Client cache from CartProvider if available
      const cached = productsById[targetId];
      if (cached) {
        if (!cancelled) {
          setBuyNowProduct(cached);
          setBuyNowLoading(false);
        }
        return;
      }

      // 3. Fetch via existing read-only public product endpoint
      setBuyNowLoading(true);
      try {
        const res = await fetch(`/api/products/${encodeURIComponent(targetId)}`, {
          method: "GET",
          headers: { Accept: "application/json" },
        });
        const body = (await res.json().catch(() => null)) as {
          success?: boolean;
          product?: ShopProduct | null;
          message?: string;
        } | null;

        if (!res.ok || !body?.success || !body.product) {
          if (!cancelled) {
            setBuyNowProduct(null);
            setBuyNowError(body?.message || "Product not found.");
          }
          return;
        }

        if (!cancelled) {
          setBuyNowProduct(body.product);
        }
      } catch {
        if (!cancelled) {
          setBuyNowProduct(null);
          setBuyNowError("Unable to load product details. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setBuyNowLoading(false);
        }
      }
    }

    void resolveBuyNowProduct(buyNowProductId);

    return () => {
      cancelled = true;
    };
  }, [isBuyNowMode, buyNowProductId, buyNowInitialSize, productsById]);

  // Close India order modal on Escape
  useEffect(() => {
    if (!indiaOrderModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIndiaOrderModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [indiaOrderModalOpen]);

  // Build checkout line items depending on mode (Buy Now = single product, Cart = all cart products)
  const checkoutItems: CheckoutLineItem[] = useMemo(() => {
    if (isBuyNowMode) {
      if (!buyNowProduct) return [];
      return [
        {
          product: buyNowProduct,
          quantity: buyNowQty,
          size: buyNowSize || undefined,
        },
      ];
    }

    return Object.entries(cartItems)
      .map(([productId, quantity]) => {
        const product = productsById[productId];
        if (!product) return null;
        return { product, quantity };
      })
      .filter((entry): entry is CheckoutLineItem => entry !== null);
  }, [isBuyNowMode, buyNowProduct, buyNowQty, buyNowSize, cartItems, productsById]);

  const isLoadingItems = isBuyNowMode
    ? buyNowLoading
    : isCartLoading ||
      (uniqueCount > 0 && isLoadingProducts && checkoutItems.length === 0);

  const totalQuantity = useMemo(
    () => checkoutItems.reduce((sum, item) => sum + item.quantity, 0),
    [checkoutItems]
  );

  const subtotal = useMemo(
    () =>
      checkoutItems.reduce(
        (sum, item) => sum + item.product.price * item.quantity,
        0
      ),
    [checkoutItems]
  );

  const shippingFee = useMemo(
    () => calculateShippingFee(totalQuantity),
    [totalQuantity]
  );
  const shippingTierLabel = useMemo(
    () => getShippingTierLabel(totalQuantity),
    [totalQuantity]
  );
  const grandTotal = subtotal + shippingFee;

  const isIndia = form.country === "India";
  const resolvedCountry =
    form.country === "Other"
      ? form.customCountry.trim() || "Other"
      : form.country;

  const updateField = useCallback(
    <K extends keyof CheckoutFormState>(key: K, value: CheckoutFormState[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
      setErrors((prev) => {
        if (!prev[key]) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
      if (key === "country") {
        setLastWhatsappUrl(null);
      }
    },
    []
  );

  const validateForm = useCallback((): boolean => {
    const nextErrors: FormErrors = {};

    if (form.name.trim().length < 2) {
      nextErrors.name = "Please enter your full name.";
    }
    if (form.address.trim().length < 5) {
      nextErrors.address = "Please enter your complete street address.";
    }
    const cleanPin = form.pincode.trim();
    if (form.country === "India") {
      if (!/^\d{6}$/.test(cleanPin)) {
        nextErrors.pincode = "Enter a valid 6-digit Indian pincode.";
      }
    } else if (cleanPin.length < 3) {
      nextErrors.pincode = "Please enter your postal / zip code.";
    }

    if (form.country === "Other" && form.customCountry.trim().length < 2) {
      nextErrors.customCountry = "Please specify your country name.";
    }
    if (form.city.trim().length < 2) {
      nextErrors.city = "Please enter your city.";
    }
    if (form.state.trim().length < 2) {
      nextErrors.state = "Please enter your state / province.";
    }

    const digits = form.whatsapp.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) {
      nextErrors.whatsapp = "Enter a valid WhatsApp number (7–15 digits).";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      const firstKey = Object.keys(nextErrors)[0];
      const el = document.getElementById(`checkout-${firstKey}`);
      el?.focus();
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }

    return true;
  }, [form]);

  const buildWhatsappMessage = useCallback(
    (orderType: "international" | "india") => {
      const itemLines = checkoutItems
        .map((item, index) => {
          const sizePart = item.size ? ` [Size: ${item.size}]` : "";
          const lineTotal = (item.product.price * item.quantity).toLocaleString(
            "en-IN"
          );
          return `${index + 1}. ${item.product.name}${sizePart} × ${item.quantity} — ₹${lineTotal} (₹${item.product.price.toLocaleString("en-IN")} each)`;
        })
        .join("\n");

      const heading =
        orderType === "international"
          ? "Hi Street 11 Store! I would like to place an INTERNATIONAL ORDER (DM for International Payment):"
          : "Hi Street 11 Store! Here are my order details for checkout:";

      return [
        heading,
        "",
        `Order Source: ${isBuyNowMode ? "Buy It Now (Single Product)" : "Cart Checkout"}`,
        "",
        "Products:",
        itemLines,
        "",
        "Order Summary:",
        `Total Quantity: ${totalQuantity} ${totalQuantity === 1 ? "kit" : "kits"}`,
        `Subtotal: ₹${subtotal.toLocaleString("en-IN")}`,
        `Shipping (${shippingTierLabel}): ₹${shippingFee.toLocaleString("en-IN")}${
          orderType === "international"
            ? " (International shipping & payment to be confirmed on DM)"
            : ""
        }`,
        `Total Amount: ₹${grandTotal.toLocaleString("en-IN")}`,
        "",
        "Delivery Details:",
        `Name: ${form.name.trim()}`,
        `WhatsApp: ${form.whatsapp.trim()}`,
        `Address: ${form.address.trim()}`,
        `City: ${form.city.trim()}`,
        `State: ${form.state.trim()}`,
        `Pincode: ${form.pincode.trim()}`,
        `Country: ${resolvedCountry}`,
      ].join("\n");
    },
    [
      checkoutItems,
      isBuyNowMode,
      totalQuantity,
      subtotal,
      shippingTierLabel,
      shippingFee,
      grandTotal,
      form,
      resolvedCountry,
    ]
  );

  const handlePayNowClick = () => {
    if (!validateForm()) return;
    setIndiaOrderModalOpen(true);
  };

  const handleInternationalDmClick = () => {
    if (!validateForm()) return;
    const message = buildWhatsappMessage("international");
    const url = `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(
      message
    )}`;
    setLastWhatsappUrl(url);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-black">
      {/* HEADER BAND */}
      <section className="border-b border-black/15 bg-[#EFECE4]/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-11">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-black/15 text-[11px] font-mono uppercase tracking-widest text-black">
                <span className="w-2 h-2 rounded-full bg-black" />
                <span>
                  {isBuyNowMode
                    ? "Express Single-Product Checkout"
                    : "Full Cart Checkout"}
                </span>
              </div>

              <h1 className="font-bebas text-5xl sm:text-6xl lg:text-7xl uppercase tracking-wide text-black leading-[0.95]">
                Checkout
              </h1>

              <p className="text-xs sm:text-sm text-black/70 font-sans max-w-xl">
                {isBuyNowMode
                  ? "Checking out your selected kit directly. Enter your delivery address and WhatsApp contact below."
                  : "Review all kits from your cart, confirm delivery details, and complete your order."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={
                  isBuyNowMode && buyNowProduct
                    ? `/shop/${encodeURIComponent(buyNowProduct.id)}`
                    : "/cart"
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border-2 border-black/20 hover:border-black text-black font-bebas text-xl uppercase tracking-wider transition-all"
              >
                <span>{isBuyNowMode ? "Back to Product" : "Back to Cart"}</span>
              </Link>

              <Link
                href="/shop"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-black border-2 border-black text-[#FAF9F6] hover:bg-neutral-800 font-bebas text-xl uppercase tracking-wider transition-all"
              >
                <span>Browse Shop</span>
                <ArrowIcon className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CHECKOUT WORKSPACE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-12">
        {isLoadingItems ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start animate-pulse">
            <div className="lg:col-span-7 rounded-2xl bg-white border border-black/15 p-6 space-y-4">
              <div className="h-8 w-56 rounded bg-[#EFECE4]" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="h-12 rounded-xl bg-[#EFECE4]" />
                <div className="h-12 rounded-xl bg-[#EFECE4]" />
              </div>
              <div className="h-24 rounded-xl bg-[#EFECE4]" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="h-12 rounded-xl bg-[#EFECE4]" />
                <div className="h-12 rounded-xl bg-[#EFECE4]" />
              </div>
            </div>
            <div className="lg:col-span-5 rounded-2xl bg-white border border-black/15 p-6 space-y-4">
              <div className="h-8 w-44 rounded bg-[#EFECE4]" />
              <div className="h-20 rounded-xl bg-[#EFECE4]" />
              <div className="h-12 rounded-xl bg-[#EFECE4]" />
            </div>
          </div>
        ) : checkoutItems.length === 0 ? (
          <div className="rounded-2xl bg-white border-2 border-black/15 p-8 sm:p-14 text-center max-w-2xl mx-auto space-y-5 shadow-editorial">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#EFECE4] border-2 border-black flex items-center justify-center">
              <CartIcon className="w-8 h-8 text-black" />
            </div>

            <div className="space-y-2">
              <span className="inline-block px-3 py-1 rounded-full bg-[#EFECE4] border border-black/15 text-[11px] font-mono uppercase tracking-widest text-black">
                {isBuyNowMode ? "Product Unavailable" : "0 Items to Checkout"}
              </span>
              <h2 className="font-bebas text-4xl sm:text-5xl uppercase tracking-wide text-black leading-none">
                {buyNowError || "Nothing In Checkout Yet"}
              </h2>
              <p className="text-sm sm:text-base text-black/75 max-w-md mx-auto">
                {isBuyNowMode
                  ? "We could not load that product for express checkout. Please pick a kit from our shop."
                  : "Your cart is currently empty. Add kits from the collection to proceed to checkout."}
              </p>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/shop"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-black border-2 border-black text-[#FAF9F6] hover:bg-neutral-800 font-bebas text-2xl uppercase tracking-wider transition-all"
              >
                <span>Browse Shop</span>
                <ArrowIcon className="w-5 h-5" />
              </Link>
              <Link
                href="/cart"
                className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 rounded-xl bg-[#F7F5F0] border-2 border-black/20 hover:border-black text-black font-bebas text-2xl uppercase tracking-wider transition-all"
              >
                Go to Cart
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* LEFT: DELIVERY & CONTACT FORM */}
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-2xl bg-white border-2 border-black/15 p-5 sm:p-7 shadow-xs space-y-6">
                <div className="pb-4 border-b border-black/15 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-bebas text-3xl sm:text-4xl uppercase tracking-wide text-black leading-none">
                      Delivery Details
                    </h2>
                    <p className="text-xs font-mono text-black/60 mt-1">
                      All fields marked * are required for dispatch &amp; tracking
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#EFECE4] border border-black/15 font-mono text-[10px] font-bold uppercase tracking-widest text-black">
                    {isIndia ? "India Online Pay" : "International DM"}
                  </span>
                </div>

                <div className="space-y-4">
                  {/* NAME & WHATSAPP NUMBER */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="checkout-name"
                        className="block font-bebas text-lg uppercase tracking-wider text-black mb-1"
                      >
                        Full Name *
                      </label>
                      <input
                        id="checkout-name"
                        type="text"
                        autoComplete="name"
                        value={form.name}
                        onChange={(e) => updateField("name", e.target.value)}
                        placeholder="e.g. Arjun Nair"
                        aria-invalid={Boolean(errors.name)}
                        className={`w-full h-12 px-3.5 rounded-xl bg-[#F7F5F0] border-2 text-sm text-black placeholder:text-black/40 focus:outline-none transition-colors ${
                          errors.name
                            ? "border-red-600 focus:border-red-600"
                            : "border-black/20 focus:border-black"
                        }`}
                      />
                      {errors.name && (
                        <p className="mt-1 text-xs font-mono text-red-700">
                          {errors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="checkout-whatsapp"
                        className="block font-bebas text-lg uppercase tracking-wider text-black mb-1"
                      >
                        WhatsApp Number *
                      </label>
                      <input
                        id="checkout-whatsapp"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={form.whatsapp}
                        onChange={(e) => updateField("whatsapp", e.target.value)}
                        placeholder="+91 98765 43210"
                        aria-invalid={Boolean(errors.whatsapp)}
                        className={`w-full h-12 px-3.5 rounded-xl bg-[#F7F5F0] border-2 text-sm text-black placeholder:text-black/40 focus:outline-none transition-colors ${
                          errors.whatsapp
                            ? "border-red-600 focus:border-red-600"
                            : "border-black/20 focus:border-black"
                        }`}
                      />
                      {errors.whatsapp && (
                        <p className="mt-1 text-xs font-mono text-red-700">
                          {errors.whatsapp}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* ADDRESS */}
                  <div>
                    <label
                      htmlFor="checkout-address"
                      className="block font-bebas text-lg uppercase tracking-wider text-black mb-1"
                    >
                      Address *
                    </label>
                    <textarea
                      id="checkout-address"
                      rows={3}
                      autoComplete="street-address"
                      value={form.address}
                      onChange={(e) => updateField("address", e.target.value)}
                      placeholder="House / Flat No., Street, Area, Landmark"
                      aria-invalid={Boolean(errors.address)}
                      className={`w-full p-3.5 rounded-xl bg-[#F7F5F0] border-2 text-sm text-black placeholder:text-black/40 focus:outline-none transition-colors resize-y ${
                        errors.address
                          ? "border-red-600 focus:border-red-600"
                          : "border-black/20 focus:border-black"
                      }`}
                    />
                    {errors.address && (
                      <p className="mt-1 text-xs font-mono text-red-700">
                        {errors.address}
                      </p>
                    )}
                  </div>

                  {/* COUNTRY & STATE */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="checkout-country"
                        className="block font-bebas text-lg uppercase tracking-wider text-black mb-1"
                      >
                        Country *
                      </label>
                      <select
                        id="checkout-country"
                        value={form.country}
                        onChange={(e) => updateField("country", e.target.value)}
                        className="w-full h-12 px-3.5 rounded-xl bg-[#F7F5F0] border-2 border-black/20 focus:border-black focus:outline-none text-sm font-medium text-black cursor-pointer"
                      >
                        {COUNTRIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="checkout-state"
                        className="block font-bebas text-lg uppercase tracking-wider text-black mb-1"
                      >
                        State / Province *
                      </label>
                      <input
                        id="checkout-state"
                        type="text"
                        autoComplete="address-level1"
                        value={form.state}
                        onChange={(e) => updateField("state", e.target.value)}
                        placeholder={isIndia ? "e.g. Kerala" : "State / Region"}
                        aria-invalid={Boolean(errors.state)}
                        className={`w-full h-12 px-3.5 rounded-xl bg-[#F7F5F0] border-2 text-sm text-black placeholder:text-black/40 focus:outline-none transition-colors ${
                          errors.state
                            ? "border-red-600 focus:border-red-600"
                            : "border-black/20 focus:border-black"
                        }`}
                      />
                      {errors.state && (
                        <p className="mt-1 text-xs font-mono text-red-700">
                          {errors.state}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* CUSTOM COUNTRY INPUT IF "OTHER" SELECTED */}
                  {form.country === "Other" && (
                    <div>
                      <label
                        htmlFor="checkout-customCountry"
                        className="block font-bebas text-lg uppercase tracking-wider text-black mb-1"
                      >
                        Specify Country Name *
                      </label>
                      <input
                        id="checkout-customCountry"
                        type="text"
                        value={form.customCountry}
                        onChange={(e) =>
                          updateField("customCountry", e.target.value)
                        }
                        placeholder="Enter your country"
                        aria-invalid={Boolean(errors.customCountry)}
                        className={`w-full h-12 px-3.5 rounded-xl bg-[#F7F5F0] border-2 text-sm text-black placeholder:text-black/40 focus:outline-none transition-colors ${
                          errors.customCountry
                            ? "border-red-600 focus:border-red-600"
                            : "border-black/20 focus:border-black"
                        }`}
                      />
                      {errors.customCountry && (
                        <p className="mt-1 text-xs font-mono text-red-700">
                          {errors.customCountry}
                        </p>
                      )}
                    </div>
                  )}

                  {/* CITY & PINCODE */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="checkout-city"
                        className="block font-bebas text-lg uppercase tracking-wider text-black mb-1"
                      >
                        City *
                      </label>
                      <input
                        id="checkout-city"
                        type="text"
                        autoComplete="address-level2"
                        value={form.city}
                        onChange={(e) => updateField("city", e.target.value)}
                        placeholder={isIndia ? "e.g. Malappuram" : "City / Town"}
                        aria-invalid={Boolean(errors.city)}
                        className={`w-full h-12 px-3.5 rounded-xl bg-[#F7F5F0] border-2 text-sm text-black placeholder:text-black/40 focus:outline-none transition-colors ${
                          errors.city
                            ? "border-red-600 focus:border-red-600"
                            : "border-black/20 focus:border-black"
                        }`}
                      />
                      {errors.city && (
                        <p className="mt-1 text-xs font-mono text-red-700">
                          {errors.city}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="checkout-pincode"
                        className="block font-bebas text-lg uppercase tracking-wider text-black mb-1"
                      >
                        Pincode / Postal Code *
                      </label>
                      <input
                        id="checkout-pincode"
                        type="text"
                        inputMode={isIndia ? "numeric" : "text"}
                        autoComplete="postal-code"
                        value={form.pincode}
                        onChange={(e) => updateField("pincode", e.target.value)}
                        placeholder={isIndia ? "e.g. 676505" : "Postal / ZIP code"}
                        aria-invalid={Boolean(errors.pincode)}
                        className={`w-full h-12 px-3.5 rounded-xl bg-[#F7F5F0] border-2 text-sm font-mono text-black placeholder:text-black/40 focus:outline-none transition-colors ${
                          errors.pincode
                            ? "border-red-600 focus:border-red-600"
                            : "border-black/20 focus:border-black"
                        }`}
                      />
                      {errors.pincode && (
                        <p className="mt-1 text-xs font-mono text-red-700">
                          {errors.pincode}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* INTERNATIONAL PAYMENT NOTICE BANNER */}
                {!isIndia && (
                  <div
                    role="status"
                    className="rounded-xl bg-[#EFECE4] border-2 border-black p-4 space-y-1.5"
                  >
                    <p className="font-bebas text-2xl uppercase tracking-wide text-black leading-none">
                      International Order — Online Payment Unavailable
                    </p>
                    <p className="text-xs sm:text-sm text-black/80 leading-relaxed">
                      Online payment is only supported for{" "}
                      <span className="font-bold">India</span>. For{" "}
                      <span className="font-bold">{resolvedCountry}</span>,
                      international payment is handled via DM — click the
                      WhatsApp button to send your automatic order list directly
                      to our team.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT: ORDER SUMMARY & PAYMENT CTA */}
            <aside className="lg:col-span-5 lg:sticky lg:top-28 space-y-4">
              <div className="rounded-2xl bg-white border-2 border-black p-5 sm:p-6 space-y-5 shadow-editorial">
                <div className="pb-3 border-b border-black/15 flex items-center justify-between gap-2">
                  <h2 className="font-bebas text-3xl uppercase tracking-wide text-black leading-none">
                    Order Summary
                  </h2>
                  <span className="px-2.5 py-0.5 rounded bg-[#EFECE4] border border-black/20 font-mono text-[11px] font-bold uppercase">
                    {totalQuantity} {totalQuantity === 1 ? "Kit" : "Kits"}
                  </span>
                </div>

                {/* ITEMS LIST */}
                <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                  {checkoutItems.map((item) => {
                    const imgSrc =
                      item.product.imageUrl ||
                      item.product.images[0] ||
                      FALLBACK_IMG;
                    const lineTotal = item.product.price * item.quantity;

                    return (
                      <div
                        key={item.product.id}
                        className="flex gap-3 p-3 rounded-xl bg-[#F7F5F0] border border-black/10"
                      >
                        <div className="w-16 aspect-[4/5] rounded-lg overflow-hidden bg-[#EFECE4] border border-black/15 shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={imgSrc}
                            alt={item.product.name}
                            className="w-full h-full object-cover object-center"
                            onError={(e) => {
                              e.currentTarget.src = FALLBACK_IMG;
                            }}
                          />
                        </div>

                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div>
                            <h3 className="font-bebas text-xl uppercase tracking-wide text-black leading-tight line-clamp-1">
                              {item.product.name}
                            </h3>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              {item.size && (
                                <span className="px-2 py-0.5 rounded bg-white border border-black/15 font-mono text-[10px] font-bold uppercase">
                                  Size: {item.size}
                                </span>
                              )}
                              <span className="px-2 py-0.5 rounded bg-white border border-black/10 font-mono text-[10px] uppercase text-black/75">
                                {item.product.customizationMethod}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2">
                            {isBuyNowMode ? (
                              <div className="inline-flex items-center rounded-lg border border-black bg-white overflow-hidden">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setBuyNowQty((q) => Math.max(1, q - 1))
                                  }
                                  disabled={buyNowQty <= 1}
                                  aria-label="Decrease quantity"
                                  className="w-7 h-7 flex items-center justify-center font-bebas text-lg hover:bg-[#EFECE4] disabled:opacity-30 cursor-pointer"
                                >
                                  −
                                </button>
                                <span className="px-2.5 font-mono text-xs font-bold">
                                  {buyNowQty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setBuyNowQty((q) =>
                                      Math.min(MAX_CART_ITEM_QTY, q + 1)
                                    )
                                  }
                                  disabled={buyNowQty >= MAX_CART_ITEM_QTY}
                                  aria-label="Increase quantity"
                                  className="w-7 h-7 flex items-center justify-center font-bebas text-lg hover:bg-[#EFECE4] disabled:opacity-30 cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                            ) : (
                              <span className="font-mono text-xs text-black/70">
                                Qty: {item.quantity} × ₹
                                {item.product.price.toLocaleString("en-IN")}
                              </span>
                            )}

                            <span className="font-bebas text-2xl text-black leading-none">
                              ₹{lineTotal.toLocaleString("en-IN")}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* PRICE & SHIPPING BREAKDOWN */}
                <dl className="space-y-3 text-sm pt-2 border-t border-black/15">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="font-bebas text-xl uppercase tracking-wider text-black/75">
                      Subtotal ({totalQuantity}{" "}
                      {totalQuantity === 1 ? "item" : "items"})
                    </dt>
                    <dd className="font-bebas text-2xl tracking-wide text-black">
                      ₹{subtotal.toLocaleString("en-IN")}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <dt className="font-bebas text-xl uppercase tracking-wider text-black/75">
                      Shipping ({shippingTierLabel})
                    </dt>
                    <dd className="font-bebas text-2xl tracking-wide text-black">
                      ₹{shippingFee.toLocaleString("en-IN")}
                    </dd>
                  </div>

                  <div className="rounded-xl bg-[#EFECE4] border border-black/10 px-3 py-2 text-[11px] font-mono text-black/75">
                    Shipping Rates: 1–7 kits = ₹70 • 8–12 kits = ₹110 • 13+ kits
                    = ₹180
                  </div>

                  <div className="pt-3 border-t-2 border-black/15 flex items-baseline justify-between gap-3">
                    <dt className="font-bebas text-2xl uppercase tracking-wider text-black">
                      Total Payable
                    </dt>
                    <dd className="font-bebas text-4xl tracking-wide text-black leading-none">
                      ₹{grandTotal.toLocaleString("en-IN")}
                    </dd>
                  </div>
                </dl>

                {/* ACTION BUTTON: INDIA PAY NOW VS INTERNATIONAL WHATSAPP DM */}
                {isIndia ? (
                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handlePayNowClick}
                      className="w-full py-4 px-6 rounded-xl bg-black border-2 border-black text-[#FAF9F6] hover:bg-neutral-800 active:scale-[0.99] font-bebas text-2xl uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm"
                    >
                      <span>
                        Pay Now • ₹{grandTotal.toLocaleString("en-IN")}
                      </span>
                      <ArrowIcon className="w-5 h-5" />
                    </button>
                    <p className="text-[11px] font-mono text-center text-black/60">
                      Domestic India checkout • Online Payment
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 pt-1">
                    <div className="rounded-xl bg-[#F7F5F0] border border-black/20 px-3.5 py-2.5 text-xs font-mono text-black">
                      International Payment Have DM — Online payment disabled
                      outside India.
                    </div>

                    <button
                      type="button"
                      onClick={handleInternationalDmClick}
                      className="w-full py-4 px-5 rounded-xl bg-black border-2 border-black text-[#FAF9F6] hover:bg-neutral-800 active:scale-[0.99] font-bebas text-xl sm:text-2xl uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2.5 shadow-sm"
                    >
                      <WhatsAppIcon className="w-5 h-5 shrink-0" />
                      <span>International Payment — DM on WhatsApp</span>
                    </button>

                    {lastWhatsappUrl && (
                      <a
                        href={lastWhatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block text-center text-xs font-mono uppercase tracking-wider underline underline-offset-4 text-black hover:text-black/70"
                      >
                        If WhatsApp didn&apos;t open, click here to message →
                      </a>
                    )}
                  </div>
                )}

                {/* TRUST NOTES */}
                <div className="pt-4 border-t border-black/10 space-y-2.5 text-xs text-black/75">
                  <div className="flex items-center gap-2.5">
                    <TruckIcon className="w-4 h-4 shrink-0 text-black" />
                    <span className="font-mono text-[11px] uppercase tracking-wider">
                      {isIndia
                        ? "Fast Pan-India Dispatch (6 Working Days)"
                        : "Worldwide Shipping Quoted via WhatsApp DM"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <ShieldIcon className="w-4 h-4 shrink-0 text-black" />
                    <span className="font-mono text-[11px] uppercase tracking-wider">
                      Order Updates Sent Directly on WhatsApp
                    </span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </section>

      {/* INDIA ORDER READY / PAYMENT CONFIRMATION MODAL */}
      {indiaOrderModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="India Order Confirmation"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setIndiaOrderModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-[#FAF9F6] border-2 border-black shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-black/15">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-black text-[#FAF9F6] flex items-center justify-center">
                  <CheckIcon className="w-4 h-4" />
                </div>
                <h2 className="font-bebas text-3xl uppercase tracking-wide text-black leading-none">
                  Order Details Ready
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIndiaOrderModalOpen(false)}
                aria-label="Close modal"
                className="w-9 h-9 rounded-full border-2 border-black flex items-center justify-center hover:bg-black hover:text-[#FAF9F6] transition-colors cursor-pointer"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[78vh] overflow-y-auto">
              <div className="rounded-xl bg-[#EFECE4] border border-black/15 p-3.5 space-y-2">
                {checkoutItems.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="font-bebas text-xl uppercase tracking-wide text-black truncate">
                      {item.quantity}× {item.product.name}
                      {item.size ? ` (${item.size})` : ""}
                    </span>
                    <span className="font-bebas text-xl text-black shrink-0">
                      ₹
                      {(item.product.price * item.quantity).toLocaleString(
                        "en-IN"
                      )}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between gap-3 pt-2 border-t border-black/10 text-xs font-mono">
                  <span>Shipping ({shippingTierLabel})</span>
                  <span>₹{shippingFee.toLocaleString("en-IN")}</span>
                </div>
              </div>

              <div className="rounded-xl bg-white border border-black/15 p-3.5 text-xs font-mono space-y-1 text-black/80">
                <p>
                  <span className="font-bold text-black">Deliver to:</span>{" "}
                  {form.name.trim()} ({form.whatsapp.trim()})
                </p>
                <p>
                  {form.address.trim()}, {form.city.trim()}, {form.state.trim()}{" "}
                  — {form.pincode.trim()}, India
                </p>
              </div>

              <div className="flex items-baseline justify-between border-t border-black/15 pt-3">
                <span className="font-bebas text-2xl uppercase tracking-wider text-black">
                  Total Payable
                </span>
                <span className="font-bebas text-4xl text-black leading-none">
                  ₹{grandTotal.toLocaleString("en-IN")}
                </span>
              </div>

              <p className="text-xs text-black/70 leading-relaxed">
                Your delivery details and shipping tier are verified. Confirm
                this order directly on WhatsApp for instant UPI / payment link
                processing.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <a
                  href={`https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(
                    buildWhatsappMessage("india")
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-3 px-4 rounded-xl bg-black text-[#FAF9F6] hover:bg-neutral-800 font-bebas text-xl uppercase tracking-wider text-center transition-all flex items-center justify-center gap-2"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  <span>Pay via WhatsApp UPI</span>
                </a>
                <button
                  type="button"
                  onClick={() => setIndiaOrderModalOpen(false)}
                  className="py-3 px-4 rounded-xl bg-white border-2 border-black text-black hover:bg-[#EFECE4] font-bebas text-xl uppercase tracking-wider transition-all cursor-pointer"
                >
                  Edit Details
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
