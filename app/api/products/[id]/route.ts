import { NextRequest, NextResponse } from "next/server";
import { getProductById } from "@/app/lib/shopProductsServer";

interface ProductRouteContext {
  params: Promise<{
    id: string;
  }>;
}

const ONE_DAY_SECONDS = 24 * 60 * 60;
const SEVEN_DAYS_SECONDS = 7 * 24 * 60 * 60;

export async function GET(
  _req: NextRequest,
  context: ProductRouteContext
) {
  try {
    const { id } = await context.params;
    const cleanId = decodeURIComponent(id || "").trim();

    if (!cleanId || cleanId === "__placeholder__") {
      return NextResponse.json(
        {
          success: false,
          message: "Product ID is required.",
          product: null,
        },
        { status: 400 }
      );
    }

    const product = await getProductById(cleanId);

    if (!product) {
      return NextResponse.json(
        {
          success: false,
          message: "Product not found.",
          product: null,
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        product,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": `public, s-maxage=${ONE_DAY_SECONDS}, stale-while-revalidate=${SEVEN_DAYS_SECONDS}`,
        },
      }
    );
  } catch (error) {
    console.error("PRODUCT_DETAIL_API_GET_ERROR:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch product details.",
        product: null,
      },
      { status: 500 }
    );
  }
}
