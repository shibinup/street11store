import { NextRequest } from "next/server";
import { privateAdminJson, verifyAdminRequest } from "@/app/lib/adminAuthServer";
import {
  findAdminOrderById,
  listUnprocessedAdminOrders,
} from "@/app/lib/adminOrdersServer";

/**
 * GET /api/admin/orders
 *
 * - Default mode (no `orderId`): returns only unprocessed orders
 *   (fulfillmentStatus in ["confirmed", "processing"], not shipped or rejected)
 *   to avoid unnecessary Firestore reads.
 * - Search mode (`?orderId=...`): fetches ONLY the single matching document
 *   from Firestore (by razorpayOrderId doc ID or exact orderNumber).
 */
export async function GET(req: NextRequest) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const { searchParams } = new URL(req.url);
    const rawOrderId = (
      searchParams.get("orderId") ??
      searchParams.get("search") ??
      ""
    ).trim();

    if (rawOrderId) {
      const matched = await findAdminOrderById(rawOrderId);
      const orders = matched ? [matched] : [];
      return privateAdminJson({
        success: true,
        isSearch: true,
        query: rawOrderId,
        count: orders.length,
        orders,
      });
    }

    const limitParam = Number.parseInt(searchParams.get("limit") || "50", 10);
    const orders = await listUnprocessedAdminOrders(limitParam);

    return privateAdminJson({
      success: true,
      isSearch: false,
      query: null,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("GET_ADMIN_ORDERS_ERROR:", error);
    return privateAdminJson(
      {
        success: false,
        error: "Failed to fetch orders from database.",
      },
      500
    );
  }
}
