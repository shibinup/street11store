import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { adminDb,adminAuth } from "@/app/lib/firebaseAdmin";

export interface ProductData {
  id: string;
  name: string;
  price: number;
  category?: string;
  stock?: number;
  description?: string;
  imageUrl?: string;
  createdAt: string;
  updatedAt?: string;
  [key: string]: unknown;
}

/**
 * Normalizes different Firestore timestamp representations to an ISO date string
 */
function normalizeDate(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === "string") return val;
  if (typeof val === "number") return new Date(val).toISOString();
  if (typeof val === "object" && val !== null) {
    const obj = val as { toDate?: () => Date; _seconds?: number; seconds?: number };
    if (typeof obj.toDate === "function") {
      try {
        return obj.toDate().toISOString();
      } catch {
        return new Date().toISOString();
      }
    }
    const secs = obj._seconds ?? obj.seconds;
    if (typeof secs === "number") {
      return new Date(secs * 1000).toISOString();
    }
  }
  return new Date().toISOString();
}

/**
 * Calculates string edit distance (Levenshtein) for fuzzy/similar name matching
 */
function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }
  return dp[m][n];
}

/**
 * Computes a similarity score between a search query and a target string
 * Higher score = more relevant match
 */
function computeSimilarity(query: string, target: string): number {
  const q = query.toLowerCase().trim();
  const t = target.toLowerCase().trim();

  if (!q || !t) return 0;
  if (t === q) return 100; // Exact match
  if (t.startsWith(q)) return 85; // Starts with query
  if (t.includes(q)) return 70; // Substring match

  // Token / word matching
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
    const sample = t.slice(0, Math.min(t.length, q.length + 3));
    const dist = levenshteinDistance(q, sample);
    if (dist <= 1 && q.length >= 3) score += 30;
    else if (dist <= 2 && q.length >= 5) score += 20;
  }

  return score;
}

/**
 * GET /api/products
 * Query Params:
 *  - limit: number (default: 10)
 *  - search: string (optional - searches by name similarity)
 */
export async function GET(req: NextRequest) {
  try {

  const authHeader = req.headers.get("authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Missing or invalid token" }, { status: 401 });
  }
  //Extract the raw token string by removing "Bearer "
  const token = authHeader.split(" ")[1];

  // 2. Verify token
  let claims;
  try {
    claims = await adminAuth.verifyIdToken(token);
  } catch (error) {
    return NextResponse.json({ error: "Invalid or expired token" }, { status: 401 });
  }

  // 3. Check admin custom claim
  if (claims.admin !== true) {
    return NextResponse.json({ error: "Forbidden: admin only" }, { status: 403 });
  }

    const { searchParams } = new URL(req.url);
    const limitParam = parseInt(searchParams.get("limit") || "7", 10);
    const limit = isNaN(limitParam) || limitParam <= 0 ? 10 : Math.min(limitParam, 50);
    const searchQuery = (searchParams.get("search") || "").trim();

    const collectionRef = adminDb.collection("products");

    // Case 1: Search mode - Search products with similar name
    if (searchQuery) {
      let snapshot;
      try {
        snapshot = await collectionRef.orderBy("createdAt", "desc").limit(10).get();
      } catch {
        snapshot = await collectionRef.limit(10).get();
      }

      const scoredProducts: { product: ProductData; score: number }[] = [];

      for (const doc of snapshot.docs) {
        const data = doc.data();
        const name = (data.name || data.title || "").toString();
        const description = (data.description || "").toString();
        const category = (data.category || "").toString();

        // Calculate relevance score: primarily on name, secondarily on category/description
        const nameScore = computeSimilarity(searchQuery, name);
    

        const totalScore = nameScore

        if (totalScore > 0) {
          const product: ProductData = {
            id: doc.id,
            name: name || "Untitled Product",
            price: typeof data.price === "number" ? data.price : parseFloat(data.price) || 0,
            category: category || "General",
            stock: typeof data.stock === "number" ? data.stock : parseInt(data.stock, 10) || 0,
            description,
            imageUrl: data.imageUrl || data.image || "",
            createdAt: normalizeDate(data.createdAt || data.created_at || data.timestamp),
            updatedAt: normalizeDate(data.updatedAt || data.updated_at),
          };
          scoredProducts.push({ product, score: totalScore });
        }
      }

      // Sort by relevance score descending
      scoredProducts.sort((a, b) => b.score - a.score);

      const matchingProducts = scoredProducts.slice(0, limit).map((item) => item.product);

      return NextResponse.json({
        success: true,
        count: matchingProducts.length,
        totalMatches: scoredProducts.length,
        isSearch: true,
        query: searchQuery,
        products: matchingProducts,
      });
    }

    // Case 2: Default mode - Fetch only 10 latest added products
    let snapshot;
    try {
      // Attempt to order by createdAt descending
      snapshot = await collectionRef.orderBy("createdAt", "desc").limit(limit).get();
      if (snapshot.empty) {
        // Fallback check if createdAt field name varies
        snapshot = await collectionRef.limit(limit).get();
      }
    } catch {
      // Fallback if index does not exist yet on createdAt
      try {
        snapshot = await collectionRef.orderBy("created_at", "desc").limit(limit).get();
      } catch {
        snapshot = await collectionRef.limit(limit).get();
      }
    }

    const products: ProductData[] = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        name: (data.name || data.title || "Untitled Product").toString(),
        price: typeof data.price === "number" ? data.price : parseFloat(data.price) || 0,
        category: (data.category || "General").toString(),
        stock: typeof data.stock === "number" ? data.stock : parseInt(data.stock, 10) || 0,
        description: (data.description || "").toString(),
        imageUrl: data.imageUrl || data.image || "",
        createdAt: normalizeDate(data.createdAt || data.created_at || data.timestamp),
        updatedAt: normalizeDate(data.updatedAt || data.updated_at),
      };
    });

    // In-memory sort by date descending as an extra safeguard
    products.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return NextResponse.json({
      success: true,
      count: products.length,
      isSearch: false,
      query: null,
      products: products.slice(0, limit),
    });
  } catch (error: unknown) {
    const err = error as Error;
    console.error("Error in GET /api/products:", err);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch products from database",
        details: err?.message,
      },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    // 1. Verify Firebase authentication token
    const authHeader = req.headers.get("authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Unauthorized: Missing authentication token" },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);

    const decodedToken = await adminAuth.verifyIdToken(token);

    // 2. Verify admin privileges
    if (decodedToken.admin !== true) {
      return NextResponse.json(
        { error: "Forbidden: Admin access required" },
        { status: 403 }
      );
    }

    // 3. Get product ID from query parameters
    const productId = req.nextUrl.searchParams.get("id");

    if (!productId || !productId.trim()) {
      return NextResponse.json(
        { error: "Product ID is required" },
        { status: 400 }
      );
    }

    // 4. Get Firestore product reference
    const productRef = adminDb
      .collection("products")
      .doc(productId);

    // 5. Check whether product exists
    const productSnap = await productRef.get();

    if (!productSnap.exists) {
      return NextResponse.json(
        { error: "Product not found" },
        { status: 404 }
      );
    }

    // 6. Delete product from Firestore
    await productRef.delete();

    revalidateTag("shop-products", "max");
    revalidateTag(`product:${productId}`, "max");

    // 7. Return success response
    return NextResponse.json(
      {
        success: true,
        message: "Product deleted successfully",
        productId,
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("DELETE PRODUCT ERROR:", error);

    // Invalid or expired Firebase token
    if (
      error instanceof Error &&
      (error as { code?: string }).code ===
        "auth/id-token-expired"
    ) {
      return NextResponse.json(
        { error: "Session expired. Please login again." },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { error: "Failed to delete product" },
      { status: 500 }
    );
  }
}