import { NextRequest, NextResponse } from "next/server";
import { getInitial, getMore } from "@/app/lib/shopProductsServer";
import {
  DEFAULT_SHOP_FILTERS,
  isCacheableShopFilters,
  normalizeShopFilters,
} from "@/app/types/shop";

const EIGHT_HOURS_SECONDS = 8 * 60 * 60;

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;

  const rawFilters = {
    section: searchParams.get("section"),
    method: searchParams.get("method"),
    minPrice: searchParams.get("minPrice"),
    maxPrice: searchParams.get("maxPrice"),
    search: searchParams.get("search"),
    sleeve: searchParams.get("sleeve"),
    offer: searchParams.get("offer"),
    onSale: searchParams.get("onSale"),
  };

  const normalizedFilters = normalizeShopFilters(rawFilters);
  const cursor = searchParams.get("cursor")?.trim() || "";
  const isCacheablePreset = !cursor && isCacheableShopFilters(normalizedFilters);

  try {
    const data = cursor
      ? await getMore(normalizedFilters, cursor)
      : await getInitial(normalizedFilters);

    return NextResponse.json(data, {
      status: 200,
      headers: {
        "Cache-Control": isCacheablePreset
          ? `public, s-maxage=${EIGHT_HOURS_SECONDS}, stale-while-revalidate=600`
          : "no-store, no-cache, must-revalidate, max-age=0",
      },
    });
  } catch (error) {
    console.error("SHOP_API_GET_ERROR:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to load collection products.",
        products: [],
        nextCursor: null,
        hasMore: false,
        count: 0,
        pageSize: 0,
        fetchedAt: Date.now(),
        appliedFilters: DEFAULT_SHOP_FILTERS,
        source: "database",
      },
      { status: 500 }
    );
  }
}
