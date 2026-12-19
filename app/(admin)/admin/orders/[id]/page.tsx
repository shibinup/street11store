"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import Loading from "@/app/components/loading";
import {
  buildAdminOrderSuccessWhatsAppMessage,
  buildCustomerWhatsAppUrl,
  formatFulfillmentLabel,
  formatInr,
  formatOrderDate,
  getFulfillmentBadgeClass,
  getPaymentBadgeClass,
} from "@/app/lib/adminOrderUi";
import { auth } from "@/app/lib/firebase";
import type { AdminOrderRecord } from "@/app/types/order";
import {
  formatCustomizationMethod,
  formatProductSection,
} from "@/app/types/shop";

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1517466787929-bc90951d0974?q=80&w=800&auto=format&fit=crop";

export default function AdminOrderDetailPage() {
  return (
    <Suspense fallback={<Loading message="Loading order details..." />}>
      <AdminOrderDetailClient />
    </Suspense>
  );
}

function AdminOrderDetailClient() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const orderId = params.id;

  const [order, setOrder] = useState<AdminOrderRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [mutatingAction, setMutatingAction] = useState<
    "ship" | "reject" | null
  >(null);
  const [noteInput, setNoteInput] = useState("");
  const [whatsappMessage, setWhatsappMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fetchOrder = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const user = auth.currentUser;
      if (!user) {
        router.replace("/adminLogin");
        return;
      }

      const token = await user.getIdToken(true);
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(orderId)}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }
      );

      if (res.status === 401 || res.status === 403) {
        await signOut(auth);
        router.replace("/adminLogin");
        return;
      }

      const data = (await res.json().catch(() => null)) as {
        success?: boolean;
        order?: AdminOrderRecord;
        error?: string;
      } | null;

      if (!res.ok || !data?.success || !data.order) {
        throw new Error(data?.error || "Failed to load order details.");
      }

      setOrder(data.order);
      setWhatsappMessage(buildAdminOrderSuccessWhatsAppMessage(data.order));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong loading order."
      );
    } finally {
      setLoading(false);
    }
  }, [orderId, router]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) {
        setLoading(false);
        router.replace("/adminLogin");
        return;
      }
      void fetchOrder();
    });

    return () => unsub();
  }, [router, fetchOrder]);

  const handleOrderAction = async (action: "ship" | "reject") => {
    if (!order || mutatingAction) return;

    const confirmText =
      action === "ship"
        ? `Mark order ${order.orderNumber} as SHIPPED?`
        : `Reject order ${order.orderNumber}? This will move it out of the pending queue.`;

    if (!window.confirm(confirmText)) {
      return;
    }

    setMutatingAction(action);
    setError(null);
    setSuccessMessage(null);

    try {
      const user = auth.currentUser;
      if (!user) {
        router.replace("/adminLogin");
        return;
      }

      const token = await user.getIdToken();
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(order.id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            action,
            note: noteInput.trim() || undefined,
          }),
        }
      );

      if (res.status === 401 || res.status === 403) {
        await signOut(auth);
        router.replace("/adminLogin");
        return;
      }

      const data = (await res.json().catch(() => null)) as {
        success?: boolean;
        order?: AdminOrderRecord;
        message?: string;
        error?: string;
      } | null;

      if (!res.ok || !data?.success || !data.order) {
        throw new Error(data?.error || "Failed to update order status.");
      }

      setOrder(data.order);
      setWhatsappMessage(buildAdminOrderSuccessWhatsAppMessage(data.order));
      setNoteInput("");
      setSuccessMessage(
        data.message ||
          `Order ${data.order.orderNumber} updated to ${data.order.fulfillmentStatus}.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update order status."
      );
    } finally {
      setMutatingAction(null);
    }
  };

  const whatsappUrl = useMemo(() => {
    if (!order) return null;
    const rawWa = order.customer.whatsappE164 || order.customer.whatsapp;
    return buildCustomerWhatsAppUrl(rawWa, whatsappMessage);
  }, [order, whatsappMessage]);

  const handleOpenWhatsApp = () => {
    if (!whatsappUrl) return;
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  if (loading) {
    return <Loading message="Loading order details..." />;
  }

  if (!order) {
    return (
      <main className="min-h-screen bg-[#F7F5F0] text-black px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl rounded-2xl border-2 border-black/15 bg-white p-8 text-center shadow-editorial space-y-5">
          <h1 className="font-bebas text-4xl uppercase tracking-wide">
            Order Unavailable
          </h1>
          <p className="text-sm text-black/70">
            {error || "Could not find this order document in Firestore."}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/admin/orders"
              className="rounded-xl border-2 border-black bg-black px-5 py-2.5 text-sm font-bold text-[#FAF9F6] hover:bg-neutral-800"
            >
              Back to Orders
            </Link>
            <button
              type="button"
              onClick={() => void fetchOrder()}
              className="rounded-xl border border-black/20 bg-white px-5 py-2.5 text-sm font-semibold text-black hover:border-black cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      </main>
    );
  }

  const displayPhone = order.customer.phone || order.phone || "Not provided";
  const isShipped = order.fulfillmentStatus === "shipped";
  const isRejected = order.fulfillmentStatus === "rejected";
  const canShip = order.status === "paid" && !isShipped;

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#F7F5F0] text-black">
      <div className="relative mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        {/* TOP HEADER */}
        <header className="mb-8 flex flex-col gap-5 border-b border-black/15 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Image
                src="/logo2.png"
                alt="Street 11 Store"
                width={80}
                height={40}
                className="h-6 w-auto object-contain mr-1"
              />
              <span className="inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-[#EFECE4] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider">
                <span className="h-1.5 w-1.5 rounded-full bg-black" />
                Order Detail
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 font-mono text-[11px] font-bold uppercase ${getPaymentBadgeClass(
                  order.status
                )}`}
              >
                Payment: {order.status}
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 font-mono text-[11px] font-bold uppercase ${getFulfillmentBadgeClass(
                  order.fulfillmentStatus
                )}`}
              >
                {formatFulfillmentLabel(order.fulfillmentStatus)}
              </span>
            </div>

            <h1 className="font-bebas text-4xl sm:text-5xl lg:text-6xl uppercase tracking-wide text-black leading-none">
              {order.orderNumber}
            </h1>

            <p className="font-mono text-xs text-black/60 break-all">
              Razorpay / Doc ID: {order.razorpayOrderId} • Placed{" "}
              {formatOrderDate(order.createdAt)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-2 rounded-xl border border-black/20 bg-white px-4 py-2.5 text-sm font-semibold text-black transition hover:border-black hover:bg-[#EFECE4]"
            >
              <span>← Back to Orders</span>
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-xl border border-black/20 bg-white px-4 py-2.5 text-sm font-semibold text-black transition hover:border-black hover:bg-[#EFECE4]"
            >
              <span>Dashboard</span>
            </Link>
          </div>
        </header>

        {/* ALERTS */}
        {successMessage && (
          <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <span className="font-medium">{successMessage}</span>
            <button
              type="button"
              onClick={() => setSuccessMessage(null)}
              className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {error && (
          <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="text-red-700 hover:text-red-950 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* MAIN RESPONSIVE GRID */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* LEFT: ITEMS & CUSTOMER DETAILS */}
          <div className="lg:col-span-7 space-y-6">
            {/* ORDERED ITEMS */}
            <section className="rounded-2xl border-2 border-black/15 bg-white p-5 sm:p-7 shadow-editorial space-y-5">
              <div className="flex items-center justify-between gap-2 border-b border-black/10 pb-3">
                <h2 className="font-bebas text-3xl uppercase tracking-wide text-black leading-none">
                  Ordered Items
                </h2>
                <span className="rounded-md border border-black/15 bg-[#EFECE4] px-2.5 py-0.5 font-mono text-xs font-bold">
                  {order.totalQuantity}{" "}
                  {order.totalQuantity === 1 ? "Kit" : "Kits"} •{" "}
                  {order.mode === "buy-now" ? "Buy Now" : "Cart"}
                </span>
              </div>

              <div className="space-y-3">
                {order.items.map((item, idx) => (
                  <div
                    key={`${item.productId}-${idx}`}
                    className="flex flex-col sm:flex-row sm:items-center gap-3.5 rounded-xl border border-black/10 bg-[#F7F5F0] p-3.5"
                  >
                    <div className="h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-black/15 bg-[#EFECE4]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.imageUrl || FALLBACK_IMG}
                        alt={item.name}
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_IMG;
                        }}
                      />
                    </div>

                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="font-bebas text-2xl uppercase tracking-wide text-black leading-tight">
                          {item.name}
                        </h3>
                        <span className="font-bebas text-2xl text-black leading-none">
                          {formatInr(item.lineTotal)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            item.size
                              ? "border-black bg-black text-[#FAF9F6]"
                              : "border-amber-300 bg-amber-50 text-amber-800"
                          }`}
                        >
                          Size: {item.size || "Not specified"}
                        </span>
                        {item.section && item.section !== "normal" && (
                          <span className="rounded border border-black/15 bg-[#EFECE4] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-black">
                            {formatProductSection(item.section)}
                          </span>
                        )}
                        <span className="rounded border border-black/10 bg-white px-2 py-0.5 font-mono text-[10px] uppercase text-black/75">
                          {formatCustomizationMethod(item.customizationMethod)}
                        </span>
                        {item.sleeveVariant && (
                          <span className="rounded border border-black/10 bg-white px-2 py-0.5 font-mono text-[10px] uppercase text-black/75">
                            {item.sleeveVariant}
                          </span>
                        )}
                      </div>

                      <p className="font-mono text-xs text-black/65">
                        Qty: {item.quantity} × {formatInr(item.unitPrice)}
                        {item.originalUnitPrice &&
                        item.originalUnitPrice > item.unitPrice ? (
                          <span className="ml-1.5 line-through text-black/40">
                            {formatInr(item.originalUnitPrice)}
                          </span>
                        ) : null}
                        {" • "}Product ID: {item.productId}
                      </p>
                      {item.offerBadgeLabel && (
                        <span className="inline-block rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-800">
                          {item.offerBadgeLabel}
                          {item.offerTitle ? ` • ${item.offerTitle}` : ""}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* TOTALS */}
              <dl className="space-y-2 border-t border-black/15 pt-4 text-sm">
                <div className="flex items-center justify-between font-mono text-xs text-black/75">
                  <dt>Subtotal ({order.totalQuantity} items)</dt>
                  <dd className="font-bold text-black">
                    {formatInr(order.originalSubtotal || order.subtotal)}
                  </dd>
                </div>
                {order.discountAmount > 0 && (
                  <div className="flex items-center justify-between font-mono text-xs text-emerald-800">
                    <dt>
                      Offer Savings
                      {order.couponCode ? ` (Code: ${order.couponCode})` : ""}
                    </dt>
                    <dd className="font-bold">
                      −{formatInr(order.discountAmount)}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between font-mono text-xs text-black/75">
                  <dt>Shipping Fee</dt>
                  <dd className="font-bold text-black">
                    {formatInr(order.shippingFee)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between border-t-2 border-black/15 pt-3">
                  <dt className="font-bebas text-2xl uppercase tracking-wider text-black">
                    Total {order.status === "paid" ? "Paid" : "Amount"}
                  </dt>
                  <dd className="font-bebas text-4xl text-black leading-none">
                    {formatInr(order.totalAmount)}
                  </dd>
                </div>
              </dl>
            </section>

            {/* CUSTOMER & DELIVERY DETAILS */}
            <section className="rounded-2xl border-2 border-black/15 bg-white p-5 sm:p-7 shadow-editorial space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/10 pb-3">
                <h2 className="font-bebas text-3xl uppercase tracking-wide text-black leading-none">
                  Customer &amp; Delivery Address
                </h2>
                <span className="rounded-md border border-black/15 bg-[#EFECE4] px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase">
                  {order.isGuest ? "Guest Checkout" : "Signed-in User"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="rounded-xl border border-black/10 bg-[#FAF9F6] p-3.5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-black/55">
                    Customer Name
                  </p>
                  <p className="mt-1 font-semibold text-black">
                    {order.customer.name || "—"}
                  </p>
                </div>

                <div className="rounded-xl border border-black/10 bg-[#FAF9F6] p-3.5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-black/55">
                    Email
                  </p>
                  <p className="mt-1 font-mono text-xs text-black break-all">
                    {order.customer.email || "—"}
                  </p>
                </div>

                <div className="rounded-xl border border-black/10 bg-[#FAF9F6] p-3.5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-black/55">
                    WhatsApp Number
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold text-black">
                    {order.customer.whatsappE164 ||
                      order.customer.whatsapp ||
                      "—"}
                  </p>
                </div>

                <div className="rounded-xl border border-black/10 bg-[#FAF9F6] p-3.5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-black/55">
                    Phone Number
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold text-black">
                    {order.customer.phoneE164 || displayPhone}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-black/10 bg-[#FAF9F6] p-4 space-y-1.5">
                <p className="font-mono text-[10px] uppercase tracking-wider text-black/55">
                  Full Shipping Address
                </p>
                <p className="text-sm font-medium text-black leading-relaxed">
                  {order.customer.address || "—"}
                </p>
                <p className="font-mono text-xs text-black/75">
                  {order.customer.city}, {order.customer.state} —{" "}
                  {order.customer.pincode}, {order.customer.country}
                </p>
              </div>
            </section>
          </div>

          {/* RIGHT: ADMIN ACTIONS, WHATSAPP & PAYMENT METADATA */}
          <aside className="lg:col-span-5 space-y-6">
            {/* FULFILLMENT ACTIONS: SHIP / REJECT */}
            <section className="rounded-2xl border-2 border-black bg-white p-5 sm:p-6 shadow-editorial space-y-4">
              <div className="border-b border-black/10 pb-3">
                <h2 className="font-bebas text-3xl uppercase tracking-wide text-black leading-none">
                  Fulfillment Actions
                </h2>
                <p className="mt-1 font-mono text-xs text-black/60">
                  Ship or reject this order. Processed orders are hidden from
                  the default queue.
                </p>
              </div>

              {(order.trackingNote || order.rejectionReason) && (
                <div className="rounded-xl border border-black/15 bg-[#EFECE4] p-3 text-xs space-y-1">
                  {order.trackingNote && (
                    <p>
                      <span className="font-mono font-bold uppercase">
                        Tracking / Ship Note:
                      </span>{" "}
                      {order.trackingNote}
                    </p>
                  )}
                  {order.rejectionReason && (
                    <p className="text-red-800">
                      <span className="font-mono font-bold uppercase">
                        Rejection Reason:
                      </span>{" "}
                      {order.rejectionReason}
                    </p>
                  )}
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-order-note"
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider text-black/70 mb-1.5"
                >
                  Tracking / Dispatch Note or Rejection Reason (Optional)
                </label>
                <textarea
                  id="admin-order-note"
                  rows={2}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  maxLength={500}
                  placeholder="e.g. DTDC Tracking #123456 or Out of stock"
                  className="w-full rounded-xl border border-black/20 bg-[#FAF9F6] p-3 text-xs text-black placeholder:text-black/40 outline-none focus:border-black"
                />
              </div>

              {order.status !== "paid" && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-mono text-amber-800">
                  Shipping is disabled until payment status is &ldquo;paid&rdquo;.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => void handleOrderAction("ship")}
                  disabled={!canShip || mutatingAction !== null}
                  className="flex items-center justify-center gap-2 rounded-xl border-2 border-black bg-black px-4 py-3 font-bebas text-2xl uppercase tracking-wider text-[#FAF9F6] transition hover:bg-neutral-800 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span>
                    {mutatingAction === "ship"
                      ? "Shipping..."
                      : isShipped
                        ? "Shipped ✓"
                        : "Ship Order"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleOrderAction("reject")}
                  disabled={isRejected || mutatingAction !== null}
                  className="flex items-center justify-center gap-2 rounded-xl border-2 border-red-600 bg-red-50 px-4 py-3 font-bebas text-2xl uppercase tracking-wider text-red-700 transition hover:bg-red-600 hover:text-white disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span>
                    {mutatingAction === "reject"
                      ? "Rejecting..."
                      : isRejected
                        ? "Rejected"
                        : "Reject Order"}
                  </span>
                </button>
              </div>
            </section>

            {/* WHATSAPP SUCCESS MESSAGE CARD */}
            <section className="rounded-2xl border-2 border-emerald-700/30 bg-white p-5 sm:p-6 shadow-editorial space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-black/10 pb-3">
                <div>
                  <h2 className="font-bebas text-3xl uppercase tracking-wide text-black leading-none">
                    WhatsApp Confirmation
                  </h2>
                  <p className="mt-1 font-mono text-xs text-black/65">
                    Send order summary &amp; payment success message to{" "}
                    <span className="font-bold text-black">
                      {order.customer.whatsappE164 ||
                        order.customer.whatsapp ||
                        "—"}
                    </span>
                  </p>
                </div>
              </div>

              <div>
                <label
                  htmlFor="whatsapp-success-msg"
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider text-black/70 mb-1.5"
                >
                  Message Preview (Editable)
                </label>
                <textarea
                  id="whatsapp-success-msg"
                  rows={8}
                  value={whatsappMessage}
                  onChange={(e) => setWhatsappMessage(e.target.value)}
                  className="w-full rounded-xl border border-black/20 bg-[#FAF9F6] p-3 font-mono text-xs text-black leading-relaxed outline-none focus:border-black"
                />
              </div>

              <button
                type="button"
                onClick={handleOpenWhatsApp}
                disabled={!whatsappUrl}
                className="w-full flex items-center justify-center gap-2.5 rounded-xl border-2 border-emerald-700 bg-emerald-600 px-5 py-3.5 font-bebas text-2xl uppercase tracking-wider text-white transition hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  className="h-5 w-5 shrink-0"
                  aria-hidden="true"
                >
                  <path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.4A8.4 8.4 0 1 1 21 11.5Z" />
                  <path d="M8.5 9.5c.5 2.2 2 3.8 4.5 4.8l1.5-1.2 2 1c-.3 1.4-1.3 2-2.6 2-3.7-.5-7-3.8-7.4-7.4 0-1.3.6-2.3 2-2.6l1 2-1 1.4Z" />
                </svg>
                <span>Send Success Message on WhatsApp</span>
              </button>
            </section>

            {/* PAYMENT & AUDIT METADATA */}
            <section className="rounded-2xl border border-black/15 bg-white p-5 sm:p-6 shadow-editorial space-y-3">
              <h2 className="font-bebas text-2xl uppercase tracking-wide text-black border-b border-black/10 pb-2">
                Payment &amp; Audit Info
              </h2>

              <dl className="space-y-2 text-xs font-mono">
                <div className="flex justify-between gap-3">
                  <dt className="text-black/55">Razorpay Order</dt>
                  <dd className="text-right text-black break-all">
                    {order.razorpayOrderId}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-black/55">Razorpay Payment</dt>
                  <dd className="text-right text-black break-all">
                    {order.razorpayPaymentId || "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-black/55">Method</dt>
                  <dd className="text-right uppercase text-black">
                    {order.paymentMethod || "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-black/55">Verified Via</dt>
                  <dd className="text-right text-black">
                    {order.verifiedVia || "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-black/55">Paid At</dt>
                  <dd className="text-right text-black">
                    {formatOrderDate(order.paidAt)}
                  </dd>
                </div>
                {order.shippedAt && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-black/55">Shipped At</dt>
                    <dd className="text-right text-emerald-800">
                      {formatOrderDate(order.shippedAt)}
                    </dd>
                  </div>
                )}
                {order.rejectedAt && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-black/55">Rejected At</dt>
                    <dd className="text-right text-red-700">
                      {formatOrderDate(order.rejectedAt)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-3">
                  <dt className="text-black/55">Updated At</dt>
                  <dd className="text-right text-black">
                    {formatOrderDate(order.updatedAt)}
                  </dd>
                </div>
                {order.uid && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-black/55">User UID</dt>
                    <dd className="text-right text-black break-all">
                      {order.uid}
                    </dd>
                  </div>
                )}
                {order.failureReason && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-800">
                    Failure: {order.failureReason}
                  </div>
                )}
              </dl>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
