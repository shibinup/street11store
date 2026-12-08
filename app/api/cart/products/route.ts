import { NextRequest, NextResponse } from "next/server";
import { getProductsMapByIds } from "@/app/lib/cartServer";
import { MAX_CART_UNIQUE_ITEMS, sanitizeProductId } from "@/app/types/cart";

/**
 * GET /api/cart/products?ids=id1,id2,...
 * Batch-resolves product details for guest localStorage carts (or missing client cache entries)
 * using Next.js `unstable_cache` per product to eliminate unnecessary Firestore reads.
 */
export async function GET(req: NextRequest) {
  try {
    const rawIds = req.nextUrl.searchParams.get("ids") ?? "";
    const parsedIds = rawIds
      .split(",")
      .map((part) => sanitizeProductId(part))
      .filter((id): id is string => Boolean(id));

    const uniqueSortedIds = Array.from(new Set(parsedIds))
      .sort()
      .slice(0, MAX_CART_UNIQUE_ITEMS);

    if (uniqueSortedIds.length === 0) {
      return NextResponse.json(
        { success: true, products: {} },
        {
          status: 200,
          headers: {
            "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
          },
        }
      );
    }

    const products = await getProductsMapByIds(uniqueSortedIds);

    return NextResponse.json(
      {
        success: true,
        products,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch (error) {
    console.error("CART_PRODUCTS_GET_ERROR:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to load cart product details.",
        products: {},
      },
      { status: 500 }
    );
  }
}
