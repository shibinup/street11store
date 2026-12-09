import { NextRequest, NextResponse } from "next/server";
import {
  markOrderAsFailed,
  markOrderAsPaidAndFulfill,
} from "@/app/lib/ordersServer";
import { verifyRazorpayWebhookSignature } from "@/app/lib/razorpayServer";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string | null;
        amount?: number;
        currency?: string;
        status?: string;
        method?: string;
        contact?: string | null;
        error_description?: string | null;
        error_reason?: string | null;
      };
    };
    order?: {
      entity?: {
        id?: string;
        amount?: number;
        amount_paid?: number;
        currency?: string;
        status?: string;
      };
    };
  };
}

export async function POST(req: NextRequest) {
  try {
    // 1. Read exact raw text body before parsing JSON for HMAC verification
    const rawBody = await req.text();
    const signatureHeader = req.headers.get("x-razorpay-signature");

    let isSignatureValid = false;
    try {
      isSignatureValid = verifyRazorpayWebhookSignature(
        rawBody,
        signatureHeader
      );
    } catch (configError) {
      console.error("RAZORPAY_WEBHOOK_CONFIG_ERROR:", configError);
      return NextResponse.json(
        { received: false, error: "Webhook secret is not configured." },
        { status: 500 }
      );
    }

    if (!isSignatureValid) {
      return NextResponse.json(
        { received: false, error: "Invalid webhook signature." },
        { status: 401 }
      );
    }

    let eventBody: RazorpayWebhookPayload;
    try {
      eventBody = JSON.parse(rawBody) as RazorpayWebhookPayload;
    } catch {
      return NextResponse.json(
        { received: false, error: "Invalid JSON payload." },
        { status: 400 }
      );
    }

    const eventName = eventBody.event ?? "";
    const paymentEntity = eventBody.payload?.payment?.entity;
    const orderEntity = eventBody.payload?.order?.entity;

    if (eventName === "payment.captured" || eventName === "order.paid") {
      const razorpayOrderId = (
        paymentEntity?.order_id ||
        orderEntity?.id ||
        ""
      ).trim();
      const razorpayPaymentId = (paymentEntity?.id || "").trim();

      if (!razorpayOrderId || !razorpayPaymentId) {
        return NextResponse.json({
          received: true,
          ignored: true,
          reason: "Missing order_id or payment.id in webhook event.",
        });
      }

      const verifiedAmountPaise =
        typeof paymentEntity?.amount === "number"
          ? paymentEntity.amount
          : typeof orderEntity?.amount_paid === "number"
            ? orderEntity.amount_paid
            : undefined;

      const verifiedCurrency =
        paymentEntity?.currency || orderEntity?.currency || "INR";

      const result = await markOrderAsPaidAndFulfill({
        razorpayOrderId,
        razorpayPaymentId,
        verifiedAmountPaise,
        verifiedCurrency,
        paymentMethod: paymentEntity?.method ?? null,
        razorpayContact: paymentEntity?.contact ?? null,
        source: "webhook",
      });

      return NextResponse.json({
        received: true,
        event: eventName,
        found: result.found,
        alreadyPaid: result.alreadyPaid,
      });
    }

    if (eventName === "payment.failed") {
      const razorpayOrderId = (paymentEntity?.order_id || "").trim();
      if (razorpayOrderId) {
        const reason =
          paymentEntity?.error_description ||
          paymentEntity?.error_reason ||
          "Payment failed.";
        await markOrderAsFailed({
          razorpayOrderId,
          razorpayPaymentId: paymentEntity?.id ?? null,
          reason,
        });
      }

      return NextResponse.json({
        received: true,
        event: eventName,
      });
    }

    return NextResponse.json({
      received: true,
      ignored: true,
      event: eventName,
    });
  } catch (error) {
    console.error("RAZORPAY_WEBHOOK_ERROR:", error);
    return NextResponse.json(
      { received: false, error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}
