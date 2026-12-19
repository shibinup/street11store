import { NextResponse } from "next/server";
import { getPublicActiveOffers } from "@/app/lib/offersServer";

/**
 * GET /api/offers
 * Returns currently active public offers (cached for 5 min + invalidated immediately on admin edits).
 */
export async function GET() {
  try {
    const offers = await getPublicActiveOffers();

    return NextResponse.json(
      {
        success: true,
        count: offers.length,
        offers,
        fetchedAt: Date.now(),
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60",
        },
      }
    );
  } catch (error) {
    console.error("PUBLIC_OFFERS_GET_ERROR:", error);
    return NextResponse.json(
      {
        success: false,
        count: 0,
        offers: [],
        error: "Failed to load active offers.",
      },
      { status: 500 }
    );
  }
}
