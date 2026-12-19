import "server-only";
import { connection } from "next/server";

import { cacheLife, cacheTag, unstable_cache } from "next/cache";
import {
  Timestamp,
  type DocumentData,
  type DocumentSnapshot,
  type Query,
  type QueryDocumentSnapshot,
} from "firebase-admin/firestore";
import { adminDb } from "@/app/lib/firebaseAdmin";
import {
  doesOfferMatchProduct,
  getBestAutomaticOfferForProduct,
} from "@/app/lib/offersEngine";
import { getPublicActiveOffers } from "@/app/lib/offersServer";
import type { PublicOffer } from "@/app/types/offer";
import {
  DEFAULT_SHOP_FILTERS,
  INITIAL_PAGE_SIZE,
  MORE_PAGE_SIZE,
  SHOP_PRODUCTS_CACHE_TAG,
  formatCustomizationMethod,
  formatProductSection,
  getShopPresetCacheKey,
  getShopPresetCacheTag,
  normalizeProductSection,
  normalizeShopFilters,
  type ShopFilterState,
  type ShopPageResponse,
  type ShopPresetCacheKey,
  type ShopProduct,
} from "@/app/types/shop";

const PRODUCTS_COLLECTION = "products";
const MAX_SCAN_BATCHES = 20;
const EIGHT_HOURS_SECONDS = 8 * 60 * 60;
const SEVEN_DAYS_SECONDS = 7 * 24 * 60 * 60;

const PRESET_FILTERS_MAP: Record<ShopPresetCacheKey, ShopFilterState> = {
  all: DEFAULT_SHOP_FILTERS,
  "sleeve:full-sleeve": { ...DEFAULT_SHOP_FILTERS, sleeve: "full-sleeve" },
  "sleeve:half-sleeve": { ...DEFAULT_SHOP_FILTERS, sleeve: "half-sleeve" },
  "sleeve:five-sleeve": { ...DEFAULT_SHOP_FILTERS, sleeve: "five-sleeve" },
  "section:normal": { ...DEFAULT_SHOP_FILTERS, section: "normal" },
  "section:kids": { ...DEFAULT_SHOP_FILTERS, section: "kids" },
  "section:imported": { ...DEFAULT_SHOP_FILTERS, section: "imported" },
};

interface ParsedCursor {
  id: string;
  createdAtMs?: number;
  price?: number;
}

interface ResolvedCursor {
  snap: QueryDocumentSnapshot<DocumentData> | null;
  token: ParsedCursor;
}

function normalizeDate(val: unknown): string {
  if (!val) return new Date(0).toISOString();
  if (typeof val === "string") return val;
  if (typeof val === "number") return new Date(val).toISOString();
  if (typeof val === "object" && val !== null) {
    const obj = val as {
      toDate?: () => Date;
      _seconds?: number;
      seconds?: number;
    };
    if (typeof obj.toDate === "function") {
      try {
        return obj.toDate().toISOString();
      } catch {
        return new Date(0).toISOString();
      }
    }
    const secs = obj._seconds ?? obj.seconds;
    if (typeof secs === "number") {
      return new Date(secs * 1000).toISOString();
    }
  }
  return new Date(0).toISOString();
}

function mapDocToShopProduct(doc: DocumentSnapshot<DocumentData>): ShopProduct {
  const data = doc.data() ?? {};
  const images: string[] = Array.isArray(data.images)
    ? data.images.filter((img): img is string => typeof img === "string" && img.length > 0)
    : typeof data.imageUrl === "string" && data.imageUrl.length > 0
    ? [data.imageUrl]
    : [];

  const price =
    typeof data.price === "number"
      ? data.price
      : Number.parseFloat(String(data.price ?? 0)) || 0;

  const section = normalizeProductSection(data.section);
  const defaultCategory =
    section === "kids"
      ? "Kids Section"
      : section === "imported"
        ? "Imported Kits"
        : "Football Kits";

  return {
    id: doc.id,
    name: String(data.name || "Matchday Jersey"),
    price,
    currency: String(data.currency || "INR"),
    category: String(data.category || defaultCategory),
    section,
    customizationMethod: String(data.customizationMethod || "normal").toLowerCase(),
    sleeveVariant: data.sleeveVariant ? String(data.sleeveVariant).toLowerCase() : undefined,
    description: String(
      data.description || "High-performance breathable matchday football kit."
    ),
    images: images.length > 0 ? images.slice(0, 3) : ["/images/placeholder-kit.jpg"],
    imageUrl: data.imageUrl || images[0] || "/images/placeholder-kit.jpg",
    createdAt: normalizeDate(data.createdAt || data.timestamp),
  };
}

function matchesProductFilters(
  product: ShopProduct,
  filters: ShopFilterState,
  offerContext?: {
    targetOffer: PublicOffer | null;
    activeOffers: PublicOffer[];
  }
): boolean {
  if (filters.offer) {
    const target = offerContext?.targetOffer;
    if (!target || !doesOfferMatchProduct(target, product)) {
      return false;
    }
  }

  if (filters.onSale) {
    const activeOffers = offerContext?.activeOffers ?? [];
    const { offer, discountAmount } = getBestAutomaticOfferForProduct(
      product,
      activeOffers
    );
    if (!offer || discountAmount <= 0) {
      return false;
    }
  }

  if (
    filters.section !== "all" &&
    normalizeProductSection(product.section) !== filters.section
  ) {
    return false;
  }

  if (
    filters.method !== "all" &&
    product.customizationMethod.toLowerCase() !== filters.method
  ) {
    return false;
  }

  if (
    filters.sleeve !== "all" &&
    (product.sleeveVariant || "").toLowerCase() !== filters.sleeve
  ) {
    return false;
  }

  if (filters.minPrice !== null && product.price < filters.minPrice) {
    return false;
  }

  if (filters.maxPrice !== null && product.price > filters.maxPrice) {
    return false;
  }

  if (filters.search) {
    const query = filters.search.toLowerCase();
    const tokens = query.split(/\s+/).filter(Boolean);
    const haystack = [
      product.name,
      product.description,
      product.category,
      product.section || "normal",
      formatProductSection(product.section),
      product.customizationMethod,
      formatCustomizationMethod(product.customizationMethod),
      product.sleeveVariant || "",
    ]
      .join(" ")
      .toLowerCase();

    if (!haystack.includes(query)) {
      const allTokensPresent = tokens.every((token) => haystack.includes(token));
      if (!allTokensPresent) return false;
    }
  }

  return true;
}

function isMissingIndexError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: number | string; message?: string };
  return (
    err.code === 9 ||
    err.code === "failed-precondition" ||
    (typeof err.message === "string" &&
      err.message.toLowerCase().includes("index"))
  );
}

function extractCreatedAtMs(val: unknown): number | undefined {
  if (!val) return undefined;
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string") {
    const ms = Date.parse(val);
    return Number.isFinite(ms) ? ms : undefined;
  }
  if (typeof val === "object" && val !== null) {
    const obj = val as {
      toMillis?: () => number;
      toDate?: () => Date;
      _seconds?: number;
      seconds?: number;
    };
    if (typeof obj.toMillis === "function") {
      try {
        return obj.toMillis();
      } catch {
        return undefined;
      }
    }
    if (typeof obj.toDate === "function") {
      try {
        return obj.toDate().getTime();
      } catch {
        return undefined;
      }
    }
    const secs = obj._seconds ?? obj.seconds;
    if (typeof secs === "number") {
      return secs * 1000;
    }
  }
  return undefined;
}

function encodeCursorFromDoc(
  doc: QueryDocumentSnapshot<DocumentData>
): string {
  const data = doc.data();
  const payload: ParsedCursor = { id: doc.id };
  const createdAtMs = extractCreatedAtMs(data.createdAt ?? data.timestamp);
  if (createdAtMs !== undefined) {
    payload.createdAtMs = createdAtMs;
  }
  const price =
    typeof data.price === "number"
      ? data.price
      : Number.parseFloat(String(data.price ?? ""));
  if (Number.isFinite(price)) {
    payload.price = price;
  }
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function decodeCursor(rawCursor: string): ParsedCursor | null {
  const trimmed = rawCursor.trim();
  if (!trimmed) return null;

  try {
    const decoded = Buffer.from(trimmed, "base64url").toString("utf8");
    const parsed = JSON.parse(decoded) as Partial<ParsedCursor>;
    if (parsed && typeof parsed.id === "string" && parsed.id.trim()) {
      return {
        id: parsed.id.trim(),
        createdAtMs:
          typeof parsed.createdAtMs === "number" &&
          Number.isFinite(parsed.createdAtMs)
            ? parsed.createdAtMs
            : undefined,
        price:
          typeof parsed.price === "number" && Number.isFinite(parsed.price)
            ? parsed.price
            : undefined,
      };
    }
  } catch {
    // Fallback for plain Firestore document ID cursors
  }

  if (trimmed.includes("/")) return null;
  return { id: trimmed };
}

/**
 * Server-side Firestore query builder for the shop collection.
 * Applies section, customization method, sleeve variant, price range, and sort order.
 */
function buildQueryWithMeta(
  filters: ShopFilterState,
  options?: { includePriceFilters?: boolean }
): { query: Query<DocumentData>; orderedByPrice: boolean } {
  const includePriceFilters = options?.includePriceFilters ?? true;
  let firestoreQuery: Query<DocumentData> = adminDb.collection(PRODUCTS_COLLECTION);

  if (filters.section === "kids" || filters.section === "imported") {
    firestoreQuery = firestoreQuery.where("section", "==", filters.section);
  }

  if (filters.method !== "all") {
    firestoreQuery = firestoreQuery.where(
      "customizationMethod",
      "==",
      filters.method
    );
  }

  if (filters.sleeve !== "all") {
    firestoreQuery = firestoreQuery.where("sleeveVariant", "==", filters.sleeve);
  }

  const hasPriceFilter =
    includePriceFilters &&
    (filters.minPrice !== null || filters.maxPrice !== null);

  if (hasPriceFilter) {
    if (filters.minPrice !== null) {
      firestoreQuery = firestoreQuery.where("price", ">=", filters.minPrice);
    }
    if (filters.maxPrice !== null) {
      firestoreQuery = firestoreQuery.where("price", "<=", filters.maxPrice);
    }
    // Firestore requires the first orderBy field to match the range filter field.
    firestoreQuery = firestoreQuery
      .orderBy("price", "asc")
      .orderBy("createdAt", "desc");
    return { query: firestoreQuery, orderedByPrice: true };
  }

  firestoreQuery = firestoreQuery.orderBy("createdAt", "desc");
  return { query: firestoreQuery, orderedByPrice: false };
}

export function buildQuery(
  filters: ShopFilterState,
  options?: { includePriceFilters?: boolean }
): Query<DocumentData> {
  return buildQueryWithMeta(filters, options).query;
}

async function resolveCursor(
  cursor: string | null | undefined
): Promise<ResolvedCursor | null> {
  if (!cursor || !cursor.trim()) return null;
  const token = decodeCursor(cursor);
  if (!token) return null;

  const snap = await adminDb
    .collection(PRODUCTS_COLLECTION)
    .doc(token.id)
    .get();

  return {
    snap: snap.exists ? (snap as QueryDocumentSnapshot<DocumentData>) : null,
    token,
  };
}

function applyCursorStartAfter(
  q: Query<DocumentData>,
  cursor: ResolvedCursor | null,
  orderedByPrice: boolean
): Query<DocumentData> | null {
  if (!cursor) return q;
  if (cursor.snap) {
    return q.startAfter(cursor.snap);
  }
  if (
    orderedByPrice &&
    cursor.token.price !== undefined &&
    cursor.token.createdAtMs !== undefined
  ) {
    return q.startAfter(
      cursor.token.price,
      Timestamp.fromMillis(cursor.token.createdAtMs)
    );
  }
  if (!orderedByPrice && cursor.token.createdAtMs !== undefined) {
    return q.startAfter(Timestamp.fromMillis(cursor.token.createdAtMs));
  }
  return null;
}

/**
 * Cursor-paginated scan used when text search is active, when section is "normal",
 * or when a composite index for combined filters is not yet provisioned in Firestore.
 */
async function scanWithCursorPagination(
  filters: ShopFilterState,
  pageSize: number,
  initialCursor: ResolvedCursor | null,
  baseQuery: Query<DocumentData>,
  orderedByPrice: boolean,
  offerContext?: {
    targetOffer: PublicOffer | null;
    activeOffers: PublicOffer[];
  }
): Promise<{
  products: ShopProduct[];
  nextCursor: string | null;
  hasMore: boolean;
}> {
  const matched: ShopProduct[] = [];
  const matchedDocs: QueryDocumentSnapshot<DocumentData>[] = [];
  const batchSize = Math.max(30, Math.min(60, (pageSize + 1) * 3));

  let scanCursorSnap: QueryDocumentSnapshot<DocumentData> | null =
    initialCursor?.snap ?? null;
  let useInitialTokenFallback = Boolean(initialCursor && !initialCursor.snap);
  let reachedEnd = false;

  for (let batch = 0; batch < MAX_SCAN_BATCHES; batch++) {
    let q: Query<DocumentData> | null = baseQuery.limit(batchSize);

    if (scanCursorSnap) {
      q = q.startAfter(scanCursorSnap);
    } else if (useInitialTokenFallback) {
      q = applyCursorStartAfter(q, initialCursor, orderedByPrice);
      useInitialTokenFallback = false;
      if (!q) {
        return { products: [], nextCursor: null, hasMore: false };
      }
    }

    const snapshot = await q.get();
    if (snapshot.empty) {
      reachedEnd = true;
      break;
    }

    for (const doc of snapshot.docs) {
      const product = mapDocToShopProduct(doc);
      if (matchesProductFilters(product, filters, offerContext)) {
        matched.push(product);
        matchedDocs.push(doc);
        if (matched.length > pageSize) {
          const pageItems = matched.slice(0, pageSize);
          const lastMatchedDoc = matchedDocs[pageSize - 1];
          return {
            products: pageItems,
            nextCursor: lastMatchedDoc
              ? encodeCursorFromDoc(lastMatchedDoc)
              : null,
            hasMore: true,
          };
        }
      }
    }

    scanCursorSnap = snapshot.docs[snapshot.docs.length - 1];
    if (snapshot.docs.length < batchSize) {
      reachedEnd = true;
      break;
    }
  }

  const pageItems = matched.slice(0, pageSize);
  const hasMore = !reachedEnd && pageItems.length > 0 && Boolean(scanCursorSnap);

  return {
    products: pageItems,
    nextCursor:
      hasMore && scanCursorSnap ? encodeCursorFromDoc(scanCursorSnap) : null,
    hasMore,
  };
}

async function fetchShopPage(
  filters: ShopFilterState,
  pageSize: number,
  cursor: string | null
): Promise<ShopPageResponse> {
  const cleanCursor = cursor?.trim() || "";
  const resolvedCursor = await resolveCursor(cleanCursor);

  if (cleanCursor && !resolvedCursor) {
    return {
      success: true,
      products: [],
      nextCursor: null,
      hasMore: false,
      count: 0,
      pageSize,
      fetchedAt: Date.now(),
      appliedFilters: filters,
      source: "database",
    };
  }

  const hasSearch = filters.search.length > 0;
  const hasOfferFilter = Boolean(filters.offer || filters.onSale);
  const requiresScan = hasSearch || filters.section === "normal" || hasOfferFilter;

  let offerContext:
    | { targetOffer: PublicOffer | null; activeOffers: PublicOffer[] }
    | undefined;

  if (hasOfferFilter) {
    const activeOffers = await getPublicActiveOffers().catch(() => []);
    const targetOffer = filters.offer
      ? activeOffers.find((entry) => entry.id === filters.offer) ?? null
      : null;

    if (filters.offer && !targetOffer) {
      return {
        success: true,
        products: [],
        nextCursor: null,
        hasMore: false,
        count: 0,
        pageSize,
        fetchedAt: Date.now(),
        appliedFilters: filters,
        source: "database",
      };
    }

    offerContext = { targetOffer, activeOffers };
  }

  // Search queries, offer/onSale filters, and legacy-compatible "normal" section queries
  // use cursor-based batch scanning on top of the indexed base query so Show More (8+8+) works identically.
  if (requiresScan) {
    try {
      const { query: baseQuery, orderedByPrice } = buildQueryWithMeta(filters, {
        includePriceFilters: !hasSearch,
      });
      const result = await scanWithCursorPagination(
        filters,
        pageSize,
        resolvedCursor,
        baseQuery,
        orderedByPrice,
        offerContext
      );

      return {
        success: true,
        products: result.products,
        nextCursor: result.nextCursor,
        hasMore: result.hasMore,
        count: result.products.length,
        pageSize,
        fetchedAt: Date.now(),
        appliedFilters: filters,
        source: "database",
      };
    } catch (error) {
      if (!isMissingIndexError(error)) throw error;
      const fallbackBase = adminDb
        .collection(PRODUCTS_COLLECTION)
        .orderBy("createdAt", "desc");
      const result = await scanWithCursorPagination(
        filters,
        pageSize,
        resolvedCursor,
        fallbackBase,
        false,
        offerContext
      );

      return {
        success: true,
        products: result.products,
        nextCursor: result.nextCursor,
        hasMore: result.hasMore,
        count: result.products.length,
        pageSize,
        fetchedAt: Date.now(),
        appliedFilters: filters,
        source: "database",
      };
    }
  }

  // Direct indexed cursor query for initial and filter queries
  try {
    const { query: builtQuery, orderedByPrice } = buildQueryWithMeta(filters);
    const limitedQuery = builtQuery.limit(pageSize + 1);
    const q = applyCursorStartAfter(
      limitedQuery,
      resolvedCursor,
      orderedByPrice
    );

    if (!q) {
      return {
        success: true,
        products: [],
        nextCursor: null,
        hasMore: false,
        count: 0,
        pageSize,
        fetchedAt: Date.now(),
        appliedFilters: filters,
        source: "database",
      };
    }

    const snapshot = await q.get();
    const hasMore = snapshot.docs.length > pageSize;
    const docs = hasMore ? snapshot.docs.slice(0, pageSize) : snapshot.docs;
    const products = docs.map(mapDocToShopProduct);
    const lastDoc = docs[docs.length - 1];
    const nextCursor = hasMore && lastDoc ? encodeCursorFromDoc(lastDoc) : null;

    return {
      success: true,
      products,
      nextCursor,
      hasMore,
      count: products.length,
      pageSize,
      fetchedAt: Date.now(),
      appliedFilters: filters,
      source: "database",
    };
  } catch (error) {
    // Graceful fallback if composite index (e.g. section + createdAt or method + price) is not yet built
    if (!isMissingIndexError(error)) {
      throw error;
    }

    const fallbackBase = adminDb
      .collection(PRODUCTS_COLLECTION)
      .orderBy("createdAt", "desc");
    const result = await scanWithCursorPagination(
      filters,
      pageSize,
      resolvedCursor,
      fallbackBase,
      false
    );

    return {
      success: true,
      products: result.products,
      nextCursor: result.nextCursor,
      hasMore: result.hasMore,
      count: result.products.length,
      pageSize,
      fetchedAt: Date.now(),
      appliedFilters: filters,
      source: "database",
    };
  }
}

/**
 * Cached server fetch for standalone shop landing views (15 latest products, no cursor):
 * - default `/shop`
 * - single sleeve (`full-sleeve`, `half-sleeve`, `five-sleeve`)
 * - single section (`normal`, `kids`, `imported`)
 *
 * Tagged with both the global `shop-products` tag and a granular preset tag so admin
 * mutations only invalidate affected lists. Revalidates every 8 hours (7-day expiry).
 */
async function getCachedShopPresetPage(
  presetKey: ShopPresetCacheKey
): Promise<ShopPageResponse> {
  "use cache";
  cacheLife({
    stale: 300,
    revalidate: EIGHT_HOURS_SECONDS,
    expire: SEVEN_DAYS_SECONDS,
  });
  cacheTag(SHOP_PRODUCTS_CACHE_TAG, getShopPresetCacheTag(presetKey));

  return fetchShopPage(PRESET_FILTERS_MAP[presetKey], INITIAL_PAGE_SIZE, null);
}

/**
 * Server-side initial page fetch (15 products).
 * Standalone homepage/shop landing presets (all, full-sleeve, half-sleeve, five-sleeve,
 * normal, kids, imported — with no secondary filters) are cached server-side.
 * All combined filter, price, method, search, offer, and onSale queries bypass cache
 * and read directly from Firestore.
 */
export async function getInitial(
  rawFilters?: Partial<{
    section: string | null;
    method: string | null;
    minPrice: string | number | null;
    maxPrice: string | number | null;
    search: string | null;
    sleeve: string | null;
    offer: string | null;
    onSale: string | boolean | null;
  }>
): Promise<ShopPageResponse> {
  const filters = normalizeShopFilters(rawFilters);
  const presetKey = getShopPresetCacheKey(filters);

  if (presetKey) {
    return getCachedShopPresetPage(presetKey);
  }

  await connection();
  return fetchShopPage(filters, INITIAL_PAGE_SIZE, null);
}

/**
 * Server-side cursor pagination fetch (8 products per page).
 * Never cached on the server so Show More always reads fresh cursor pages from Firestore.
 */
export async function getMore(
  rawFilters: Partial<{
    section: string | null;
    method: string | null;
    minPrice: string | number | null;
    maxPrice: string | number | null;
    search: string | null;
    sleeve: string | null;
    offer: string | null;
    onSale: string | boolean | null;
  }>,
  cursor: string
): Promise<ShopPageResponse> {
  const filters = normalizeShopFilters(rawFilters);
  const cleanCursor = cursor.trim();

  return fetchShopPage(filters, MORE_PAGE_SIZE, cleanCursor);
}

/**
 * Long-lived server-side cache for a single product lookup by Firestore document ID.
 * - Found products use `cacheLife("max")` (5m client stale, 30d revalidate, 1y expire)
 *   and are immediately invalidated on admin edit/delete via `product:${cleanId}`.
 * - Missing products use `cacheLife("minutes")` to absorb bad traffic without
 *   locking a 404 permanently.
 */
async function getCachedProductById(
  cleanId: string
): Promise<ShopProduct | null> {
  "use cache";
  cacheTag(SHOP_PRODUCTS_CACHE_TAG, `product:${cleanId}`);

  const snap = await adminDb
    .collection(PRODUCTS_COLLECTION)
    .doc(cleanId)
    .get();

  if (!snap.exists) {
    cacheLife("minutes");
    return null;
  }

  cacheLife("max");
  return mapDocToShopProduct(snap);
}

/**
 * Server-side cached single product lookup by Firestore document ID.
 * Ensures 1 to 3 product images are normalized and cached with product-level tags.
 */
export async function getProductById(
  id: string
): Promise<ShopProduct | null> {
  const cleanId = id.trim();
  if (!cleanId) return null;

  return getCachedProductById(cleanId);
}

/**
 * Server-side cached list of product IDs for static shell / build-time prerendering.
 */
export const getCachedProductIds = unstable_cache(
  async (limit = 20): Promise<string[]> => {
    try {
      const snapshot = await adminDb
        .collection(PRODUCTS_COLLECTION)
        .orderBy("createdAt", "desc")
        .limit(limit)
        .get();

      return snapshot.docs.map((doc) => doc.id);
    } catch {
      return [];
    }
  },
  ["shop-product-ids"],
  {
    revalidate: false,
    tags: ["shop-products"],
  }
);