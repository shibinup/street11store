"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Script from "next/script";
import { useAuth } from "@/app/components/AuthProvider";
import { useCart } from "@/app/components/CartProvider";
import { useOffers } from "@/app/components/OffersProvider";
import { computeCartPricing } from "@/app/lib/offersEngine";
import { getOfferBadgeLabel } from "@/app/types/offer";
import {
  ArrowIcon,
  CartIcon,
  CheckIcon,
  CloseIcon,
  TruckIcon,
} from "@/app/components/icons";
import {
  calculateShippingFee,
  clearAppliedCouponCode,
  clearBuyNowSnapshot,
  getShippingTierLabel,
  readAppliedCouponCode,
  readBuyNowSnapshot,
  saveAppliedCouponCode,
  STORE_WHATSAPP_DIGITS,
} from "@/app/lib/checkoutUtils";
import {
  MAX_CART_ITEM_QTY,
  makeCartItemKey,
  sanitizeProductId,
} from "@/app/types/cart";
import {
  getSizesForSection,
  isValidSizeForSection,
  parsePhoneNumber,
  sanitizeOrderSize,
  type CreateRazorpayOrderResponse,
  type ProductSize,
  type VerifyRazorpayPaymentResponse,
} from "@/app/types/order";
import {
  formatCustomizationMethod,
  type ShopProduct,
} from "@/app/types/shop";

interface RazorpayHandlerResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayFailureResponse {
  error?: {
    code?: string;
    description?: string;
    reason?: string;
  };
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
    escape?: boolean;
    backdropclose?: boolean;
  };
  handler: (response: RazorpayHandlerResponse) => void | Promise<void>;
}

interface RazorpayInstance {
  open: () => void;
  on: (
    event: "payment.failed",
    handler: (response: RazorpayFailureResponse) => void
  ) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayInstance;
  }
}

type PaymentPhase =
  | "idle"
  | "creating_order"
  | "awaiting_payment"
  | "verifying"
  | "succeeded";

async function ensureRazorpayScriptLoaded(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (typeof window.Razorpay === "function") return true;

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );

    const onLoad = () => resolve(typeof window.Razorpay === "function");
    const onError = () => resolve(false);

    if (existing) {
      existing.addEventListener("load", onLoad, { once: true });
      existing.addEventListener("error", onError, { once: true });
      setTimeout(() => resolve(typeof window.Razorpay === "function"), 5000);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = onLoad;
    script.onerror = onError;
    document.body.appendChild(script);
  });
}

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
  itemKey: string;
  product: ShopProduct;
  quantity: number;
  size?: ProductSize;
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
  phone: string;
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
  const { user, loading: authLoading } = useAuth();
  const {
    items: cartItems,
    productsById,
    isLoading: isCartLoading,
    isLoadingProducts,
    isMutating: isCartMutating,
    uniqueCount,
    ensureProductsLoaded,
    updateItemSize,
    clearCart,
  } = useCart();
  const { offers } = useOffers();

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string>(() =>
    readAppliedCouponCode()
  );
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponSuccess, setCouponSuccess] = useState<string | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  const rawMode = searchParams.get("mode");
  const isBuyNowMode = rawMode === "buy-now";
  const buyNowProductId = sanitizeProductId(searchParams.get("productId"));
  const buyNowInitialQty = useMemo(() => {
    const raw = Number.parseInt(searchParams.get("qty") ?? "1", 10);
    if (!Number.isFinite(raw) || raw < 1) return 1;
    return Math.min(MAX_CART_ITEM_QTY, raw);
  }, [searchParams]);
  const buyNowInitialSize = sanitizeOrderSize(searchParams.get("size"));

  // Single-product Buy Now state
  const [buyNowProduct, setBuyNowProduct] = useState<ShopProduct | null>(null);
  const [buyNowQtyOverride, setBuyNowQtyOverride] = useState<{
    key: string;
    qty: number;
  } | null>(null);
  const [buyNowSizeOverride, setBuyNowSizeOverride] = useState<{
    key: string;
    size: ProductSize;
  } | null>(null);
  const [buyNowResolvedSize, setBuyNowResolvedSize] = useState<{
    key: string;
    size: ProductSize;
  } | null>(null);
  const [buyNowError, setBuyNowError] = useState<string | null>(null);

  const buyNowParamKey = `${buyNowProductId ?? ""}:${buyNowInitialQty}:${buyNowInitialSize ?? ""}`;
  const buyNowQty =
    buyNowQtyOverride && buyNowQtyOverride.key === buyNowParamKey
      ? buyNowQtyOverride.qty
      : buyNowInitialQty;
  const resolvedSnapshotSize =
    buyNowResolvedSize && buyNowResolvedSize.key === buyNowParamKey
      ? buyNowResolvedSize.size
      : undefined;
  const buyNowSize: ProductSize | undefined =
    buyNowSizeOverride && buyNowSizeOverride.key === buyNowParamKey
      ? buyNowSizeOverride.size
      : buyNowInitialSize ?? resolvedSnapshotSize;

  // Form state (Country defaults to India)
  const [rawForm, setRawForm] = useState<CheckoutFormState>({
    name: "",
    address: "",
    pincode: "",
    country: "India",
    customCountry: "",
    city: "",
    state: "",
    whatsapp: "",
    phone: "",
  });
  const [touchedPrefill, setTouchedPrefill] = useState<{
    name?: boolean;
    phone?: boolean;
  }>({});

  const form: CheckoutFormState = useMemo(
    () => ({
      ...rawForm,
      name:
        !touchedPrefill.name && rawForm.name === "" && user?.displayName
          ? user.displayName
          : rawForm.name,
      phone:
        !touchedPrefill.phone && rawForm.phone === "" && user?.phoneNumber
          ? user.phoneNumber
          : rawForm.phone,
    }),
    [rawForm, touchedPrefill, user]
  );

  const [errors, setErrors] = useState<FormErrors>({});
  const [lastWhatsappUrl, setLastWhatsappUrl] = useState<string | null>(null);
  const [paymentPhase, setPaymentPhase] = useState<PaymentPhase>("idle");
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    receipt: VerifyRazorpayPaymentResponse;
    delivery: {
      name: string;
      whatsapp: string;
      phone?: string | null;
      address: string;
      city: string;
      state: string;
      pincode: string;
      country: string;
    };
  } | null>(null);

  // Load products for cart mode
  useEffect(() => {
    if (isBuyNowMode || isCartLoading) return;
    if (uniqueCount > 0) {
      void ensureProductsLoaded();
    }
  }, [isBuyNowMode, isCartLoading, uniqueCount, ensureProductsLoaded]);

  // Resolve single product for Buy Now mode
  useEffect(() => {
    if (!isBuyNowMode || !buyNowProductId) {
      return;
    }

    let cancelled = false;
    const targetId = buyNowProductId;

    async function resolveBuyNowProduct() {
      // 1. Fast snapshot from sessionStorage (set on ProductDetailClient)
      const snapshot = readBuyNowSnapshot();
      if (snapshot && snapshot.product.id === targetId) {
        await Promise.resolve();
        if (!cancelled) {
          setBuyNowProduct(snapshot.product);
          setBuyNowError(null);
          const snapshotSize = sanitizeOrderSize(snapshot.size);
          if (!buyNowInitialSize && snapshotSize) {
            setBuyNowResolvedSize({ key: buyNowParamKey, size: snapshotSize });
          }
        }
        return;
      }

      // 2. Client cache from CartProvider if available
      const cached = productsById[targetId];
      if (cached) {
        await Promise.resolve();
        if (!cancelled) {
          setBuyNowProduct(cached);
          setBuyNowError(null);
        }
        return;
      }

      // 3. Fetch via existing read-only public product endpoint
      try {
        await Promise.resolve();
        if (!cancelled) {
          setBuyNowError(null);
        }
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
      }
    }

    void resolveBuyNowProduct();

    return () => {
      cancelled = true;
    };
  }, [isBuyNowMode, buyNowProductId, buyNowInitialSize, buyNowParamKey, productsById]);

  const effectiveBuyNowProduct =
    isBuyNowMode && buyNowProduct?.id === buyNowProductId ? buyNowProduct : null;
  const effectiveBuyNowError = isBuyNowMode
    ? !buyNowProductId
      ? "No product selected for Buy It Now."
      : buyNowError
    : null;

  // Build checkout line items depending on mode (Buy Now = single product, Cart = all cart products)
  const checkoutItems: CheckoutLineItem[] = useMemo(() => {
    if (isBuyNowMode) {
      if (!effectiveBuyNowProduct) return [];
      const validBuyNowSize = isValidSizeForSection(
        buyNowSize,
        effectiveBuyNowProduct.section
      )
        ? buyNowSize
        : undefined;
      return [
        {
          itemKey: makeCartItemKey(
            effectiveBuyNowProduct.id,
            validBuyNowSize ?? null
          ),
          product: effectiveBuyNowProduct,
          quantity: buyNowQty,
          size: validBuyNowSize,
        },
      ];
    }

    const items: CheckoutLineItem[] = [];
    for (const [itemKey, entry] of Object.entries(cartItems)) {
      const product = productsById[entry.productId];
      if (!product) continue;
      const validSize = isValidSizeForSection(entry.size, product.section)
        ? entry.size ?? undefined
        : undefined;
      items.push({
        itemKey,
        product,
        quantity: entry.quantity,
        size: validSize,
      });
    }
    return items;
  }, [
    isBuyNowMode,
    effectiveBuyNowProduct,
    buyNowQty,
    buyNowSize,
    cartItems,
    productsById,
  ]);

  const hasMissingSize = useMemo(
    () => checkoutItems.some((item) => !item.size),
    [checkoutItems]
  );

  const isLoadingItems = isBuyNowMode
    ? Boolean(buyNowProductId) &&
      !effectiveBuyNowProduct &&
      !effectiveBuyNowError
    : isCartLoading ||
      (uniqueCount > 0 && isLoadingProducts && checkoutItems.length === 0);

  const totalQuantity = useMemo(
    () => checkoutItems.reduce((sum, item) => sum + item.quantity, 0),
    [checkoutItems]
  );

  const checkoutPricing = useMemo(() => {
    const inputs = checkoutItems.map((item) => ({
      productId: item.product.id,
      price: item.product.price,
      quantity: item.quantity,
      section: item.product.section,
      customizationMethod: item.product.customizationMethod,
      sleeveVariant: item.product.sleeveVariant,
    }));
    return computeCartPricing(inputs, offers, {
      couponCode: appliedCoupon || null,
    });
  }, [checkoutItems, offers, appliedCoupon]);

  const itemPricingByKey = useMemo(() => {
    const map = new Map<string, (typeof checkoutPricing.items)[number]>();
    checkoutItems.forEach((item, idx) => {
      if (checkoutPricing.items[idx]) {
        map.set(item.itemKey, checkoutPricing.items[idx]);
      }
    });
    return map;
  }, [checkoutItems, checkoutPricing]);

  const subtotal = checkoutPricing.finalSubtotal;

  const shippingFee = useMemo(
    () => calculateShippingFee(totalQuantity),
    [totalQuantity]
  );
  const shippingTierLabel = useMemo(
    () => getShippingTierLabel(totalQuantity),
    [totalQuantity]
  );
  const grandTotal = subtotal + shippingFee;

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError(null);
    setCouponSuccess(null);

    const code = couponInput.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    if (!code) {
      setCouponError("Please enter a promo code.");
      return;
    }

    if (checkoutItems.length === 0) {
      setCouponError("No items in checkout to apply a promo code.");
      return;
    }

    setValidatingCoupon(true);
    try {
      const res = await fetch("/api/offers/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          items: checkoutItems.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
          })),
        }),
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

  const isIndia = form.country === "India";
  const resolvedCountry =
    form.country === "Other"
      ? form.customCountry.trim() || "Other"
      : form.country;

  const updateField = useCallback(
    <K extends keyof CheckoutFormState>(key: K, value: CheckoutFormState[K]) => {
      setRawForm((prev) => ({ ...prev, [key]: value }));
      if (key === "name" || key === "phone") {
        setTouchedPrefill((prev) => ({ ...prev, [key]: true }));
      }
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

    const whatsappParsed = parsePhoneNumber(form.whatsapp, {
      required: true,
      label: "WhatsApp number",
    });
    if (!whatsappParsed.ok) {
      nextErrors.whatsapp = whatsappParsed.error;
    }

    const phoneParsed = parsePhoneNumber(form.phone, {
      required: true,
      label: "phone number",
    });
    if (!phoneParsed.ok) {
      nextErrors.phone = phoneParsed.error;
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
        `Subtotal: ₹${checkoutPricing.originalSubtotal.toLocaleString("en-IN")}`,
        ...(checkoutPricing.totalDiscount > 0
          ? [
              `Offer Savings${
                checkoutPricing.appliedCouponCode
                  ? ` (${checkoutPricing.appliedCouponCode})`
                  : ""
              }: -₹${checkoutPricing.totalDiscount.toLocaleString("en-IN")}`,
            ]
          : []),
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
        ...(form.phone.trim() ? [`Phone: ${form.phone.trim()}`] : []),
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
      checkoutPricing.originalSubtotal,
      checkoutPricing.totalDiscount,
      checkoutPricing.appliedCouponCode,
      shippingTierLabel,
      shippingFee,
      grandTotal,
      form,
      resolvedCountry,
    ]
  );

  const handlePayNowClick = async () => {
    if (paymentPhase !== "idle" || isCartMutating || authLoading) return;
    if (hasMissingSize) {
      setPaymentError("Please select a size for every item before checkout.");
      return;
    }
    if (!validateForm()) return;

    setPaymentError(null);
    setPaymentPhase("creating_order");

    try {
      const scriptReady = await ensureRazorpayScriptLoaded();
      if (!scriptReady || typeof window.Razorpay !== "function") {
        throw new Error(
          "Unable to load Razorpay payment gateway. Please check your connection and try again."
        );
      }

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Accept: "application/json",
      };

      if (user) {
        const idToken = await user.getIdToken();
        headers.Authorization = `Bearer ${idToken}`;
      }

      const deliverySnapshot = {
        name: form.name.trim(),
        whatsapp: form.whatsapp.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        country: "India",
      };

      const createPayload = isBuyNowMode
        ? {
            mode: "buy-now" as const,
            customer: deliverySnapshot,
            couponCode: checkoutPricing.appliedCouponCode || undefined,
            buyNow: {
              productId: effectiveBuyNowProduct?.id,
              quantity: buyNowQty,
              size: buyNowSize || undefined,
            },
          }
        : {
            mode: "cart" as const,
            customer: deliverySnapshot,
            couponCode: checkoutPricing.appliedCouponCode || undefined,
            items: checkoutItems.map((item) => ({
              productId: item.product.id,
              quantity: item.quantity,
              size: item.size || undefined,
            })),
          };

      const createRes = await fetch("/api/razorpay/create-order", {
        method: "POST",
        headers,
        body: JSON.stringify(createPayload),
      });

      const createBody = (await createRes
        .json()
        .catch(() => null)) as CreateRazorpayOrderResponse | null;

      if (
        !createRes.ok ||
        !createBody?.success ||
        !createBody.keyId ||
        !createBody.razorpayOrderId ||
        !createBody.amountPaise
      ) {
        throw new Error(
          createBody?.error || "Could not create Razorpay payment order."
        );
      }

      setPaymentPhase("awaiting_payment");

      const rzp = new window.Razorpay({
        key: createBody.keyId,
        amount: createBody.amountPaise,
        currency: createBody.currency ?? "INR",
        name: "Street 11 Store",
        description: isBuyNowMode
          ? `Buy Now Order • ${createBody.orderNumber ?? ""}`
          : `Cart Order • ${createBody.orderNumber ?? ""}`,
        order_id: createBody.razorpayOrderId,
        prefill: {
          name: createBody.customer?.name || deliverySnapshot.name,
          contact: createBody.customer?.whatsapp || deliverySnapshot.whatsapp,
          email: createBody.customer?.email || undefined,
        },
        notes: {
          orderNumber: createBody.orderNumber ?? "",
          mode: isBuyNowMode ? "buy-now" : "cart",
          ...(createBody.customer?.phone || deliverySnapshot.phone
            ? { phone: createBody.customer?.phone || deliverySnapshot.phone || "" }
            : {}),
        },
        theme: {
          color: "#000000",
        },
        modal: {
          escape: true,
          backdropclose: false,
          ondismiss: () => {
            setPaymentPhase((prev) =>
              prev === "awaiting_payment" ? "idle" : prev
            );
          },
        },
        handler: async (rzpResponse) => {
          setPaymentPhase("verifying");
          setPaymentError(null);

          try {
            const verifyRes = await fetch("/api/razorpay/verify", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
              },
              body: JSON.stringify({
                razorpay_order_id: rzpResponse.razorpay_order_id,
                razorpay_payment_id: rzpResponse.razorpay_payment_id,
                razorpay_signature: rzpResponse.razorpay_signature,
                phone: deliverySnapshot.phone,
              }),
            });

            const verifyBody = (await verifyRes
              .json()
              .catch(() => null)) as VerifyRazorpayPaymentResponse | null;

            if (!verifyRes.ok || !verifyBody?.success) {
              throw new Error(
                verifyBody?.error ||
                  "Payment received, but verification failed. If money was debited, our webhook will confirm your order shortly."
              );
            }

            setConfirmedOrder({
              receipt: verifyBody,
              delivery: {
                ...deliverySnapshot,
                phone:
                  deliverySnapshot.phone ?? verifyBody.customer?.phone ?? null,
              },
            });

            if (verifyBody.clearClientCart) {
              await clearCart({ skipRemote: true });
            } else if (isBuyNowMode) {
              clearBuyNowSnapshot();
            }
            clearAppliedCouponCode();
            setAppliedCoupon("");

            setPaymentPhase("succeeded");
          } catch (verifyErr) {
            setPaymentError(
              verifyErr instanceof Error
                ? verifyErr.message
                : "Payment verification failed. Please contact support."
            );
            setPaymentPhase("idle");
          }
        },
      });

      rzp.on("payment.failed", (failure) => {
        const reason =
          failure.error?.description ||
          failure.error?.reason ||
          "Payment failed. Please try another payment method.";
        setPaymentError(reason);
        setPaymentPhase("idle");
      });

      rzp.open();
    } catch (err) {
      setPaymentError(
        err instanceof Error
          ? err.message
          : "Unable to initiate Razorpay payment. Please try again."
      );
      setPaymentPhase("idle");
    }
  };

  const [internationalError, setInternationalError] = useState<string | null>(null);

  const handleInternationalDmClick = () => {
    setInternationalError(null);
    if (hasMissingSize) {
      setInternationalError(
        "Please select a size for every item before sending your WhatsApp order."
      );
      return;
    }
    if (!validateForm()) return;
    const message = buildWhatsappMessage("international");
    const url = `https://wa.me/${STORE_WHATSAPP_DIGITS}?text=${encodeURIComponent(
      message
    )}`;
    setLastWhatsappUrl(url);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-black">
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
      />
      {/* HEADER BAND */}
      <section className="border-b border-black/15 bg-[#EFECE4]/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-11">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-black/15 text-[11px] font-mono uppercase tracking-widest text-black">
                <span className="w-2 h-2 rounded-full bg-black" />
                <span>Street 11 // Secure Checkout</span>
              </div>

              <h1 className="font-bebas text-5xl sm:text-6xl lg:text-7xl uppercase tracking-wide text-black leading-[0.95]">
                Checkout
              </h1>

            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={
                  isBuyNowMode && effectiveBuyNowProduct
                    ? `/shop/${encodeURIComponent(effectiveBuyNowProduct.id)}`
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
        {confirmedOrder ? (
          <div className="max-w-3xl mx-auto rounded-2xl bg-white border-2 border-black p-6 sm:p-10 shadow-editorial space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-black/15">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-black text-[#FAF9F6] flex items-center justify-center shrink-0">
                  <CheckIcon className="w-6 h-6" />
                </div>
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#EFECE4] border border-black/15 font-mono text-[10px] font-bold uppercase tracking-widest text-black mb-1">
                    Payment Successful • Paid
                  </span>
                  <h2 className="font-bebas text-4xl sm:text-5xl uppercase tracking-wide text-black leading-none">
                    Order Confirmed
                  </h2>
                </div>
              </div>

              <div className="text-left sm:text-right font-mono text-xs space-y-1">
                <p className="font-bold text-black">
                  Order: {confirmedOrder.receipt.orderNumber}
                </p>
                {confirmedOrder.receipt.razorpayPaymentId && (
                  <p className="text-black/60">
                    Payment ID: {confirmedOrder.receipt.razorpayPaymentId}
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-[#EFECE4] border border-black/20 p-4 space-y-1.5">
              <p className="font-bebas text-2xl uppercase tracking-wide text-black leading-none">
                Thank you for choosing Street 11 Store!
              </p>
              <p className="text-xs sm:text-sm text-black/80 leading-relaxed">
                Your order is successful and confirmed. Your WhatsApp number{" "}
                <span className="font-mono font-bold text-black">
                  {confirmedOrder.delivery.whatsapp}
                </span>{" "}
                has been saved with your order. Tracking details will be sent
                soon.
              </p>
            </div>

            {confirmedOrder.receipt.items &&
              confirmedOrder.receipt.items.length > 0 && (
                <div className="rounded-xl bg-[#F7F5F0] border border-black/15 p-4 space-y-2.5">
                  <h3 className="font-bebas text-2xl uppercase tracking-wider text-black">
                    Ordered Items
                  </h3>
                  <div className="space-y-2">
                    {confirmedOrder.receipt.items.map((item, idx) => (
                      <div
                        key={`${item.productId}-${idx}`}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <span className="font-bebas text-xl uppercase tracking-wide text-black truncate">
                          {item.quantity}× {item.name}
                          {item.size ? ` (${item.size})` : ""}
                        </span>
                        <span className="font-price text-base sm:text-lg text-black shrink-0">
                          ₹{item.lineTotal.toLocaleString("en-IN")}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2.5 border-t border-black/15 space-y-1 text-xs font-mono text-black/75">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span className="font-price">
                        ₹
                        {(
                          confirmedOrder.receipt.originalSubtotal ??
                          confirmedOrder.receipt.subtotal ??
                          0
                        ).toLocaleString("en-IN")}
                      </span>
                    </div>
                    {(confirmedOrder.receipt.discountAmount ?? 0) > 0 && (
                      <div className="flex justify-between text-emerald-800 font-bold">
                        <span>
                          Offer Savings
                          {confirmedOrder.receipt.couponCode
                            ? ` (${confirmedOrder.receipt.couponCode})`
                            : ""}
                        </span>
                        <span className="font-price">
                          −₹
                          {(
                            confirmedOrder.receipt.discountAmount ?? 0
                          ).toLocaleString("en-IN")}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Shipping</span>
                      <span className="font-price">
                        ₹
                        {(
                          confirmedOrder.receipt.shippingFee ?? 0
                        ).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="flex justify-between pt-1.5 border-t border-black/10 font-bold text-sm text-black">
                      <span>Total Paid</span>
                      <span className="font-price">
                        ₹
                        {(
                          confirmedOrder.receipt.totalAmount ?? 0
                        ).toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                </div>
              )}

            <div className="rounded-xl bg-white border border-black/15 p-4 text-xs font-mono space-y-1 text-black/80">
              <p>
                <span className="font-bold text-black">Deliver to:</span>{" "}
                {confirmedOrder.delivery.name} (WhatsApp:{" "}
                {confirmedOrder.delivery.whatsapp}
                {confirmedOrder.delivery.phone
                  ? ` • Phone: ${confirmedOrder.delivery.phone}`
                  : ""}
                )
              </p>
              <p>
                {confirmedOrder.delivery.address},{" "}
                {confirmedOrder.delivery.city}, {confirmedOrder.delivery.state}{" "}
                — {confirmedOrder.delivery.pincode},{" "}
                {confirmedOrder.delivery.country}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Link
                href="/shop"
                className="flex-1 py-3.5 px-6 rounded-xl bg-black border-2 border-black text-[#FAF9F6] hover:bg-neutral-800 font-bebas text-2xl uppercase tracking-wider text-center transition-all flex items-center justify-center gap-2"
              >
                <span>Continue Shopping</span>
                <ArrowIcon className="w-5 h-5" />
              </Link>
              <Link
                href="/tracking"
                className="flex-1 py-3.5 px-6 rounded-xl bg-white border-2 border-black text-black hover:bg-[#EFECE4] font-bebas text-2xl uppercase tracking-wider text-center transition-all flex items-center justify-center"
              >
                Delivery &amp; Tracking Info
              </Link>
            </div>
          </div>
        ) : isLoadingItems ? (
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
                {effectiveBuyNowError || "Nothing In Checkout Yet"}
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
                  {/* FULL NAME */}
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

                  {/* WHATSAPP NUMBER & OPTIONAL PHONE NUMBER */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

                    <div>
                      <label
                        htmlFor="checkout-phone"
                        className="block font-bebas text-lg uppercase tracking-wider text-black mb-1"
                      >
                        Phone Number *
                      </label>
                      <input
                        id="checkout-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel-national"
                        value={form.phone}
                        onChange={(e) => updateField("phone", e.target.value)}
                        placeholder="+91 98765 43210"
                        aria-invalid={Boolean(errors.phone)}
                        className={`w-full h-12 px-3.5 rounded-xl bg-[#F7F5F0] border-2 text-sm text-black placeholder:text-black/40 focus:outline-none transition-colors ${
                          errors.phone
                            ? "border-red-600 focus:border-red-600"
                            : "border-black/20 focus:border-black"
                        }`}
                      />
                      {errors.phone && (
                        <p className="mt-1 text-xs font-mono text-red-700">
                          {errors.phone}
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
                    const pricedItem = itemPricingByKey.get(item.itemKey);
                    const unitPrice = pricedItem?.finalUnitPrice ?? item.product.price;
                    const originalUnitPrice =
                      pricedItem?.originalUnitPrice ?? item.product.price;
                    const hasItemDiscount =
                      Boolean(pricedItem?.appliedOffer) &&
                      unitPrice < originalUnitPrice;
                    const lineTotal =
                      pricedItem?.finalLineTotal ?? item.product.price * item.quantity;

                    return (
                      <div
                        key={item.itemKey}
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
                              {item.size ? (
                                <span className="px-2 py-0.5 rounded bg-black text-[#FAF9F6] border border-black font-mono text-[10px] font-bold uppercase">
                                  Size: {item.size}
                                </span>
                              ) : (
                                <label className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-400 font-mono text-[10px] font-bold uppercase text-amber-900">
                                  <span>Size:</span>
                                  <select
                                    value=""
                                    onChange={(e) => {
                                      const picked = sanitizeOrderSize(
                                        e.target.value
                                      );
                                      if (!picked) return;
                                      setPaymentError(null);
                                      setInternationalError(null);
                                      if (isBuyNowMode) {
                                        setBuyNowSizeOverride({
                                          key: buyNowParamKey,
                                          size: picked,
                                        });
                                      } else {
                                        void updateItemSize(
                                          item.itemKey,
                                          picked
                                        );
                                      }
                                    }}
                                    aria-label={`Select size for ${item.product.name}`}
                                    className="bg-transparent font-bold uppercase focus:outline-none cursor-pointer"
                                  >
                                    <option value="" disabled>
                                      Select
                                    </option>
                                    {getSizesForSection(item.product.section).map((s) => (
                                      <option key={s} value={s}>
                                        {s}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                              )}
                              <span className="px-2 py-0.5 rounded bg-white border border-black/10 font-mono text-[10px] uppercase text-black/75">
                                {formatCustomizationMethod(
                                  item.product.customizationMethod
                                )}
                              </span>
                              {pricedItem?.appliedOffer && (
                                <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 font-mono text-[9px] font-bold uppercase text-emerald-800">
                                  {getOfferBadgeLabel(pricedItem.appliedOffer)}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2">
                            {isBuyNowMode ? (
                              <div className="inline-flex items-center rounded-lg border border-black bg-white overflow-hidden">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setBuyNowQtyOverride({
                                      key: buyNowParamKey,
                                      qty: Math.max(1, buyNowQty - 1),
                                    })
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
                                    setBuyNowQtyOverride({
                                      key: buyNowParamKey,
                                      qty: Math.min(
                                        MAX_CART_ITEM_QTY,
                                        buyNowQty + 1
                                      ),
                                    })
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
                                Qty: {item.quantity} ×{" "}
                                <span className="font-price">
                                  ₹{unitPrice.toLocaleString("en-IN")}
                                </span>
                                {hasItemDiscount && (
                                  <span className="ml-1 font-price text-[10px] line-through text-black/40">
                                    ₹{originalUnitPrice.toLocaleString("en-IN")}
                                  </span>
                                )}
                              </span>
                            )}

                            <span className="font-price text-lg sm:text-xl text-black leading-none">
                              ₹{lineTotal.toLocaleString("en-IN")}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* PROMO CODE */}
                <div className="pt-2 border-t border-black/10 space-y-2">
                  {appliedCoupon && checkoutPricing.appliedCouponCode ? (
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5">
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] font-bold uppercase text-emerald-900">
                          Promo Applied: {checkoutPricing.appliedCouponCode}
                        </p>
                        <p className="text-[11px] text-emerald-700">
                          You save ₹
                          {checkoutPricing.orderOfferDiscount.toLocaleString(
                            "en-IN"
                          )}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        className="text-xs font-mono font-bold uppercase underline text-emerald-900 hover:text-black cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => void handleApplyCoupon(e)}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) =>
                          setCouponInput(
                            e.target.value
                              .toUpperCase()
                              .replace(/[^A-Z0-9_-]/g, "")
                          )
                        }
                        placeholder="Have a promo code?"
                        maxLength={32}
                        className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-[#F7F5F0] border border-black/20 font-mono text-xs uppercase placeholder:normal-case placeholder:font-sans focus:border-black focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={validatingCoupon}
                        className="h-10 px-4 rounded-xl bg-black text-[#FAF9F6] text-xs font-mono font-bold uppercase hover:bg-neutral-800 disabled:opacity-50 cursor-pointer shrink-0"
                      >
                        {validatingCoupon ? "..." : "Apply"}
                      </button>
                    </form>
                  )}
                  {couponError && (
                    <p className="text-[11px] text-red-700 font-mono">
                      {couponError}
                    </p>
                  )}
                  {couponSuccess && !couponError && (
                    <p className="text-[11px] text-emerald-700 font-mono">
                      {couponSuccess}
                    </p>
                  )}
                </div>

                {/* PRICE & SHIPPING BREAKDOWN */}
                <dl className="space-y-3 text-sm pt-2 border-t border-black/15">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="font-bebas text-xl uppercase tracking-wider text-black/75">
                      Subtotal ({totalQuantity}{" "}
                      {totalQuantity === 1 ? "item" : "items"})
                    </dt>
                    <dd className="font-price text-xl text-black">
                      ₹{checkoutPricing.originalSubtotal.toLocaleString("en-IN")}
                    </dd>
                  </div>

                  {checkoutPricing.totalDiscount > 0 && (
                    <div className="flex items-center justify-between gap-3 text-emerald-800">
                      <dt className="font-bebas text-xl uppercase tracking-wider">
                        Offer Savings
                        {checkoutPricing.appliedCouponCode
                          ? ` (${checkoutPricing.appliedCouponCode})`
                          : ""}
                      </dt>
                      <dd className="font-price text-xl">
                        −₹{checkoutPricing.totalDiscount.toLocaleString("en-IN")}
                      </dd>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3">
                    <dt className="font-bebas text-xl uppercase tracking-wider text-black/75">
                      Shipping 
                    </dt>
                    <dd className="font-price text-xl text-black">
                      ₹{shippingFee.toLocaleString("en-IN")}
                    </dd>
                  </div>
                  <div className="pt-3 border-t-2 border-black/15 flex items-baseline justify-between gap-3">
                    <dt className="font-bebas text-2xl uppercase tracking-wider text-black">
                      Total Payable
                    </dt>
                    <dd className="font-price text-2xl sm:text-3xl text-black leading-none">
                      ₹{grandTotal.toLocaleString("en-IN")}
                    </dd>
                  </div>
                </dl>

                {/* ACTION BUTTON: INDIA PAY NOW VS INTERNATIONAL WHATSAPP DM */}
                {isIndia ? (
                  <div className="space-y-2.5 pt-1">
                    {paymentError && (
                      <div
                        role="alert"
                        className="rounded-xl bg-red-50 border border-red-300 px-3.5 py-2.5 text-xs font-mono text-red-800 flex items-start justify-between gap-2"
                      >
                        <span>{paymentError}</span>
                        <button
                          type="button"
                          onClick={() => setPaymentError(null)}
                          aria-label="Dismiss payment error"
                          className="shrink-0 text-red-700 hover:text-red-900 cursor-pointer"
                        >
                          <CloseIcon className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => void handlePayNowClick()}
                      disabled={paymentPhase !== "idle" || isCartMutating || authLoading}
                      className="w-full py-4 px-6 rounded-xl bg-black border-2 border-black text-[#FAF9F6] hover:bg-neutral-800 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed font-bebas text-2xl uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm"
                    >
                      <span>
                        {paymentPhase === "creating_order"
                          ? "Preparing Secure Checkout..."
                          : paymentPhase === "awaiting_payment"
                            ? "Complete Payment in Razorpay..."
                            : paymentPhase === "verifying"
                              ? "Verifying Payment..."
                              : (
                                  <>
                                    Pay Now •{" "}
                                    <span className="font-price text-xl sm:text-2xl">
                                      ₹{grandTotal.toLocaleString("en-IN")}
                                    </span>
                                  </>
                                )}
                      </span>
                      {paymentPhase === "idle" && (
                        <ArrowIcon className="w-5 h-5" />
                      )}
                    </button>
                    <p className="text-[11px] font-mono text-center text-black/60">
                      Secured by Razorpay • UPI, Cards, NetBanking &amp; Wallets
                    </p>
                    <p className="text-[11px] font-sans text-center text-black/65 leading-relaxed">
                      By completing this order, you agree to our{" "}
                      <Link href="/terms" className="underline hover:text-black">
                        Terms
                      </Link>
                      ,{" "}
                      <Link
                        href="/privacy-policy"
                        className="underline hover:text-black"
                      >
                        Privacy Policy
                      </Link>
                      ,{" "}
                      <Link
                        href="/tracking"
                        className="underline hover:text-black"
                      >
                        Shipping Policy
                      </Link>
                      , and{" "}
                      <Link
                        href="/returns"
                        className="underline hover:text-black"
                      >
                        Refund &amp; Return Policy
                      </Link>
                      .
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 pt-1">
                    {internationalError && (
                      <div
                        role="alert"
                        className="rounded-xl bg-red-50 border border-red-300 px-3.5 py-2.5 text-xs font-mono text-red-800 flex items-start justify-between gap-2"
                      >
                        <span>{internationalError}</span>
                        <button
                          type="button"
                          onClick={() => setInternationalError(null)}
                          aria-label="Dismiss error"
                          className="shrink-0 text-red-700 hover:text-red-900 cursor-pointer"
                        >
                          <CloseIcon className="w-4 h-4" />
                        </button>
                      </div>
                    )}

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
                        ? "Fast Pan-India Dispatch "
                        : "Worldwide Shipping Quoted via WhatsApp DM"}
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
