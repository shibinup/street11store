"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { auth } from "@/app/lib/firebase";
import {
  formatOfferDiscountShort,
  getOfferBadgeLabel,
  getOfferThemeConfig,
  OFFER_ACCENT_THEME_OPTIONS,
  OFFER_SLEEVE_OPTIONS,
  OFFER_TYPE_OPTIONS,
  type AdminOfferRecord,
  type OfferAccentTheme,
  type OfferApplyMode,
  type OfferDiscountType,
  type OfferScope,
  type OfferSleeveVariant,
  type OfferType,
} from "@/app/types/offer";
import {
  ALL_CUSTOMIZATION_METHODS,
  formatCustomizationMethod,
  PRODUCT_SECTION_OPTIONS,
  type ProductCustomizationMethod,
  type ProductSection,
} from "@/app/types/shop";

interface PickedProduct {
  id: string;
  name: string;
  price: number;
  imageUrl?: string;
}

interface OfferFormProps {
  mode: "create" | "edit";
  initialOffer?: AdminOfferRecord | null;
}

function toDatetimeLocalValue(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function OfferForm({ mode, initialOffer }: OfferFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(initialOffer?.title ?? "");
  const [subtitle, setSubtitle] = useState(initialOffer?.subtitle ?? "");
  const [offerType, setOfferType] = useState<OfferType>(
    initialOffer?.offerType ?? "seasonal"
  );
  const [customLabel, setCustomLabel] = useState(
    initialOffer?.customLabel ?? ""
  );
  const [discountType, setDiscountType] = useState<OfferDiscountType>(
    initialOffer?.discountType ?? "percentage"
  );
  const [discountValue, setDiscountValue] = useState(
    initialOffer && initialOffer.discountValue > 0
      ? String(initialOffer.discountValue)
      : ""
  );
  const [maxDiscountAmount, setMaxDiscountAmount] = useState(
    initialOffer?.maxDiscountAmount
      ? String(initialOffer.maxDiscountAmount)
      : ""
  );
  const [minOrderValue, setMinOrderValue] = useState(
    initialOffer?.minOrderValue ? String(initialOffer.minOrderValue) : ""
  );
  const [applyMode, setApplyMode] = useState<OfferApplyMode>(
    initialOffer?.applyMode ?? "automatic"
  );
  const [couponCode, setCouponCode] = useState(
    initialOffer?.couponCode ?? ""
  );
  const [scope, setScope] = useState<OfferScope>(initialOffer?.scope ?? "all");
  const [sections, setSections] = useState<ProductSection[]>(
    initialOffer?.sections ?? []
  );
  const [customizationMethods, setCustomizationMethods] = useState<
    ProductCustomizationMethod[]
  >(initialOffer?.customizationMethods ?? []);
  const [sleeveVariants, setSleeveVariants] = useState<OfferSleeveVariant[]>(
    initialOffer?.sleeveVariants ?? []
  );
  const [productIds, setProductIds] = useState<string[]>(
    initialOffer?.productIds ?? []
  );
  const [pickedProducts, setPickedProducts] = useState<PickedProduct[]>([]);
  const [productSearch, setProductSearch] = useState("");
  const [productResults, setProductResults] = useState<PickedProduct[]>([]);
  const [searchingProducts, setSearchingProducts] = useState(false);

  const [ctaText, setCtaText] = useState(initialOffer?.ctaText ?? "Shop Offer");
  const [ctaHref, setCtaHref] = useState(initialOffer?.ctaHref ?? "");
  const [accentTheme, setAccentTheme] = useState<OfferAccentTheme>(
    initialOffer?.accentTheme ?? "obsidian"
  );
  const [showInBanner, setShowInBanner] = useState(
    initialOffer?.showInBanner ?? true
  );
  const [showInMarquee, setShowInMarquee] = useState(
    initialOffer?.showInMarquee ?? true
  );
  const [priority, setPriority] = useState(
    initialOffer ? String(initialOffer.priority) : "10"
  );
  const [startsAt, setStartsAt] = useState(
    toDatetimeLocalValue(initialOffer?.startsAt)
  );
  const [endsAt, setEndsAt] = useState(
    toDatetimeLocalValue(initialOffer?.endsAt)
  );
  const [isActive, setIsActive] = useState(initialOffer?.isActive ?? true);
  const [usageLimit, setUsageLimit] = useState(
    initialOffer?.usageLimit ? String(initialOffer.usageLimit) : ""
  );

  // Banner image
  const [existingBannerUrl, setExistingBannerUrl] = useState<string | null>(
    initialOffer?.bannerImageUrl ?? null
  );
  const [removeBanner, setRemoveBanner] = useState(false);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (bannerPreview) URL.revokeObjectURL(bannerPreview);
    };
  }, [bannerPreview]);

  // Hydrate product names when editing a product-scoped offer
  useEffect(() => {
    if (
      !initialOffer ||
      initialOffer.scope !== "products" ||
      initialOffer.productIds.length === 0
    ) {
      return;
    }

    let cancelled = false;
    async function loadSelected() {
      try {
        const res = await fetch(
          `/api/cart/products?ids=${encodeURIComponent(
            initialOffer!.productIds.join(",")
          )}`
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          products?: Record<string, { id: string; name: string; price: number; imageUrl?: string } | null>;
        };
        if (cancelled || !data.products) return;
        const list: PickedProduct[] = [];
        for (const id of initialOffer!.productIds) {
          const p = data.products[id];
          if (p) {
            list.push({
              id: p.id,
              name: p.name,
              price: p.price,
              imageUrl: p.imageUrl,
            });
          } else {
            list.push({ id, name: `Product (${id})`, price: 0 });
          }
        }
        setPickedProducts(list);
      } catch {
        // Ignore lookup error
      }
    }

    void loadSelected();
    return () => {
      cancelled = true;
    };
  }, [initialOffer]);

  const handleProductSearch = async () => {
    const q = productSearch.trim();
    const user = auth.currentUser;
    if (!user) return;
    setSearchingProducts(true);
    try {
      const token = await user.getIdToken();
      const url = new URL("/api/adminProducts", window.location.origin);
      url.searchParams.set("limit", "10");
      if (q) url.searchParams.set("search", q);

      const res = await fetch(url.toString(), {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        products?: PickedProduct[];
      };
      setProductResults(data.products ?? []);
    } finally {
      setSearchingProducts(false);
    }
  };

  const toggleProduct = (product: PickedProduct) => {
    if (productIds.includes(product.id)) {
      setProductIds((prev) => prev.filter((id) => id !== product.id));
      setPickedProducts((prev) => prev.filter((p) => p.id !== product.id));
    } else {
      setProductIds((prev) => [...prev, product.id]);
      setPickedProducts((prev) => [...prev, product]);
    }
  };

  const toggleInArray = <T extends string>(
    list: T[],
    value: T,
    setter: (next: T[]) => void
  ) => {
    if (list.includes(value)) {
      setter(list.filter((item) => item !== value));
    } else {
      setter([...list, value]);
    }
  };

  const handleBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setError(null);
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Banner image must be JPG, PNG, or WEBP.");
      e.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Banner image must be smaller than 5MB.");
      e.target.value = "";
      return;
    }

    if (bannerPreview) URL.revokeObjectURL(bannerPreview);
    setBannerFile(file);
    setBannerPreview(URL.createObjectURL(file));
    setRemoveBanner(false);
    e.target.value = "";
  };

  const handleClearBanner = () => {
    if (bannerPreview) URL.revokeObjectURL(bannerPreview);
    setBannerPreview(null);
    setBannerFile(null);
    setExistingBannerUrl(null);
    setRemoveBanner(true);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!title.trim()) {
      setError("Please enter an offer title.");
      return;
    }

    if (discountType !== "none") {
      const val = Number(discountValue);
      if (!Number.isFinite(val) || val <= 0) {
        setError("Enter a valid positive discount value.");
        return;
      }
      if (discountType === "percentage" && val > 95) {
        setError("Percentage discount cannot exceed 95%.");
        return;
      }
    }

    if (applyMode === "coupon") {
      const cleaned = couponCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
      if (cleaned.length < 3) {
        setError("Coupon code must be at least 3 characters (letters/numbers).");
        return;
      }
      if (discountType === "none") {
        setError("Coupon offers must include a percentage or fixed discount.");
        return;
      }
    }

    if (scope === "section" && sections.length === 0) {
      setError("Select at least one product section.");
      return;
    }
    if (scope === "customization" && customizationMethods.length === 0) {
      setError("Select at least one customization style.");
      return;
    }
    if (scope === "sleeve" && sleeveVariants.length === 0) {
      setError("Select at least one sleeve cut.");
      return;
    }
    if (scope === "products" && productIds.length === 0) {
      setError("Select at least one product for this offer.");
      return;
    }

    const user = auth.currentUser;
    if (!user) {
      router.replace("/adminLogin");
      return;
    }

    setSaving(true);
    try {
      const token = await user.getIdToken();
      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("subtitle", subtitle.trim());
      formData.append("offerType", offerType);
      formData.append("customLabel", customLabel.trim());
      formData.append("discountType", discountType);
      formData.append(
        "discountValue",
        discountType === "none" ? "0" : discountValue.trim()
      );
      if (maxDiscountAmount.trim()) {
        formData.append("maxDiscountAmount", maxDiscountAmount.trim());
      }
      if (minOrderValue.trim()) {
        formData.append("minOrderValue", minOrderValue.trim());
      }
      formData.append("applyMode", applyMode);
      formData.append(
        "couponCode",
        applyMode === "coupon"
          ? couponCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "")
          : ""
      );
      formData.append("scope", scope);
      formData.append("sections", JSON.stringify(sections));
      formData.append(
        "customizationMethods",
        JSON.stringify(customizationMethods)
      );
      formData.append("sleeveVariants", JSON.stringify(sleeveVariants));
      formData.append("productIds", JSON.stringify(productIds));
      formData.append("ctaText", ctaText.trim() || "Shop Offer");
      formData.append("ctaHref", ctaHref.trim());
      formData.append("accentTheme", accentTheme);
      formData.append("showInBanner", String(showInBanner));
      formData.append("showInMarquee", String(showInMarquee));
      formData.append("priority", priority.trim() || "10");
      formData.append("isActive", String(isActive));
      formData.append("usageLimit", usageLimit.trim());
      formData.append(
        "startsAt",
        startsAt ? new Date(startsAt).toISOString() : ""
      );
      formData.append("endsAt", endsAt ? new Date(endsAt).toISOString() : "");
      if (removeBanner) formData.append("removeBanner", "true");
      if (bannerFile) formData.append("bannerImage", bannerFile);

      const url =
        mode === "create"
          ? "/api/admin/offers"
          : `/api/admin/offers/${encodeURIComponent(initialOffer!.id)}`;

      const res = await fetch(url, {
        method: mode === "create" ? "POST" : "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = (await res.json().catch(() => null)) as {
        success?: boolean;
        message?: string;
        error?: string;
        offer?: AdminOfferRecord;
      } | null;

      if (!res.ok || !data?.success) {
        throw new Error(data?.error || data?.message || "Failed to save offer.");
      }

      setSuccess(
        mode === "create"
          ? "Offer created and published live to the store!"
          : "Offer updated successfully!"
      );

      setTimeout(() => {
        router.push("/admin/offers");
        router.refresh();
      }, 650);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save offer.");
    } finally {
      setSaving(false);
    }
  };

  const previewTheme = getOfferThemeConfig(accentTheme);
  const previewBadge = getOfferBadgeLabel({
    customLabel,
    offerType,
    discountType,
    discountValue: Number(discountValue) || 0,
  });
  const previewDiscount = formatOfferDiscountShort({
    discountType,
    discountValue: Number(discountValue) || 0,
    maxDiscountAmount: Number(maxDiscountAmount) || null,
  });
  const activePreviewImage = bannerPreview || existingBannerUrl;

  return (
    <form onSubmit={handleSubmit} className="space-y-7">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}
      {success && (
        <div
          role="status"
          className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          {success}
        </div>
      )}

      {/* LIVE BANNER PREVIEW */}
      <section className="rounded-2xl border border-black/15 bg-white p-5 sm:p-6 space-y-3 shadow-editorial">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-bebas text-2xl uppercase tracking-wide text-black">
            Live Storefront Preview
          </h2>
          <span className="font-mono text-[10px] uppercase tracking-widest text-black/55">
            Home Banner Card
          </span>
        </div>

        <div
          className={`relative overflow-hidden rounded-2xl border-2 p-6 sm:p-8 ${previewTheme.bannerClass} ${previewTheme.bannerBorderClass}`}
        >
          {activePreviewImage && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activePreviewImage}
                alt="Offer banner preview"
                className="absolute inset-0 w-full h-full object-cover opacity-35"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-transparent" />
            </>
          )}
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-2 max-w-xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-block px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 font-mono text-[10px] font-bold uppercase tracking-widest">
                  {previewBadge}
                </span>
                {discountType !== "none" && (
                  <span className="inline-block px-2.5 py-1 rounded-full bg-white text-black font-mono text-[10px] font-bold uppercase tracking-wider">
                    {previewDiscount}
                  </span>
                )}
                {applyMode === "coupon" && couponCode.trim() && (
                  <span className="inline-block px-2.5 py-1 rounded-md border border-dashed border-current font-mono text-[10px] font-bold uppercase tracking-widest">
                    CODE: {couponCode.trim().toUpperCase()}
                  </span>
                )}
              </div>
              <h3 className="font-bebas text-3xl sm:text-5xl uppercase tracking-wide leading-none">
                {title.trim() || "Monsoon Matchday Sale"}
              </h3>
              <p className={`text-xs sm:text-sm ${previewTheme.bannerMutedClass}`}>
                {subtitle.trim() ||
                  "Limited-time seasonal offer across selected Street 11 kits."}
              </p>
            </div>
            <span
              className={`shrink-0 inline-flex items-center justify-center px-6 py-3 rounded-xl border-2 font-bebas text-xl uppercase tracking-wider ${previewTheme.buttonClass}`}
            >
              {ctaText.trim() || "Shop Offer"} →
            </span>
          </div>
        </div>
      </section>

      {/* CAMPAIGN BASICS */}
      <section className="rounded-2xl border border-black/15 bg-white p-5 sm:p-8 shadow-editorial space-y-5">
        <h2 className="font-bebas text-2xl tracking-wide uppercase border-b border-black/10 pb-3 text-black">
          1. Offer Details
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="sm:col-span-2">
            <label className="block text-sm font-semibold mb-2 text-black">
              Offer Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={80}
              required
              placeholder="e.g., End of Season Sale, Onam Drop, Weekend Flash Deal"
              className="w-full bg-[#FAF9F6] border border-black/20 rounded-xl px-4 py-3 outline-none focus:border-black transition text-black placeholder:text-black/40"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-semibold mb-2 text-black">
              Short Subtitle / Description
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              maxLength={220}
              placeholder="e.g., Save up to 25% on all imported player version kits."
              className="w-full bg-[#FAF9F6] border border-black/20 rounded-xl px-4 py-3 outline-none focus:border-black transition text-black placeholder:text-black/40"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-black">
              Offer Category *
            </label>
            <select
              value={offerType}
              onChange={(e) => setOfferType(e.target.value as OfferType)}
              className="w-full bg-[#FAF9F6] border border-black/20 rounded-xl px-4 py-3 outline-none focus:border-black transition text-black cursor-pointer"
            >
              {OFFER_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-black/55 mt-1.5">
              {
                OFFER_TYPE_OPTIONS.find((o) => o.value === offerType)
                  ?.description
              }
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-black">
              Custom Badge Label (optional)
            </label>
            <input
              type="text"
              value={customLabel}
              onChange={(e) => setCustomLabel(e.target.value)}
              maxLength={40}
              placeholder="e.g., ONAM SPECIAL, WINTER DROP, HOT DEAL"
              className="w-full bg-[#FAF9F6] border border-black/20 rounded-xl px-4 py-3 outline-none focus:border-black transition text-black placeholder:text-black/40"
            />
          </div>
        </div>
      </section>

      {/* DISCOUNT & APPLICATION MODE */}
      <section className="rounded-2xl border border-black/15 bg-white p-5 sm:p-8 shadow-editorial space-y-5">
        <h2 className="font-bebas text-2xl tracking-wide uppercase border-b border-black/10 pb-3 text-black">
          2. Discount &amp; Redemption Rules
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-semibold mb-2 text-black">
              How should customers get it? *
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { value: "automatic", label: "Auto-Apply" },
                  { value: "coupon", label: "Promo Code" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setApplyMode(opt.value)}
                  className={`py-3 px-3 rounded-xl border-2 text-xs font-mono font-bold uppercase tracking-wider transition cursor-pointer ${
                    applyMode === opt.value
                      ? "bg-black text-[#FAF9F6] border-black"
                      : "bg-[#FAF9F6] text-black border-black/15 hover:border-black"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-black/55 mt-1.5">
              {applyMode === "automatic"
                ? "Automatically discounts eligible products & orders with strikethrough pricing."
                : "Customers enter this code in Cart or Checkout to unlock the discount."}
            </p>
          </div>

          {applyMode === "coupon" && (
            <div>
              <label className="block text-sm font-semibold mb-2 text-black">
                Coupon / Promo Code *
              </label>
              <input
                type="text"
                value={couponCode}
                onChange={(e) =>
                  setCouponCode(
                    e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, "")
                  )
                }
                maxLength={32}
                required
                placeholder="e.g., SUMMER20"
                className="w-full bg-[#FAF9F6] border border-black/20 rounded-xl px-4 py-3 font-mono font-bold uppercase tracking-widest outline-none focus:border-black transition text-black placeholder:text-black/40"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold mb-2 text-black">
              Discount Type *
            </label>
            <select
              value={discountType}
              onChange={(e) =>
                setDiscountType(e.target.value as OfferDiscountType)
              }
              className="w-full bg-[#FAF9F6] border border-black/20 rounded-xl px-4 py-3 outline-none focus:border-black transition text-black cursor-pointer"
            >
              <option value="percentage">Percentage Off (%)</option>
              <option value="fixed">Flat Amount Off (₹ INR)</option>
              <option value="none">Banner / Announcement Only (no price change)</option>
            </select>
          </div>

          {discountType !== "none" && (
            <div>
              <label className="block text-sm font-semibold mb-2 text-black">
                {discountType === "percentage"
                  ? "Discount Percentage (%) *"
                  : "Discount Amount (₹) *"}
              </label>
              <input
                type="number"
                min="1"
                max={discountType === "percentage" ? "95" : "100000"}
                step="0.01"
                required
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                placeholder={discountType === "percentage" ? "e.g., 20" : "e.g., 250"}
                className="w-full bg-[#FAF9F6] border border-black/20 rounded-xl px-4 py-3 outline-none focus:border-black transition text-black placeholder:text-black/40"
              />
            </div>
          )}

          {discountType === "percentage" && (
            <div>
              <label className="block text-sm font-semibold mb-2 text-black">
                Max Discount Cap (₹, optional)
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={maxDiscountAmount}
                onChange={(e) => setMaxDiscountAmount(e.target.value)}
                placeholder="e.g., 500 (leave blank for no cap)"
                className="w-full bg-[#FAF9F6] border border-black/20 rounded-xl px-4 py-3 outline-none focus:border-black transition text-black placeholder:text-black/40"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold mb-2 text-black">
              Minimum Order Value (₹, optional)
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={minOrderValue}
              onChange={(e) => setMinOrderValue(e.target.value)}
              placeholder="e.g., 1999 (leave blank for instant product discount)"
              className="w-full bg-[#FAF9F6] border border-black/20 rounded-xl px-4 py-3 outline-none focus:border-black transition text-black placeholder:text-black/40"
            />
            <p className="text-[11px] text-black/55 mt-1.5">
              For Auto-Apply: blank discounts every matching product card directly; setting a min value applies it at Cart &amp; Checkout.
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-black">
              Max Redemptions (optional)
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={usageLimit}
              onChange={(e) => setUsageLimit(e.target.value)}
              placeholder="e.g., 100 (leave blank for unlimited)"
              className="w-full bg-[#FAF9F6] border border-black/20 rounded-xl px-4 py-3 outline-none focus:border-black transition text-black placeholder:text-black/40"
            />
          </div>
        </div>
      </section>

      {/* TARGETING SCOPE */}
      <section className="rounded-2xl border border-black/15 bg-white p-5 sm:p-8 shadow-editorial space-y-5">
        <h2 className="font-bebas text-2xl tracking-wide uppercase border-b border-black/10 pb-3 text-black">
          3. Applies To (Target Scope)
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {(
            [
              { value: "all", label: "All Products" },
              { value: "section", label: "Sections" },
              { value: "customization", label: "Styles" },
              { value: "sleeve", label: "Sleeve Cuts" },
              { value: "products", label: "Specific Kits" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setScope(opt.value)}
              className={`py-2.5 px-3 rounded-xl border-2 text-xs font-mono font-bold uppercase tracking-wider transition cursor-pointer ${
                scope === opt.value
                  ? "bg-black text-[#FAF9F6] border-black"
                  : "bg-[#FAF9F6] text-black border-black/15 hover:border-black"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {scope === "section" && (
          <div className="space-y-2">
            <p className="text-xs font-mono uppercase tracking-wider text-black/60">
              Select sections
            </p>
            <div className="flex flex-wrap gap-2">
              {PRODUCT_SECTION_OPTIONS.map((opt) => {
                const selected = sections.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      toggleInArray(sections, opt.value, setSections)
                    }
                    className={`px-4 py-2 rounded-xl border text-sm font-semibold transition cursor-pointer ${
                      selected
                        ? "bg-black text-[#FAF9F6] border-black"
                        : "bg-[#FAF9F6] text-black border-black/20 hover:border-black"
                    }`}
                  >
                    {selected ? "✓ " : ""}
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {scope === "customization" && (
          <div className="space-y-2">
            <p className="text-xs font-mono uppercase tracking-wider text-black/60">
              Select customization / edition styles
            </p>
            <div className="flex flex-wrap gap-2">
              {ALL_CUSTOMIZATION_METHODS.map((method) => {
                const selected = customizationMethods.includes(method);
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() =>
                      toggleInArray(
                        customizationMethods,
                        method,
                        setCustomizationMethods
                      )
                    }
                    className={`px-4 py-2 rounded-xl border text-sm font-semibold transition cursor-pointer ${
                      selected
                        ? "bg-black text-[#FAF9F6] border-black"
                        : "bg-[#FAF9F6] text-black border-black/20 hover:border-black"
                    }`}
                  >
                    {selected ? "✓ " : ""}
                    {formatCustomizationMethod(method)}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {scope === "sleeve" && (
          <div className="space-y-2">
            <p className="text-xs font-mono uppercase tracking-wider text-black/60">
              Select sleeve cuts
            </p>
            <div className="flex flex-wrap gap-2">
              {OFFER_SLEEVE_OPTIONS.map((opt) => {
                const selected = sleeveVariants.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      toggleInArray(sleeveVariants, opt.value, setSleeveVariants)
                    }
                    className={`px-4 py-2 rounded-xl border text-sm font-semibold transition cursor-pointer ${
                      selected
                        ? "bg-black text-[#FAF9F6] border-black"
                        : "bg-[#FAF9F6] text-black border-black/20 hover:border-black"
                    }`}
                  >
                    {selected ? "✓ " : ""}
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {scope === "products" && (
          <div className="space-y-4">
            <div className="flex gap-2">
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleProductSearch();
                  }
                }}
                placeholder="Search products by name (or leave blank for latest)..."
                className="flex-1 bg-[#FAF9F6] border border-black/20 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-black"
              />
              <button
                type="button"
                onClick={() => void handleProductSearch()}
                disabled={searchingProducts}
                className="px-5 py-2.5 rounded-xl bg-black text-[#FAF9F6] text-xs font-mono font-bold uppercase tracking-wider hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
              >
                {searchingProducts ? "Searching..." : "Find Kits"}
              </button>
            </div>

            {productResults.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto p-1">
                {productResults.map((p) => {
                  const selected = productIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleProduct(p)}
                      className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition cursor-pointer ${
                        selected
                          ? "bg-[#EFECE4] border-black"
                          : "bg-[#FAF9F6] border-black/15 hover:border-black"
                      }`}
                    >
                      {p.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="w-10 h-12 rounded-md object-cover bg-[#EFECE4] shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-12 rounded-md bg-[#EFECE4] shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-black truncate">
                          {p.name}
                        </p>
                        <p className="text-[11px] font-mono text-black/60">
                          ₹{p.price.toLocaleString("en-IN")}
                        </p>
                      </div>
                      <span className="text-xs font-mono font-bold">
                        {selected ? "✓ Added" : "+ Add"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {pickedProducts.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-mono uppercase tracking-wider text-black/60">
                  Selected Products ({pickedProducts.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {pickedProducts.map((p) => (
                    <span
                      key={p.id}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black text-[#FAF9F6] text-xs font-semibold"
                    >
                      <span className="truncate max-w-[180px]">{p.name}</span>
                      <button
                        type="button"
                        onClick={() => toggleProduct(p)}
                        className="text-white/70 hover:text-white cursor-pointer"
                        aria-label={`Remove ${p.name}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* SCHEDULE, PLACEMENT & DESIGN */}
      <section className="rounded-2xl border border-black/15 bg-white p-5 sm:p-8 shadow-editorial space-y-5">
        <h2 className="font-bebas text-2xl tracking-wide uppercase border-b border-black/10 pb-3 text-black">
          4. Schedule &amp; Storefront Display
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-semibold mb-2 text-black">
              Starts At (optional)
            </label>
            <input
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="w-full bg-[#FAF9F6] border border-black/20 rounded-xl px-4 py-3 text-sm outline-none focus:border-black"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-black">
              Ends At (optional — shows countdown)
            </label>
            <input
              type="datetime-local"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className="w-full bg-[#FAF9F6] border border-black/20 rounded-xl px-4 py-3 text-sm outline-none focus:border-black"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-black">
              CTA Button Text
            </label>
            <input
              type="text"
              value={ctaText}
              onChange={(e) => setCtaText(e.target.value)}
              maxLength={40}
              placeholder="Shop Offer"
              className="w-full bg-[#FAF9F6] border border-black/20 rounded-xl px-4 py-3 text-sm outline-none focus:border-black"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-black">
              Custom CTA Link (optional)
            </label>
            <input
              type="text"
              value={ctaHref}
              onChange={(e) => setCtaHref(e.target.value)}
              maxLength={240}
              placeholder="Leave blank to auto-link to /shop?offer=..."
              className="w-full bg-[#FAF9F6] border border-black/20 rounded-xl px-4 py-3 text-sm font-mono outline-none focus:border-black"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-black">
              Priority (higher wins ties)
            </label>
            <input
              type="number"
              min="-100"
              max="1000"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full bg-[#FAF9F6] border border-black/20 rounded-xl px-4 py-3 text-sm outline-none focus:border-black"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-black">
              Banner Theme
            </label>
            <div className="flex flex-wrap gap-2">
              {OFFER_ACCENT_THEME_OPTIONS.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setAccentTheme(t.value)}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                    accentTheme === t.value
                      ? "border-black bg-[#EFECE4]"
                      : "border-black/15 bg-white hover:border-black/50"
                  }`}
                >
                  <span className={`w-3.5 h-3.5 rounded-full ${t.swatchClass}`} />
                  {t.label.split(" ")[0]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* TOGGLES */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <label className="flex items-start gap-3 p-3.5 rounded-xl border border-black/15 bg-[#FAF9F6] cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="mt-1 h-4 w-4 accent-black cursor-pointer"
            />
            <div>
              <p className="text-sm font-semibold text-black">Offer Enabled</p>
              <p className="text-[11px] text-black/60">
                Turn off anytime to pause immediately
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3.5 rounded-xl border border-black/15 bg-[#FAF9F6] cursor-pointer">
            <input
              type="checkbox"
              checked={showInBanner}
              onChange={(e) => setShowInBanner(e.target.checked)}
              className="mt-1 h-4 w-4 accent-black cursor-pointer"
            />
            <div>
              <p className="text-sm font-semibold text-black">Home Banner</p>
              <p className="text-[11px] text-black/60">
                Feature this offer on the Home page
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3.5 rounded-xl border border-black/15 bg-[#FAF9F6] cursor-pointer">
            <input
              type="checkbox"
              checked={showInMarquee}
              onChange={(e) => setShowInMarquee(e.target.checked)}
              className="mt-1 h-4 w-4 accent-black cursor-pointer"
            />
            <div>
              <p className="text-sm font-semibold text-black">Top Ticker Bar</p>
              <p className="text-[11px] text-black/60">
                Scroll in the navbar announcement strip
              </p>
            </div>
          </label>
        </div>

        {/* OPTIONAL BANNER IMAGE */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-semibold text-black">
              Optional Banner Background Image
            </label>
            <span className="text-xs font-mono text-black/55">
              JPG/PNG/WEBP • Max 5MB
            </span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleBannerChange}
            className="hidden"
          />

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2.5 rounded-xl border border-black/25 bg-[#FAF9F6] hover:border-black text-sm font-semibold text-black cursor-pointer"
            >
              {activePreviewImage ? "Replace Banner Image" : "Upload Banner Image"}
            </button>
            {activePreviewImage && (
              <button
                type="button"
                onClick={handleClearBanner}
                className="px-4 py-2.5 rounded-xl border border-red-300 bg-red-50 hover:bg-red-100 text-sm font-semibold text-red-700 cursor-pointer"
              >
                Remove Image
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ACTIONS */}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={() => router.push("/admin/offers")}
          className="px-6 py-3.5 rounded-xl border border-black/20 bg-white hover:border-black text-sm font-semibold text-black cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="flex-1 px-6 py-3.5 rounded-xl border-2 border-black bg-black text-[#FAF9F6] hover:bg-neutral-800 disabled:opacity-50 font-bebas text-2xl uppercase tracking-wider transition cursor-pointer flex items-center justify-center gap-2"
        >
          {saving ? (
            <>
              <span className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
              <span>Saving Offer...</span>
            </>
          ) : mode === "create" ? (
            "Publish Offer"
          ) : (
            "Save Changes"
          )}
        </button>
      </div>
    </form>
  );
}
