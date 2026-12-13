import "server-only";

import { unstable_cache } from "next/cache";
import type {
  DocumentData,
  DocumentSnapshot,
  Query,
  QueryDocumentSnapshot,
} from "firebase-admin/firestore";
import { adminDb } from "@/app/lib/firebaseAdmin";
import {
  INITIAL_PAGE_SIZE,
  MORE_PAGE_SIZE,
  formatCustomizationMethod,
  formatProductSection,
  normalizeProductSection,
  normalizeShopFilters,
  type ShopFilterState,
  type ShopPageResponse,
  type ShopProduct,
} from "@/app/types/shop";

const PRODUCTS_COLLECTION = "products";
const SEARCH_SCAN_BATCH_SIZE = 50;
const MAX_SCAN_BATCHES = 20;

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
  filters: ShopFilterState
): boolean {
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

/**
 * Server-side Firestore query builder for the shop collection.
 * Applies customization method, sleeve variant, price range, and sort order.
 */
export function buildQuery(
  filters: ShopFilterState,
  options?: { includePriceFilters?: boolean }
): Query<DocumentData> {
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
  } else {
    firestoreQuery = firestoreQuery.orderBy("createdAt", "desc");
  }

  return firestoreQuery;
}

async function resolveCursorSnapshot(
  cursor: string | null | undefined
): Promise<QueryDocumentSnapshot<DocumentData> | null> {
  if (!cursor || !cursor.trim()) return null;
  const snap = await adminDb
    .collection(PRODUCTS_COLLECTION)
    .doc(cursor.trim())
    .get();
  return snap.exists ? (snap as QueryDocumentSnapshot<DocumentData>) : null;
}

/**
 * Cursor-paginated scan used when text search is active or when a composite
 * index for combined filters is not yet provisioned in Firestore.
 */
async function scanWithCursorPagination(
  filters: ShopFilterState,
  pageSize: number,
  cursorSnap: QueryDocumentSnapshot<DocumentData> | null,
  baseQuery: Query<DocumentData>
): Promise<{
  products: ShopProduct[];
  nextCursor: string | null;
  hasMore: boolean;
}> {
  const matched: ShopProduct[] = [];
  let scanCursor = cursorSnap;
  let reachedEnd = false;

  for (let batch = 0; batch < MAX_SCAN_BATCHES; batch++) {
    let q = baseQuery.limit(SEARCH_SCAN_BATCH_SIZE);
    if (scanCursor) {
      q = q.startAfter(scanCursor);
    }

    const snapshot = await q.get();
    if (snapshot.empty) {
      reachedEnd = true;
      break;
    }

    for (const doc of snapshot.docs) {
      const product = mapDocToShopProduct(doc);
      if (matchesProductFilters(product, filters)) {
        matched.push(product);
        if (matched.length > pageSize) {
          const pageItems = matched.slice(0, pageSize);
          return {
            products: pageItems,
            nextCursor: pageItems[pageItems.length - 1]?.id ?? null,
            hasMore: true,
          };
        }
      }
    }

    scanCursor = snapshot.docs[snapshot.docs.length - 1];
    if (snapshot.docs.length < SEARCH_SCAN_BATCH_SIZE) {
      reachedEnd = true;
      break;
    }
  }

  const pageItems = matched.slice(0, pageSize);
  const hasMore = !reachedEnd && pageItems.length > 0 && Boolean(scanCursor);

  return {
    products: pageItems,
    nextCursor: hasMore ? (scanCursor?.id ?? null) : null,
    hasMore,
  };
}

async function fetchShopPage(
  filters: ShopFilterState,
  pageSize: number,
  cursor: string | null
): Promise<ShopPageResponse> {
  const cleanCursor = cursor?.trim() || "";
  const cursorSnap = await resolveCursorSnapshot(cleanCursor);

  if (cleanCursor && !cursorSnap) {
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
  const requiresScan = hasSearch || filters.section === "normal";

  // Search queries and legacy-compatible "normal" section queries use cursor-based
  // batch scanning on top of the indexed base query so Show More (8+8+) works identically.
  if (requiresScan) {
    try {
      const baseQuery = buildQuery(filters, { includePriceFilters: !hasSearch });
      const result = await scanWithCursorPagination(
        filters,
        pageSize,
        cursorSnap,
        baseQuery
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
        cursorSnap,
        fallbackBase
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
    let q = buildQuery(filters).limit(pageSize + 1);
    if (cursorSnap) {
      q = q.startAfter(cursorSnap);
    }

    const snapshot = await q.get();
    const hasMore = snapshot.docs.length > pageSize;
    const docs = hasMore ? snapshot.docs.slice(0, pageSize) : snapshot.docs;
    const products = docs.map(mapDocToShopProduct);
    const nextCursor = hasMore ? products[products.length - 1]?.id ?? null : null;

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
    // Graceful fallback if composite index (e.g. customizationMethod + price) is not yet built
    if (!isMissingIndexError(error)) {
      throw error;
    }

    const fallbackBase = adminDb
      .collection(PRODUCTS_COLLECTION)
      .orderBy("createdAt", "desc");
    const result = await scanWithCursorPagination(
      filters,
      pageSize,
      cursorSnap,
      fallbackBase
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
 * Server-side initial page fetch (15 products).
 * Caches shop product and filter queries by normalized filter arguments,
 * while search queries bypass cache and read directly from Firestore.
 */
export async function getInitial(
  rawFilters?: Partial<{
    section: string | null;
    method: string | null;
    minPrice: string | number | null;
    maxPrice: string | number | null;
    search: string | null;
    sleeve: string | null;
  }>
): Promise<ShopPageResponse> {
  const filters = normalizeShopFilters(rawFilters);

  if (filters.search.length > 0) {
    return fetchShopPage(filters, INITIAL_PAGE_SIZE, null);
  }

  const cached = unstable_cache(
    async () => fetchShopPage(filters, INITIAL_PAGE_SIZE, null),
    ["shop-initial", JSON.stringify(filters)],
    {
      revalidate: 8 * 60 * 60,   //revalidate after 8 hours
      tags: [
        "shop-products",
        `shop:section:${filters.section}`,
        `shop:method:${filters.method}`,
        `shop:sleeve:${filters.sleeve}`,
        `shop:price:${filters.minPrice ?? "0"}-${filters.maxPrice ?? "max"}`,
      ],
    }
  );

  return cached();
}

/**
 * Server-side cursor pagination fetch (8 products per page).
 * Works identically for initial, filtered, and searched product streams,
 * bypassing server cache when a search query is active.
 */
export async function getMore(
  rawFilters: Partial<{
    section: string | null;
    method: string | null;
    minPrice: string | number | null;
    maxPrice: string | number | null;
    search: string | null;
    sleeve: string | null;
  }>,
  cursor: string
): Promise<ShopPageResponse> {
  const filters = normalizeShopFilters(rawFilters);
  const cleanCursor = cursor.trim();

  if (filters.search.length > 0) {
    return fetchShopPage(filters, MORE_PAGE_SIZE, cleanCursor);
  }

  const cached = unstable_cache(
    async () => fetchShopPage(filters, MORE_PAGE_SIZE, cleanCursor),
    ["shop-more", JSON.stringify(filters), cleanCursor],
    {
      revalidate: 8 * 60 * 60,   //revalidate after 8 hours,
      tags: [
        "shop-products",
        `shop:section:${filters.section}`,
        `shop:method:${filters.method}`,
        `shop:sleeve:${filters.sleeve}`,
        `shop:cursor:${cleanCursor}`,
      ],
    }
  );

  return cached();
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

  const cached = unstable_cache(
    async (): Promise<ShopProduct | null> => {
      const snap = await adminDb
        .collection(PRODUCTS_COLLECTION)
        .doc(cleanId)
        .get();

      if (!snap.exists) {
        return null;
      }

      return mapDocToShopProduct(snap);
    },
    ["shop-product", cleanId],
    {
      revalidate: false,
      tags: ["shop-products", `product:${cleanId}`],
    }
  );

  return cached();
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