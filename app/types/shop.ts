export type ProductSection = "normal" | "kids" | "imported";

export type SectionFilter = "all" | ProductSection;

export type CustomizationFilter =
  | "all"
  | "embroidery"
  | "sublimation"
  | "normal"
  | "player-version"
  | "master-edition"
  | "fan-edition";

export type SleeveFilter = "all" | "full-sleeve" | "half-sleeve" | "five-sleeve";

export const PRODUCT_SECTION_OPTIONS: {
  value: ProductSection;
  label: string;
}[] = [
  { value: "normal", label: "Normal" },
  { value: "kids", label: "Kids Section" },
  { value: "imported", label: "Imported Kits" },
];

export const NORMAL_CUSTOMIZATION_METHODS = [
  "normal",
  "embroidery",
  "sublimation",
] as const;

export const IMPORTED_CUSTOMIZATION_METHODS = [
  "player-version",
  "master-edition",
  "fan-edition",
] as const;

export const ALL_CUSTOMIZATION_METHODS = [
  ...NORMAL_CUSTOMIZATION_METHODS,
  ...IMPORTED_CUSTOMIZATION_METHODS,
] as const;

export type NormalCustomizationMethod =
  (typeof NORMAL_CUSTOMIZATION_METHODS)[number];
export type ImportedCustomizationMethod =
  (typeof IMPORTED_CUSTOMIZATION_METHODS)[number];
export type ProductCustomizationMethod =
  (typeof ALL_CUSTOMIZATION_METHODS)[number];

export interface ShopProduct {
  id: string;
  name: string;
  price: number;
  currency: string;
  category: string;
  section?: ProductSection | string;
  customizationMethod: ProductCustomizationMethod | string;
  sleeveVariant?: "full-sleeve" | "half-sleeve" | "five-sleeve" | string;
  description: string;
  images: string[];
  imageUrl: string;
  createdAt: string;
}

export interface ShopFilterState {
  section: SectionFilter;
  method: CustomizationFilter;
  minPrice: number | null;
  maxPrice: number | null;
  search: string;
  sleeve: SleeveFilter;
  offer: string;
  onSale: boolean;
}

export interface ShopPageResponse {
  success: boolean;
  products: ShopProduct[];
  nextCursor: string | null;
  hasMore: boolean;
  count: number;
  pageSize: number;
  fetchedAt: number;
  appliedFilters: ShopFilterState;
  source: "database" | "fallback";
}

export const INITIAL_PAGE_SIZE = 15;
export const MORE_PAGE_SIZE = 8;


export const SHOP_PRODUCTS_CACHE_TAG = "shop-products";

export type ShopPresetCacheKey =
  | "all"
  | "sleeve:full-sleeve"
  | "sleeve:half-sleeve"
  | "sleeve:five-sleeve"
  | "section:normal"
  | "section:kids"
  | "section:imported";

export const DEFAULT_SHOP_FILTERS: ShopFilterState = {
  section: "all",
  method: "all",
  minPrice: null,
  maxPrice: null,
  search: "",
  sleeve: "all",
  offer: "",
  onSale: false,
};

export function isDefaultShopFilters(filters: ShopFilterState): boolean {
  return (
    filters.section === "all" &&
    filters.method === "all" &&
    filters.minPrice === null &&
    filters.maxPrice === null &&
    filters.search === "" &&
    filters.sleeve === "all" &&
    filters.offer === "" &&
    !filters.onSale
  );
}

/**
 * Returns a canonical cache key for standalone shop landing views (default `/shop`,
 * a single sleeve filter, or a single section filter) with no secondary filters
 * (price, customization method, search, offer, or onSale) and no combined section+sleeve.
 * Returns `null` for any combined or secondary filter so those always bypass cache.
 */
export function getShopPresetCacheKey(
  filters: ShopFilterState
): ShopPresetCacheKey | null {
  if (
    filters.method !== "all" ||
    filters.minPrice !== null ||
    filters.maxPrice !== null ||
    filters.search !== "" ||
    filters.offer !== "" ||
    filters.onSale
  ) {
    return null;
  }

  if (filters.section === "all" && filters.sleeve === "all") {
    return "all";
  }

  if (filters.section === "all" && filters.sleeve !== "all") {
    return `sleeve:${filters.sleeve}`;
  }

  if (filters.sleeve === "all" && filters.section !== "all") {
    return `section:${filters.section}`;
  }

  return null;
}

export function isCacheableShopFilters(filters: ShopFilterState): boolean {
  return getShopPresetCacheKey(filters) !== null;
}

export function getShopPresetCacheTag(preset: ShopPresetCacheKey): string {
  return `${SHOP_PRODUCTS_CACHE_TAG}:${preset}`;
}

export function normalizeProductSection(value?: unknown): ProductSection {
  const normalized =
    typeof value === "string"
      ? value.toLowerCase().trim().replace(/\s+/g, "-")
      : "";
  if (normalized === "kids" || normalized === "kids-section") {
    return "kids";
  }
  if (
    normalized === "imported" ||
    normalized === "imported-kits" ||
    normalized === "imported-kids"
  ) {
    return "imported";
  }
  return "normal";
}

export function normalizeSectionFilter(value?: string | null): SectionFilter {
  const normalized = (value || "").toLowerCase().trim().replace(/\s+/g, "-");
  if (normalized === "normal") return "normal";
  if (normalized === "kids" || normalized === "kids-section") return "kids";
  if (normalized === "imported" || normalized === "imported-kits") {
    return "imported";
  }
  return "all";
}

export function formatProductSection(value?: unknown): string {
  const section = normalizeProductSection(value);
  if (section === "kids") return "Kids Section";
  if (section === "imported") return "Imported Kits";
  return "Normal";
}

export function getCustomizationMethodsForSection(
  section?: unknown
): readonly ProductCustomizationMethod[] {
  return normalizeProductSection(section) === "imported"
    ? IMPORTED_CUSTOMIZATION_METHODS
    : NORMAL_CUSTOMIZATION_METHODS;
}

export function isValidCustomizationForSection(
  method: unknown,
  section?: unknown
): method is ProductCustomizationMethod {
  if (typeof method !== "string") return false;
  const normalized = normalizeCustomizationFilter(method);
  if (normalized === "all") return false;
  return (
    getCustomizationMethodsForSection(section) as readonly string[]
  ).includes(normalized);
}

export function formatCustomizationMethod(value?: string | null): string {
  const normalized = (value || "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-");
  switch (normalized) {
    case "normal":
      return "Normal";
    case "embroidery":
      return "Embroidery";
    case "sublimation":
      return "Sublimation";
    case "player-version":
      return "Player Version";
    case "master-edition":
      return "Master Edition";
    case "fan-edition":
      return "Fan Edition";
    default:
      return (value || "Normal").replace(/-/g, " ");
  }
}

export function normalizeCustomizationFilter(
  value?: string | null
): CustomizationFilter {
  const normalized = (value || "").toLowerCase().trim().replace(/\s+/g, "-");
  if (
    normalized === "embroidery" ||
    normalized === "sublimation" ||
    normalized === "normal" ||
    normalized === "player-version" ||
    normalized === "master-edition" ||
    normalized === "fan-edition"
  ) {
    return normalized;
  }
  return "all";
}

export function normalizeSleeveFilter(value?: string | null): SleeveFilter {
  const normalized = (value || "").toLowerCase().trim();
  if (normalized === "full" || normalized === "full-sleeve") {
    return "full-sleeve";
  }
  if (normalized === "half" || normalized === "half-sleeve") {
    return "half-sleeve";
  }
  if (normalized === "five" || normalized === "five-sleeve") {
    return "five-sleeve";
  }
  return "all";
}

export function parsePriceParam(value?: string | number | null): number | null {
  if (value === undefined || value === null || value === "") return null;
  const num = typeof value === "number" ? value : Number(String(value).trim());
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num);
}

export function normalizeShopFilters(
  raw?: Partial<{
    section: string | null;
    method: string | null;
    minPrice: string | number | null;
    maxPrice: string | number | null;
    search: string | null;
    sleeve: string | null;
    offer: string | null;
    onSale: string | boolean | null;
  }>
): ShopFilterState {
  let minPrice = parsePriceParam(raw?.minPrice);
  let maxPrice = parsePriceParam(raw?.maxPrice);

  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }

  const rawOffer = (raw?.offer || "").trim();
  const safeOffer = /^[a-zA-Z0-9_-]{1,128}$/.test(rawOffer) ? rawOffer : "";
  const onSale =
    raw?.onSale === true ||
    raw?.onSale === "true" ||
    raw?.onSale === "1";

  return {
    section: normalizeSectionFilter(raw?.section),
    method: normalizeCustomizationFilter(raw?.method),
    minPrice,
    maxPrice,
    search: (raw?.search || "").trim().slice(0, 120),
    sleeve: normalizeSleeveFilter(raw?.sleeve),
    offer: safeOffer,
    onSale,
  };
}
