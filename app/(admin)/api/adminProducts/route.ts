import { NextRequest, NextResponse } from "next/server";
import {
  unstable_cache,
  revalidateTag,
} from "next/cache";
import { FieldPath } from "firebase-admin/firestore";
import { adminDb, adminAuth } from "@/app/lib/firebaseAdmin";
import { deleteProductImagesFromStorage } from "@/app/lib/productStorageServer";
import {
  getShopPresetCacheTag,
  normalizeProductSection,
  normalizeSleeveFilter,
  type ProductSection,
} from "@/app/types/shop";


export interface ProductData {
  id: string;
  name: string;
  price: number;
  category?: string;
  section?: ProductSection;
  customizationMethod?: string;
  sleeveVariant?: string;
  stock?: number;
  description?: string;
  imageUrl?: string;
  createdAt: string;
  updatedAt?: string;
  [key: string]: unknown;
}

const ADMIN_PRODUCTS_CACHE_TAG = "admin-products";
const HOME_PRODUCT_CACHE="homeproducts"

const MAX_PRODUCTS = 10;
const SEARCH_MAX_RESULTS = 10;
const SEARCH_BATCH_SIZE = 10;
const SEARCH_MAX_BATCHES = 15;

/**
 * All authenticated API responses are private and not
 * stored by browsers, proxies, or shared HTTP caches.
 *
 * This does NOT disable the internal Next.js data cache.
 */
function privateJson(
  data: unknown,
  status = 200
) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "Vary": "Authorization",
    },
  });
}

/**
 * Normalize Firestore timestamp representations.
 */
function normalizeDate(val: unknown): string {
  if (!val) return new Date().toISOString();

  if (typeof val === "string") return val;

  if (typeof val === "number") {
    return new Date(val).toISOString();
  }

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
        return new Date().toISOString();
      }
    }

    const seconds = obj._seconds ?? obj.seconds;

    if (typeof seconds === "number") {
      return new Date(seconds * 1000).toISOString();
    }
  }

  return new Date().toISOString();
}

/**
 * Safely convert Firestore price values into numbers.
 */
function normalizeNumber(value: unknown): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === "string") {
    const parsed = parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}

/**
 * Safely convert Firestore stock values into numbers.
 */
function normalizeStock(value: unknown): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === "string") {
    const parsed = parseInt(value, 10);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}

/**
 * Convert a Firestore document into a serializable product.
 */
function mapProduct(
  id: string,
  data: FirebaseFirestore.DocumentData
): ProductData {
  return {
    id,
    name: (data.name || data.title || "Untitled Product").toString(),
    price: normalizeNumber(data.price),
    category: (data.category || "General").toString(),
    section: normalizeProductSection(data.section),
    customizationMethod: (data.customizationMethod || "normal").toString(),
    sleeveVariant: data.sleeveVariant ? String(data.sleeveVariant) : undefined,
    stock: normalizeStock(data.stock),
    description: (data.description || "").toString(),
    imageUrl: (data.imageUrl || data.image || "").toString(),
    createdAt: normalizeDate(
      data.createdAt ||
      data.created_at ||
      data.timestamp
    ),
    updatedAt: normalizeDate(
      data.updatedAt || data.updated_at
    ),
  };
}

/**
 * Levenshtein distance for fuzzy matching.
 */
function levenshteinDistance(
  a: string,
  b: string
): number {
  const m = a.length;
  const n = b.length;

  const dp: number[][] = Array.from(
    { length: m + 1 },
    () => Array(n + 1).fill(0)
  );

  for (let i = 0; i <= m; i++) {
    dp[i][0] = i;
  }

  for (let j = 0; j <= n; j++) {
    dp[0][j] = j;
  }

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] =
          1 +
          Math.min(
            dp[i - 1][j],
            dp[i][j - 1],
            dp[i - 1][j - 1]
          );
      }
    }
  }

  return dp[m][n];
}

/**
 * Calculate similarity between search query and product name.
 */
function computeSimilarity(
  query: string,
  target: string
): number {
  const q = query.toLowerCase().trim();
  const t = target.toLowerCase().trim();

  if (!q || !t) return 0;

  if (t === q) return 100;
  if (t.startsWith(q)) return 85;
  if (t.includes(q)) return 70;

  const targetWords = t.split(/[\s\-_,]+/);
  const queryWords = q.split(/[\s\-_,]+/);

  let score = 0;

  for (const qw of queryWords) {
    if (!qw) continue;

    for (const tw of targetWords) {
      if (tw === qw) {
        score += 50;
      } else if (tw.startsWith(qw)) {
        score += 35;
      } else if (tw.includes(qw)) {
        score += 25;
      }
    }
  }

  if (score === 0 && q.length >= 3) {
    const sample = t.slice(
      0,
      Math.min(t.length, q.length + 3)
    );

    const distance = levenshteinDistance(q, sample);

    if (distance <= 1) {
      score += 30;
    } else if (distance <= 2 && q.length >= 5) {
      score += 20;
    }
  }

  return score;
}

/**
 * CACHE LAYER
 *
 * This function is independent of the request and authentication.
 *
 * Only the Firestore product data is cached.
 *
 * Cache (unstable_cache):
 * - Revalidate: 7 days
 * - Tag: admin-products
 *
 * Cache is shared between authorized admins.
 */
async function fetchAdminProducts(): Promise<ProductData[]> {
  const collectionRef = adminDb.collection("products");

  let snapshot;

  try {
    snapshot = await collectionRef
      .orderBy("createdAt", "desc")
      .limit(MAX_PRODUCTS)
      .get();

    if (snapshot.empty) {
      snapshot = await collectionRef
        .limit(MAX_PRODUCTS)
        .get();
    }
  } catch {
    try {
      snapshot = await collectionRef
        .orderBy("created_at", "desc")
        .limit(MAX_PRODUCTS)
        .get();
    } catch {
      snapshot = await collectionRef
        .limit(MAX_PRODUCTS)
        .get();
    }
  }

  const products: ProductData[] = snapshot.docs.map(
    (doc) => mapProduct(doc.id, doc.data())
  );

  // Extra safeguard: sort by creation date.
  products.sort(
    (a, b) =>
      new Date(b.createdAt).getTime() -
      new Date(a.createdAt).getTime()
  );

  return products;
}

const getCachedAdminProducts = unstable_cache(
  fetchAdminProducts,
  ["admin-products-list"],
  {
    revalidate: 604800,
    tags: [ADMIN_PRODUCTS_CACHE_TAG],
  }
);

/**
 * Direct database search for admin products matching a name query.
 * Intentionally uncached so search results always come directly from Firestore.
 */
async function searchAdminProductsFromDb(
  searchQuery: string,
  limit: number
): Promise<{ products: ProductData[]; totalMatches: number }> {
  const collectionRef = adminDb.collection("products");
  const scoredProducts: {
    product: ProductData;
    score: number;
  }[] = [];

  let lastDoc: FirebaseFirestore.QueryDocumentSnapshot | null = null;

  for (let batch = 0; batch < SEARCH_MAX_BATCHES; batch++) {
    let query = collectionRef
      .orderBy(FieldPath.documentId())
      .limit(SEARCH_BATCH_SIZE);

    if (lastDoc) {
      query = query.startAfter(lastDoc);
    }

    const snapshot = await query.get();
    if (snapshot.empty) {
      break;
    }

    for (const doc of snapshot.docs) {
      const product = mapProduct(doc.id, doc.data());
      const nameScore = computeSimilarity(searchQuery, product.name);

      if (nameScore > 0) {
        scoredProducts.push({
          product,
          score: nameScore,
        });
      }
    }

    lastDoc = snapshot.docs[snapshot.docs.length - 1];
    if (snapshot.docs.length < SEARCH_BATCH_SIZE) {
      break;
    }
  }

  scoredProducts.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return (
      new Date(b.product.createdAt).getTime() -
      new Date(a.product.createdAt).getTime()
    );
  });

  const matchingProducts = scoredProducts
    .slice(0, limit)
    .map((item) => item.product);

  return {
    products: matchingProducts,
    totalMatches: scoredProducts.length,
  };
}

/**
 * AUTHENTICATION HELPER
 *
 * Every GET and DELETE request must independently
 * verify the Firebase token and admin custom claim.
 */
async function verifyAdmin(req: NextRequest) {
  const authHeader = req.headers.get("authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return {
      error: privateJson(
        { error: "Missing or invalid token" },
        401
      ),
    };
  }

  const token = authHeader.slice(7).trim();

  if (!token) {
    return {
      error: privateJson(
        { error: "Missing or invalid token" },
        401
      ),
    };
  }

  try {
    // true also checks whether the token was revoked
    // or the Firebase user was disabled.
    const claims = await adminAuth.verifyIdToken(token, true);

    if (claims.admin !== true) {
      return {
        error: privateJson(
          { error: "Forbidden: admin only" },
          403
        ),
      };
    }

    return { claims };
  } catch (error) {
    const code = (error as { code?: string })?.code;

    if (
      code === "auth/id-token-revoked" ||
      code === "auth/user-disabled"
    ) {
      return {
        error: privateJson(
          { error: "Session revoked or user disabled" },
          401
        ),
      };
    }

    return {
      error: privateJson(
        { error: "Invalid or expired token" },
        401
      ),
    };
  }
}

/**
 * GET /api/products
 *
 * Query parameters:
 * - limit: number (default 7, maximum 50)
 * - search: optional product name search
 */
export async function GET(req: NextRequest) {
  try {
    // 1. ALWAYS authenticate before accessing cached data.
    const auth = await verifyAdmin(req);

    if (auth.error) {
      return auth.error;
    }

    // 2. Read query parameters after authentication.
    const { searchParams } = new URL(req.url);

    const limitParam = parseInt(
      searchParams.get("limit") || "7",
      10
    );

    const searchQuery = (
      searchParams.get("search") || ""
    ).trim();

    // 3. Search mode: query Firestore directly for matching product names (never cached).
    if (searchQuery) {
      const searchLimit =
        !Number.isFinite(limitParam) || limitParam <= 0
          ? SEARCH_MAX_RESULTS
          : Math.min(limitParam, SEARCH_MAX_RESULTS);

      const { products: matchingProducts, totalMatches } =
        await searchAdminProductsFromDb(searchQuery, searchLimit);

      return privateJson({
        success: true,
        count: matchingProducts.length,
        totalMatches,
        isSearch: true,
        query: searchQuery,
        products: matchingProducts,
      });
    }

    // 4. Default mode: get latest cached products (no Firestore read on cache hit).
    const limit =
      !Number.isFinite(limitParam) || limitParam <= 0
        ? 10
        : Math.min(limitParam, MAX_PRODUCTS);

    const products = await getCachedAdminProducts();
    const matchingProducts = products.slice(0, limit);

    return privateJson({
      success: true,
      count: matchingProducts.length,
      isSearch: false,
      query: null,
      products: matchingProducts,
    });

  } catch (error: unknown) {
    console.error("GET /api/products ERROR:", error);

    return privateJson(
      {
        success: false,
        error: "Failed to fetch products from database",
      },
      500
    );
  }
}

/**
 * DELETE /api/products?id=PRODUCT_ID
 */
export async function DELETE(req: NextRequest) {
  try {
    // 1. ALWAYS authenticate the request.
    const auth = await verifyAdmin(req);

    if (auth.error) {
      return auth.error;
    }

    // 2. Get product ID.
    const productId = req.nextUrl.searchParams
      .get("id")
      ?.trim();

    if (!productId || productId.includes("/")) {
      return privateJson(
        { error: "Valid product ID is required" },
        400
      );
    }

    // 3. Get Firestore reference.
    const productRef = adminDb
      .collection("products")
      .doc(productId);

    // 4. Verify product exists.
    const productSnap = await productRef.get();

    if (!productSnap.exists) {
      return privateJson(
        { error: "Product not found" },
        404
      );
    }

    const existingData = productSnap.data() ?? {};

    // 5. Delete from Firestore.
    await productRef.delete();

    // 6. Invalidate cached product data.
    //
    // expire: 0 means the next request must fetch fresh data.
    // This avoids showing a deleted product from stale cache.
    revalidateTag(ADMIN_PRODUCTS_CACHE_TAG, {
      expire: 0,
    });

    // Expire single product immediately so a deleted item is not served stale.
    revalidateTag(`product:${productId}`, {
      expire: 0,
    });
    revalidateTag(HOME_PRODUCT_CACHE, "max");

    // Invalidate only affected shop preset caches while keeping unrelated views warm.
    const deletedSection = normalizeProductSection(existingData.section);
    const deletedSleeve = normalizeSleeveFilter(existingData.sleeveVariant);
    revalidateTag(getShopPresetCacheTag("all"), "max");
    revalidateTag(getShopPresetCacheTag(`section:${deletedSection}`), "max");
    if (deletedSleeve !== "all") {
      revalidateTag(getShopPresetCacheTag(`sleeve:${deletedSleeve}`), "max");
    }

    // 7. Delete product images from Firebase Cloud Storage.
    await deleteProductImagesFromStorage({
      storagePaths: existingData.imageStoragePaths,
      imageUrls: [
        ...(Array.isArray(existingData.images) ? existingData.images : []),
        ...(typeof existingData.imageUrl === "string"
          ? [existingData.imageUrl]
          : []),
      ],
    });

    // 8. Return success.
    return privateJson({
      success: true,
      message: "Product deleted successfully",
      productId,
    });

  } catch (error: unknown) {
    console.error("DELETE /api/products ERROR:", error);

    const code = (error as { code?: string })?.code;

    if (
      code === "auth/id-token-expired" ||
      code === "auth/id-token-revoked" ||
      code === "auth/user-disabled"
    ) {
      return privateJson(
        { error: "Session expired or revoked. Please login again." },
        401
      );
    }

    return privateJson(
      { error: "Failed to delete product" },
      500
    );
  }
}