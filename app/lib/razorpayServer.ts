import "server-only";

import crypto from "node:crypto";

const RAZORPAY_API_BASE = "https://api.razorpay.com/v1";
const RAZORPAY_TIMEOUT_MS = 15_000;

export interface RazorpayOrderCreateParams {
  amountPaise: number;
  currency: "INR";
  receipt: string;
  notes?: Record<string, string>;
}

export interface RazorpayOrderApiResponse {
  id: string;
  entity: "order";
  amount: number;
  amount_paid: number;
  amount_due: number;
  currency: string;
  receipt: string | null;
  status: "created" | "attempted" | "paid";
  attempts: number;
  notes: Record<string, string> | unknown[];
  created_at: number;
}

export interface RazorpayPaymentApiResponse {
  id: string;
  entity: "payment";
  amount: number;
  currency: string;
  status: "created" | "authorized" | "captured" | "refunded" | "failed";
  order_id: string | null;
  method?: string;
  captured?: boolean;
  email?: string;
  contact?: string;
  error_code?: string | null;
  error_description?: string | null;
  created_at: number;
}

export function getRazorpayCredentials(): {
  keyId: string;
  keySecret: string;
} {
  const keyId = (
    process.env.RAZORPAY_KEY_ID ||""
  ).trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();

  if (!keyId || !keySecret) {
    throw new Error(
      "Razorpay server credentials id and secret are not configured."
    );
  }

  return { keyId, keySecret };
}

function getRazorpayAuthHeader(): string {
  const { keyId, keySecret } = getRazorpayCredentials();
  const encoded = Buffer.from(`${keyId}:${keySecret}`, "utf8").toString("base64");
  return `Basic ${encoded}`;
}

function constantTimeHexCompare(expectedHex: string, actualHex: string): boolean {
  const cleanExpected = expectedHex.trim().toLowerCase();
  const cleanActual = actualHex.trim().toLowerCase();

  if (
    !cleanExpected ||
    !cleanActual ||
    cleanExpected.length !== cleanActual.length ||
    !/^[0-9a-f]+$/.test(cleanActual)
  ) {
    return false;
  }

  const a = Buffer.from(cleanExpected, "hex");
  const b = Buffer.from(cleanActual, "hex");

  if (a.length === 0 || a.length !== b.length) {
    return false;
  }

  return crypto.timingSafeEqual(a, b);
}

/**
 * Creates a Razorpay order via the official REST API using server-only credentials.
 */
export async function createRazorpayOrder(
  params: RazorpayOrderCreateParams
): Promise<RazorpayOrderApiResponse> {
  if (!Number.isSafeInteger(params.amountPaise) || params.amountPaise < 100) {
    throw new Error("Order amount must be at least ₹1.00 (100 paise).");
  }

  const res = await fetch(`${RAZORPAY_API_BASE}/orders`, {
    method: "POST",
    headers: {
      Authorization: getRazorpayAuthHeader(),
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: params.currency,
      receipt: params.receipt.slice(0, 40),
      payment_capture: true,
      notes: params.notes ?? {},
    }),
    signal: AbortSignal.timeout(RAZORPAY_TIMEOUT_MS),
    cache: "no-store",
  });

  const data = (await res.json().catch(() => null)) as
    | RazorpayOrderApiResponse
    | { error?: { description?: string; reason?: string } }
    | null;

  if (!res.ok || !data || !("id" in data)) {
    const errMsg =
      data && "error" in data && data.error?.description
        ? data.error.description
        : `Razorpay order creation failed (HTTP ${res.status}).`;
    throw new Error(errMsg);
  }

  return data;
}

/**
 * Fetches live payment details directly from Razorpay API for defense-in-depth verification.
 */
export async function fetchRazorpayPayment(
  paymentId: string
): Promise<RazorpayPaymentApiResponse> {
  const cleanId = paymentId.trim();
  if (!/^pay_[a-zA-Z0-9]+$/.test(cleanId)) {
    throw new Error("Invalid Razorpay payment ID format.");
  }

  const res = await fetch(
    `${RAZORPAY_API_BASE}/payments/${encodeURIComponent(cleanId)}`,
    {
      method: "GET",
      headers: {
        Authorization: getRazorpayAuthHeader(),
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(RAZORPAY_TIMEOUT_MS),
      cache: "no-store",
    }
  );

  const data = (await res.json().catch(() => null)) as
    | RazorpayPaymentApiResponse
    | { error?: { description?: string } }
    | null;

  if (!res.ok || !data || !("id" in data)) {
    const errMsg =
      data && "error" in data && data.error?.description
        ? data.error.description
        : `Failed to fetch Razorpay payment (HTTP ${res.status}).`;
    throw new Error(errMsg);
  }

  return data;
}

/**
 * Captures an authorized Razorpay payment if auto-capture was not yet finalized.
 */
export async function captureRazorpayPayment(
  paymentId: string,
  amountPaise: number,
  currency: "INR" = "INR"
): Promise<RazorpayPaymentApiResponse> {
  const cleanId = paymentId.trim();
  const res = await fetch(
    `${RAZORPAY_API_BASE}/payments/${encodeURIComponent(cleanId)}/capture`,
    {
      method: "POST",
      headers: {
        Authorization: getRazorpayAuthHeader(),
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency,
      }),
      signal: AbortSignal.timeout(RAZORPAY_TIMEOUT_MS),
      cache: "no-store",
    }
  );

  const data = (await res.json().catch(() => null)) as
    | RazorpayPaymentApiResponse
    | { error?: { description?: string } }
    | null;

  if (!res.ok || !data || !("id" in data)) {
    const errMsg =
      data && "error" in data && data.error?.description
        ? data.error.description
        : `Failed to capture Razorpay payment (HTTP ${res.status}).`;
    throw new Error(errMsg);
  }

  return data;
}

/**
 * Verifies the Razorpay Checkout callback signature:
 * HMAC-SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)
 */
export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  const { keySecret } = getRazorpayCredentials();
  const payload = `${params.razorpayOrderId}|${params.razorpayPaymentId}`;
  const expectedHex = crypto
    .createHmac("sha256", keySecret)
    .update(payload, "utf8")
    .digest("hex");

  return constantTimeHexCompare(expectedHex, params.razorpaySignature);
}

/**
 * Verifies Razorpay Webhook signature against the exact raw request body:
 * HMAC-SHA256(rawBody, RAZORPAY_WEBHOOK_SECRET)
 */
export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || "").trim();
  if (!webhookSecret) {
    throw new Error("RAZORPAY_WEBHOOK_SECRET is not configured.");
  }

  if (!signatureHeader || !rawBody) {
    return false;
  }

  const expectedHex = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody, "utf8")
    .digest("hex");

  return constantTimeHexCompare(expectedHex, signatureHeader);
}
