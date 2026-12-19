import type { ProductCustomizationMethod, ProductSection } from "@/app/types/shop";

export const OFFER_TYPES = [
  "seasonal",
  "flash",
  "clearance",
  "festival",
  "bundle",
  "new-arrival",
  "custom",
] as const;

export type OfferType = (typeof OFFER_TYPES)[number];

export const OFFER_DISCOUNT_TYPES = ["percentage", "fixed", "none"] as const;
export type OfferDiscountType = (typeof OFFER_DISCOUNT_TYPES)[number];

export const OFFER_APPLY_MODES = ["automatic", "coupon"] as const;
export type OfferApplyMode = (typeof OFFER_APPLY_MODES)[number];

export const OFFER_SCOPES = [
  "all",
  "section",
  "customization",
  "sleeve",
  "products",
] as const;
export type OfferScope = (typeof OFFER_SCOPES)[number];

export const OFFER_ACCENT_THEMES = [
  "obsidian",
  "crimson",
  "emerald",
  "amber",
  "gold",
] as const;
export type OfferAccentTheme = (typeof OFFER_ACCENT_THEMES)[number];

export type OfferSleeveVariant = "full-sleeve" | "half-sleeve" | "five-sleeve";

export const OFFER_SLEEVE_OPTIONS: {
  value: OfferSleeveVariant;
  label: string;
}[] = [
  { value: "full-sleeve", label: "Full Sleeve" },
  { value: "half-sleeve", label: "Half Sleeve" },
  { value: "five-sleeve", label: "Five Sleeve" },
];

export const OFFER_TYPE_OPTIONS: {
  value: OfferType;
  label: string;
  description: string;
}[] = [
  {
    value: "seasonal",
    label: "Seasonal Sale",
    description: "Summer, Winter, Monsoon or End-of-Season drops",
  },
  {
    value: "flash",
    label: "Flash Sale",
    description: "Short-window urgent deals with countdown",
  },
  {
    value: "festival",
    label: "Festival Offer",
    description: "Onam, Diwali, Eid, Christmas & holiday promos",
  },
  {
    value: "clearance",
    label: "Clearance",
    description: "Last-chance stock clearance discounts",
  },
  {
    value: "bundle",
    label: "Bundle / Combo",
    description: "Threshold & multi-kit savings offers",
  },
  {
    value: "new-arrival",
    label: "Launch / Drop Offer",
    description: "Introductory promo for newly launched kits",
  },
  {
    value: "custom",
    label: "Custom Promo",
    description: "Any other special campaign or announcement",
  },
];

export const OFFER_ACCENT_THEME_OPTIONS: {
  value: OfferAccentTheme;
  label: string;
  swatchClass: string;
  badgeClass: string;
  bannerClass: string;
  bannerTextClass: string;
  bannerMutedClass: string;
  bannerBorderClass: string;
  buttonClass: string;
}[] = [
  {
    value: "obsidian",
    label: "Obsidian Black",
    swatchClass: "bg-black",
    badgeClass: "bg-black text-[#FAF9F6] border-black",
    bannerClass: "bg-[#111111] text-[#FAF9F6]",
    bannerTextClass: "text-[#FAF9F6]",
    bannerMutedClass: "text-white/75",
    bannerBorderClass: "border-black",
    buttonClass:
      "bg-[#FAF9F6] text-black hover:bg-[#EFECE4] border-[#FAF9F6]",
  },
  {
    value: "crimson",
    label: "Matchday Crimson",
    swatchClass: "bg-red-700",
    badgeClass: "bg-red-700 text-white border-red-800",
    bannerClass: "bg-[#7F1D1D] text-white",
    bannerTextClass: "text-white",
    bannerMutedClass: "text-red-100/85",
    bannerBorderClass: "border-red-900",
    buttonClass: "bg-white text-red-900 hover:bg-red-50 border-white",
  },
  {
    value: "emerald",
    label: "Pitch Emerald",
    swatchClass: "bg-emerald-800",
    badgeClass: "bg-emerald-800 text-white border-emerald-900",
    bannerClass: "bg-[#064E3B] text-white",
    bannerTextClass: "text-white",
    bannerMutedClass: "text-emerald-100/85",
    bannerBorderClass: "border-emerald-950",
    buttonClass:
      "bg-white text-emerald-950 hover:bg-emerald-50 border-white",
  },
  {
    value: "amber",
    label: "Floodlight Amber",
    swatchClass: "bg-amber-600",
    badgeClass: "bg-amber-600 text-white border-amber-700",
    bannerClass: "bg-[#92400E] text-white",
    bannerTextClass: "text-white",
    bannerMutedClass: "text-amber-100/90",
    bannerBorderClass: "border-amber-900",
    buttonClass: "bg-white text-amber-950 hover:bg-amber-50 border-white",
  },
  {
    value: "gold",
    label: "Trophy Cream",
    swatchClass: "bg-[#EFECE4] border border-black/30",
    badgeClass: "bg-[#EFECE4] text-black border-black/25",
    bannerClass: "bg-[#EFECE4] text-black",
    bannerTextClass: "text-black",
    bannerMutedClass: "text-black/70",
    bannerBorderClass: "border-black/25",
    buttonClass: "bg-black text-[#FAF9F6] hover:bg-neutral-800 border-black",
  },
];

export type OfferRuntimeStatus =
  | "active"
  | "scheduled"
  | "expired"
  | "inactive"
  | "exhausted";

export interface OfferRecord {
  id: string;
  title: string;
  subtitle: string;
  offerType: OfferType;
  customLabel: string;
  discountType: OfferDiscountType;
  discountValue: number;
  maxDiscountAmount: number | null;
  minOrderValue: number | null;
  applyMode: OfferApplyMode;
  couponCode: string | null;
  scope: OfferScope;
  sections: ProductSection[];
  customizationMethods: ProductCustomizationMethod[];
  sleeveVariants: OfferSleeveVariant[];
  productIds: string[];
  bannerImageUrl: string | null;
  ctaText: string;
  ctaHref: string | null;
  accentTheme: OfferAccentTheme;
  showInBanner: boolean;
  showInMarquee: boolean;
  priority: number;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  usageLimit: number | null;
  usageCount: number;
  createdAt: string | null;
  updatedAt: string | null;
}

/**
 * Public-safe projection returned to storefront clients.
 * Omits admin-internal fields (createdBy, raw storage paths).
 */
export type PublicOffer = Omit<OfferRecord, "updatedAt">;

export interface AdminOfferRecord extends OfferRecord {
  bannerImageStoragePath: string | null;
  createdBy: string | null;
}

export interface AppliedOfferSummary {
  offerId: string;
  title: string;
  badgeLabel: string;
  offerType: OfferType;
  applyMode: OfferApplyMode;
  couponCode: string | null;
  discountType: OfferDiscountType;
  discountValue: number;
  discountAmount: number;
}

export interface ProductOfferPricing {
  originalPrice: number;
  finalPrice: number;
  discountAmount: number;
  discountPercent: number;
  hasDiscount: boolean;
  appliedOffer: PublicOffer | null;
  promoOffer: PublicOffer | null;
  badgeText: string | null;
}

export interface PricedOrderItemInput {
  productId: string;
  price: number;
  quantity: number;
  section?: string | null;
  customizationMethod?: string | null;
  sleeveVariant?: string | null;
}

export interface PricedOrderItemResult {
  productId: string;
  quantity: number;
  originalUnitPrice: number;
  discountPerUnit: number;
  finalUnitPrice: number;
  originalLineTotal: number;
  lineDiscountTotal: number;
  finalLineTotal: number;
  appliedOffer: PublicOffer | null;
}

export interface ComputedOfferPricing {
  items: PricedOrderItemResult[];
  originalSubtotal: number;
  itemDiscountTotal: number;
  subtotalAfterItemOffers: number;
  orderOfferDiscount: number;
  appliedOrderOffer: PublicOffer | null;
  appliedCouponCode: string | null;
  totalDiscount: number;
  finalSubtotal: number;
  appliedOffers: AppliedOfferSummary[];
}

export function getOfferThemeConfig(theme?: OfferAccentTheme | string | null) {
  return (
    OFFER_ACCENT_THEME_OPTIONS.find((t) => t.value === theme) ??
    OFFER_ACCENT_THEME_OPTIONS[0]
  );
}

export function formatOfferTypeLabel(type?: OfferType | string | null): string {
  const found = OFFER_TYPE_OPTIONS.find((opt) => opt.value === type);
  return found ? found.label : "Special Offer";
}

export function getOfferBadgeLabel(
  offer: Pick<
    OfferRecord,
    "customLabel" | "offerType" | "discountType" | "discountValue"
  >
): string {
  const label = offer.customLabel?.trim();
  if (label) return label.toUpperCase();

  switch (offer.offerType) {
    case "seasonal":
      return "SEASONAL OFFER";
    case "flash":
      return "FLASH SALE";
    case "festival":
      return "FESTIVAL OFFER";
    case "clearance":
      return "CLEARANCE";
    case "bundle":
      return "COMBO DEAL";
    case "new-arrival":
      return "NEW DROP OFFER";
    case "custom":
    default:
      return "SPECIAL OFFER";
  }
}

export function formatOfferDiscountShort(
  offer: Pick<
    OfferRecord,
    "discountType" | "discountValue" | "maxDiscountAmount"
  >
): string {
  if (offer.discountType === "percentage" && offer.discountValue > 0) {
    return `${offer.discountValue}% OFF`;
  }
  if (offer.discountType === "fixed" && offer.discountValue > 0) {
    return `₹${offer.discountValue.toLocaleString("en-IN")} OFF`;
  }
  return "SPECIAL DEAL";
}

export function formatOfferScopeLabel(
  offer: Pick<
    OfferRecord,
    "scope" | "sections" | "customizationMethods" | "sleeveVariants" | "productIds"
  >
): string {
  switch (offer.scope) {
    case "section":
      return offer.sections.length > 0
        ? `Sections: ${offer.sections.join(", ")}`
        : "Selected Sections";
    case "customization":
      return offer.customizationMethods.length > 0
        ? `Styles: ${offer.customizationMethods.map((m) => m.replace(/-/g, " ")).join(", ")}`
        : "Selected Styles";
    case "sleeve":
      return offer.sleeveVariants.length > 0
        ? `Sleeves: ${offer.sleeveVariants.map((s) => s.replace(/-/g, " ")).join(", ")}`
        : "Selected Sleeves";
    case "products":
      return `${offer.productIds.length} Selected Product${offer.productIds.length === 1 ? "" : "s"}`;
    case "all":
    default:
      return "Entire Store";
  }
}

export function getOfferRuntimeStatus(
  offer: Pick<OfferRecord, "isActive" | "startsAt" | "endsAt" | "usageLimit" | "usageCount">,
  nowMs = Date.now()
): OfferRuntimeStatus {
  if (!offer.isActive) return "inactive";

  if (
    typeof offer.usageLimit === "number" &&
    offer.usageLimit > 0 &&
    offer.usageCount >= offer.usageLimit
  ) {
    return "exhausted";
  }

  if (offer.startsAt) {
    const startMs = Date.parse(offer.startsAt);
    if (Number.isFinite(startMs) && nowMs < startMs) {
      return "scheduled";
    }
  }

  if (offer.endsAt) {
    const endMs = Date.parse(offer.endsAt);
    if (Number.isFinite(endMs) && nowMs > endMs) {
      return "expired";
    }
  }

  return "active";
}

export function normalizeCouponCode(raw?: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 32);
  return cleaned.length > 0 ? cleaned : null;
}

export function sanitizeOfferHref(raw?: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed.slice(0, 240);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString().slice(0, 240);
    }
  } catch {
    return null;
  }
  return null;
}

export function getOfferTargetHref(offer: Pick<OfferRecord, "id" | "ctaHref" | "scope" | "sections" | "sleeveVariants" | "customizationMethods">): string {
  const safeCustom = sanitizeOfferHref(offer.ctaHref);
  if (safeCustom) return safeCustom;

  const params = new URLSearchParams();
  params.set("offer", offer.id);
  return `/shop?${params.toString()}`;
}

export function formatTimeRemaining(endsAt: string | null, nowMs = Date.now()): string | null {
  if (!endsAt) return null;
  const endMs = Date.parse(endsAt);
  if (!Number.isFinite(endMs) || endMs <= nowMs) return null;

  const diffSec = Math.floor((endMs - nowMs) / 1000);
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);

  if (days > 0) {
    return `${days}d ${hours}h left`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m left`;
  }
  if (minutes > 0) {
    return `${minutes}m left`;
  }
  return "Ending soon";
}
