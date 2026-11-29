export type CustomizationFilter = "all" | "embroidery" | "sublimation" | "normal";

export type SleeveFilter = "all" | "full-sleeve" | "half-sleeve" | "five-sleeve";

export interface ShopProduct {
  id: string;
  name: string;
  price: number;
  currency: string;
  category: string;
  customizationMethod: "normal" | "embroidery" | "sublimation" | string;
  sleeveVariant?: "full-sleeve" | "half-sleeve" | "five-sleeve" | string;
  description: string;
  images: string[];
  imageUrl: string;
  createdAt: string;
}

export interface ShopFilterState {
  method: CustomizationFilter;
  minPrice: number | null;
  maxPrice: number | null;
  search: string;
  sleeve: SleeveFilter;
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

export const DEFAULT_SHOP_FILTERS: ShopFilterState = {
  method: "all",
  minPrice: null,
  maxPrice: null,
  search: "",
  sleeve: "all",
};

export function normalizeCustomizationFilter(
  value?: string | null
): CustomizationFilter {
  const normalized = (value || "").toLowerCase().trim();
  if (
    normalized === "embroidery" ||
    normalized === "sublimation" ||
    normalized === "normal"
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
    method: string | null;
    minPrice: string | number | null;
    maxPrice: string | number | null;
    search: string | null;
    sleeve: string | null;
  }>
): ShopFilterState {
  let minPrice = parsePriceParam(raw?.minPrice);
  let maxPrice = parsePriceParam(raw?.maxPrice);

  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }

  return {
    method: normalizeCustomizationFilter(raw?.method),
    minPrice,
    maxPrice,
    search: (raw?.search || "").trim().slice(0, 120),
    sleeve: normalizeSleeveFilter(raw?.sleeve),
  };
}
