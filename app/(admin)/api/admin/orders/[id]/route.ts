import { NextRequest } from "next/server";
import { privateAdminJson, verifyAdminRequest } from "@/app/lib/adminAuthServer";
import {
  findAdminOrderById,
  updateAdminOrderAction,
  type AdminOrderAction,
} from "@/app/lib/adminOrdersServer";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

/**
 * GET /api/admin/orders/[id]
 * Fetches a single order document by ID (requires Firebase admin claim).
 */
export async function GET(req: NextRequest, context: RouteContext) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const { id } = await context.params;
    const cleanId = decodeURIComponent(id || "").trim();

    if (!cleanId || cleanId.includes("/")) {
      return privateAdminJson(
        { success: false, error: "Valid order ID is required." },
        400
      );
    }

    const order = await findAdminOrderById(cleanId);
    if (!order) {
      return privateAdminJson(
        { success: false, error: "Order not found." },
        404
      );
    }

    return privateAdminJson({
      success: true,
      order,
    });
  } catch (error) {
    console.error("GET_ADMIN_ORDER_DETAIL_ERROR:", error);
    return privateAdminJson(
      { success: false, error: "Failed to fetch order details." },
      500
    );
  }
}

/**
 * PATCH /api/admin/orders/[id]
 * Marks an order as `shipped` or `rejected` (requires Firebase admin claim).
 */
export async function PATCH(req: NextRequest, context: RouteContext) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const { id } = await context.params;
    const cleanId = decodeURIComponent(id || "").trim();

    if (!cleanId || cleanId.includes("/")) {
      return privateAdminJson(
        { success: false, error: "Valid order ID is required." },
        400
      );
    }

    const body = (await req.json().catch(() => null)) as {
      action?: unknown;
      note?: unknown;
    } | null;

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return privateAdminJson(
        { success: false, error: "Invalid request payload." },
        400
      );
    }

    const action: AdminOrderAction | null =
      body.action === "ship" || body.action === "reject" ? body.action : null;

    if (!action) {
      return privateAdminJson(
        {
          success: false,
          error: 'Invalid action. Expected "ship" or "reject".',
        },
        400
      );
    }

    const note = typeof body.note === "string" ? body.note : undefined;

    const result = await updateAdminOrderAction({
      orderId: cleanId,
      action,
      note,
      adminUid: auth.uid,
    });

    if (!result.ok) {
      return privateAdminJson(
        { success: false, error: result.error },
        result.status
      );
    }

    return privateAdminJson({
      success: true,
      message: result.message,
      order: result.order,
    });
  } catch (error) {
    console.error("PATCH_ADMIN_ORDER_ERROR:", error);
    return privateAdminJson(
      { success: false, error: "Failed to update order status." },
      500
    );
  }
}
