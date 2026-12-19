import { NextRequest, NextResponse } from "next/server";
import { markOrderAsPaidAndFulfill } from "@/app/lib/ordersServer";
import {
  captureRazorpayPayment,
  fetchRazorpayPayment,
  verifyRazorpayPaymentSignature,
} from "@/app/lib/razorpayServer";
import { parsePhoneNumber, type VerifyRazorpayPaymentResponse } from "@/app/types/order";

function privateJson(data: VerifyRazorpayPaymentResponse, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
    },
  });
}

const ORDER_ID_RE = /^order_[a-zA-Z0-9]+$/;
const PAYMENT_ID_RE = /^pay_[a-zA-Z0-9]+$/;
const SIGNATURE_RE = /^[0-9a-fA-F]{64}$/;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as
      | {
          razorpay_order_id?: unknown;
          razorpay_payment_id?: unknown;
          razorpay_signature?: unknown;
          phone?: unknown;
          customer?: unknown;
        }
      | null;

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return privateJson(
        { success: false, error: "Invalid verification payload." },
        400
      );
    }

    const razorpayOrderId =
      typeof body.razorpay_order_id === "string"
        ? body.razorpay_order_id.trim()
        : "";
    const razorpayPaymentId =
      typeof body.razorpay_payment_id === "string"
        ? body.razorpay_payment_id.trim()
        : "";
    const razorpaySignature =
      typeof body.razorpay_signature === "string"
        ? body.razorpay_signature.trim()
        : "";

    const rawPhone =
      body.phone !== undefined
        ? body.phone
        : body.customer &&
            typeof body.customer === "object" &&
            !Array.isArray(body.customer)
          ? (body.customer as Record<string, unknown>).phone
          : undefined;
    const phoneValidation = parsePhoneNumber(rawPhone, {
      required: false,
      label: "phone number",
    });
    if (!phoneValidation.ok) {
      return privateJson(
        { success: false, error: phoneValidation.error },
        400
      );
    }

    if (
      !ORDER_ID_RE.test(razorpayOrderId) ||
      !PAYMENT_ID_RE.test(razorpayPaymentId) ||
      !SIGNATURE_RE.test(razorpaySignature)
    ) {
      return privateJson(
        { success: false, error: "Invalid Razorpay payment verification parameters." },
        400
      );
    }

    // 1. Constant-time HMAC-SHA256 signature verification
    const signatureValid = verifyRazorpayPaymentSignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    if (!signatureValid) {
      return privateJson(
        { success: false, error: "Payment signature verification failed." },
        400
      );
    }

    // 2. Defense-in-depth: confirm payment status & order linkage directly from Razorpay API
    let payment = await fetchRazorpayPayment(razorpayPaymentId);

    if (payment.order_id !== razorpayOrderId) {
      return privateJson(
        { success: false, error: "Payment does not match the expected order." },
        400
      );
    }

    if (payment.status === "authorized") {
      payment = await captureRazorpayPayment(
        razorpayPaymentId,
        payment.amount,
        "INR"
      );
    }

    if (payment.status !== "captured") {
      return privateJson(
        {
          success: false,
          error: `Payment is not captured (current status: ${payment.status}).`,
        },
        400
      );
    }

    // 3. Atomically update order status -> paid and clear cart if cart mode
    const fulfillment = await markOrderAsPaidAndFulfill({
      razorpayOrderId,
      razorpayPaymentId,
      verifiedAmountPaise: payment.amount,
      verifiedCurrency: payment.currency,
      paymentMethod: payment.method ?? null,
      phone: phoneValidation.value,
      phoneE164: phoneValidation.e164,
      razorpayContact: payment.contact ?? null,
      source: "verify_endpoint",
    });

    if (!fulfillment.found || !fulfillment.order) {
      return privateJson(
        { success: false, error: "Order record not found." },
        404
      );
    }

    const { order } = fulfillment;

    return privateJson({
      success: true,
      orderId: order.razorpayOrderId,
      orderNumber: order.orderNumber,
      razorpayPaymentId,
      status: order.status,
      mode: order.mode,
      clearClientCart: order.mode === "cart",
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
      items: order.items,
      customer: {
        name: order.customer.name,
        whatsapp: order.customer.whatsappE164 || order.customer.whatsapp,
        phone: order.customer.phoneE164 || order.customer.phone || null,
        email: order.customer.email ?? null,
      },
    });
  } catch (error) {
    console.error("RAZORPAY_VERIFY_ERROR:", error);
    return privateJson(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Payment verification failed.",
      },
      500
    );
  }
}
