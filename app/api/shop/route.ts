import { NextRequest, NextResponse } from "next/server";
import { getInitial, getMore } from "@/app/lib/shopProductsServer";
import { DEFAULT_SHOP_FILTERS } from "@/app/types/shop";

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;

  const rawFilters = {
    section: searchParams.get("section"),
    method: searchParams.get("method"),
    minPrice: searchParams.get("minPrice"),
    maxPrice: searchParams.get("maxPrice"),
    search: searchParams.get("search"),
    sleeve: searchParams.get("sleeve"),
  };

  const cursor = searchParams.get("cursor")?.trim() || "";
  const hasSearch = Boolean(rawFilters.search?.trim());

  try {
    const data = cursor
      ? await getMore(rawFilters, cursor)
      : await getInitial(rawFilters);

    return NextResponse.json(data, {
      status: 200,
      headers: {
        "Cache-Control": hasSearch
          ? "no-store, no-cache, must-revalidate, max-age=0"
          : "public, s-maxage=60, stale-while-revalidate=300",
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
