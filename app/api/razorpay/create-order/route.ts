import { NextRequest, NextResponse } from "next/server";
import {
  createPendingRazorpayOrder,
  validateIndiaCustomerPayload,
  verifyOptionalCheckoutUser,
} from "@/app/lib/ordersServer";
import type { CheckoutMode, CreateRazorpayOrderResponse } from "@/app/types/order";

function privateJson(data: CreateRazorpayOrderResponse, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      Vary: "Authorization",
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    let user = null;
    try {
      user = await verifyOptionalCheckoutUser(req);
    } catch {
      return privateJson(
        {
          success: false,
          error: "Invalid or expired authentication session. Please sign in again.",
        },
        401
      );
    }

    const body = (await req.json().catch(() => null)) as
      | {
          mode?: unknown;
          customer?: unknown;
          items?: unknown;
          buyNow?: unknown;
          couponCode?: unknown;
        }
      | null;

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return privateJson(
        { success: false, error: "Invalid request payload." },
        400
      );
    }

    const mode: CheckoutMode | null =
      body.mode === "buy-now" || body.mode === "cart" ? body.mode : null;

    if (!mode) {
      return privateJson(
        { success: false, error: "Invalid checkout mode." },
        400
      );
    }
   
    const customerValidation = validateIndiaCustomerPayload(
      body.customer,
      user?.email ?? null
    );
    if (!customerValidation.ok) {
      return privateJson(
        { success: false, error: customerValidation.error },
        400
      );
    }

    const result = await createPendingRazorpayOrder({
      mode,
      user,
      customer: customerValidation.customer,
      rawItems: body.items,
      rawBuyNow: body.buyNow,
      rawCouponCode: body.couponCode,
    });

    if (!result.ok) {
      return privateJson(
        { success: false, error: result.error },
        result.status
      );
    }

    const { order, keyId } = result;

    return privateJson({
      success: true,
      keyId,
      razorpayOrderId: order.razorpayOrderId,
      orderNumber: order.orderNumber,
      amountPaise: order.amountPaise,
      currency: order.currency,
      originalSubtotal: order.originalSubtotal,
      itemDiscountTotal: order.itemDiscountTotal,
      orderDiscountAmount: order.orderDiscountAmount,
      discountAmount: order.discountAmount,
      couponCode: order.couponCode ?? null,
      appliedOffers: order.appliedOffers ?? [],
      subtotal: order.subtotal,
      shippingFee: order.shippingFee,
      totalAmount: order.totalAmount,
      totalQuantity: order.totalQuantity,
      customer: {
        name: order.customer.name,
        whatsapp: order.customer.whatsappE164 || order.customer.whatsapp,
        phone: order.customer.phoneE164 || order.customer.phone || null,
        email: order.customer.email ?? null,
      },
    });
  } catch (error) {
    console.error("RAZORPAY_CREATE_ORDER_ERROR:", error);
    return privateJson(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Unable to initialize Razorpay payment.",
      },
      500
    );
  }
}
