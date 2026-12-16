"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import Loading from "@/app/components/loading";
import {
  formatFulfillmentLabel,
  formatInr,
  formatOrderDate,
  getFulfillmentBadgeClass,
  getPaymentBadgeClass,
} from "@/app/lib/adminOrderUi";
import { auth } from "@/app/lib/firebase";
import type { AdminOrderRecord } from "@/app/types/order";

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<Loading message="Loading orders..." />}>
      <AdminOrdersClient />
    </Suspense>
  );
}

function AdminOrdersClient() {
  const router = useRouter();

  const [orders, setOrders] = useState<AdminOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [activeSearch, setActiveSearch] = useState<string | null>(null);

  const fetchOrders = useCallback(
    async (orderIdQuery?: string) => {
      const trimmed = orderIdQuery?.trim() || "";
      const isSearch = Boolean(trimmed);

      setError(null);
      if (isSearch) {
        setSearchLoading(true);
      } else {
        setLoading(true);
      }

      try {
        const user = auth.currentUser;
        if (!user) {
          router.replace("/adminLogin");
          return;
        }

        const token = await user.getIdToken(true);
        const url = new URL("/api/admin/orders", window.location.origin);
        if (isSearch) {
          url.searchParams.set("orderId", trimmed);
        }

        const res = await fetch(url.toString(), {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        if (res.status === 401 || res.status === 403) {
          await signOut(auth);
          router.replace("/adminLogin");
          return;
        }

        const data = (await res.json().catch(() => null)) as {
          success?: boolean;
          orders?: AdminOrderRecord[];
          error?: string;
        } | null;

        if (!res.ok || !data?.success) {
          throw new Error(data?.error || "Failed to load orders.");
        }

        setOrders(Array.isArray(data.orders) ? data.orders : []);
        setActiveSearch(isSearch ? trimmed : null);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong loading orders."
        );
      } finally {
        setLoading(false);
        setSearchLoading(false);
      }
    },
    [router]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) {
        setLoading(false);
        router.replace("/adminLogin");
        return;
      }
      void fetchOrders();
    });

    return () => unsub();
  }, [router, fetchOrders]);

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) return;
    void fetchOrders(q);
  };

  const handleResetToQueue = () => {
    setSearchInput("");
    if (activeSearch) {
      void fetchOrders();
    }
  };

  if (loading && orders.length === 0 && !activeSearch) {
    return <Loading message="Loading pending orders..." />;
  }

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#F7F5F0] text-black">
      <div className="relative mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        {/* TOP HEADER */}
        <header className="mb-8 flex flex-col gap-5 border-b border-black/15 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2.5">
              <Image
                src="/logo2.png"
                alt="Street 11 Store"
                width={80}
                height={40}
                className="h-6 w-auto object-contain"
              />
              <span className="h-2 w-2 rounded-full bg-black" />
              <span className="text-xs font-mono font-semibold uppercase tracking-[0.2em] text-black/70">
                Street11Store Fulfillment
              </span>
            </div>

            <h1 className="font-bebas text-4xl sm:text-5xl tracking-wide uppercase text-black leading-none">
              Customer Orders.
            </h1>

            <p className="mt-1.5 text-xs sm:text-sm text-black/65 max-w-xl">
              Showing only unprocessed orders (not shipped or rejected) to keep
              Firebase reads minimal. Use Order ID search for exact lookup.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/admin"
              className="flex items-center justify-center gap-2 rounded-xl border border-black/20 bg-white px-4 py-2.5 text-sm font-semibold text-black transition hover:border-black hover:bg-[#EFECE4]"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10 19l-7-7m0 0l7-7m-7 7h18"
                />
              </svg>
              <span>Back to Dashboard</span>
            </Link>

            <button
              type="button"
              onClick={() => void fetchOrders(activeSearch || undefined)}
              disabled={loading || searchLoading}
              className="flex items-center justify-center gap-2 rounded-xl border-2 border-black bg-[#FAF9F6] px-4 py-2.5 text-sm font-bold text-black transition hover:bg-black hover:text-[#FAF9F6] disabled:opacity-50 cursor-pointer"
            >
              <svg
                className={`h-4 w-4 ${loading || searchLoading ? "animate-spin" : ""}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M20 7v5h-5M4 17v-5h5m-4-5a8 8 0 0113-2l2 2M4 17l2 2a8 8 0 0013-2"
                />
              </svg>
              <span>Refresh</span>
            </button>
          </div>
        </header>

        {/* ERROR BANNER */}
        {error && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
            <div className="flex items-center gap-2">
              <span className="font-bold">!</span>
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void fetchOrders(activeSearch || undefined)}
              className="rounded-lg bg-red-100 px-3 py-1 text-xs font-semibold text-red-800 hover:bg-red-200 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* EXACT ORDER ID SEARCH BAR */}
        <section className="mb-8 rounded-2xl border border-black/15 bg-white p-4 sm:p-6 shadow-editorial">
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-black/45">
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>

              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by exact Order ID (e.g. order_... or S11-2026...)"
                className="w-full rounded-xl border border-black/20 bg-[#FAF9F6] py-3 pl-10 pr-10 font-mono text-sm text-black placeholder:font-sans placeholder:text-black/45 outline-none transition focus:border-black focus:ring-1 focus:ring-black"
              />

              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-black/50 hover:text-black cursor-pointer"
                  title="Clear input"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={searchLoading || !searchInput.trim()}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-black bg-[#FAF9F6] px-6 py-3 text-sm font-bold text-black transition hover:bg-black hover:text-[#FAF9F6] disabled:opacity-50 sm:flex-initial cursor-pointer"
              >
                {searchLoading ? "Searching..." : "Search Order"}
              </button>

              {activeSearch && (
                <button
                  type="button"
                  onClick={handleResetToQueue}
                  className="rounded-xl border border-black/20 bg-[#EFECE4] px-4 py-3 text-sm font-semibold text-black transition hover:border-black cursor-pointer"
                >
                  Show Pending Queue
                </button>
              )}
            </div>
          </form>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-black/10 pt-3 text-xs text-black/65">
            {activeSearch ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-black" />
                <span>
                  Exact lookup for Order ID:{" "}
                  <strong className="font-mono text-black">
                    {activeSearch}
                  </strong>
                </span>
                <span className="rounded-md border border-black/15 bg-[#EFECE4] px-2 py-0.5 font-mono font-medium text-black">
                  {orders.length} {orders.length === 1 ? "match" : "matches"}
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-600" />
                <span>
                  Showing <strong>unprocessed orders only</strong> (not shipped
                  or rejected)
                </span>
                <span className="rounded-md border border-black/15 bg-[#EFECE4] px-2 py-0.5 font-mono font-medium text-black">
                  {orders.length} awaiting action
                </span>
              </div>
            )}

            <span className="font-mono text-[11px] text-black/55">
              Single-document query on Search
            </span>
          </div>
        </section>

        {/* ORDERS LIST */}
        <section className="rounded-2xl border border-black/15 bg-white overflow-hidden shadow-editorial">
          {orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-10 sm:p-14 text-center">
              <div className="mb-4 rounded-2xl border border-black/15 bg-[#EFECE4] p-4 text-black">
                <svg
                  className="h-9 w-9"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                  />
                </svg>
              </div>

              <h2 className="font-bebas text-3xl uppercase tracking-wide text-black">
                {activeSearch
                  ? `No Order Found for "${activeSearch}"`
                  : "All Caught Up — No Pending Orders"}
              </h2>

              <p className="mt-1.5 max-w-md text-sm text-black/65">
                {activeSearch
                  ? "Verify the exact Razorpay Order ID (order_...) or Store Order Number (S11-...) and try again."
                  : "There are currently no unprocessed orders waiting to be shipped or rejected."}
              </p>

              {activeSearch && (
                <button
                  type="button"
                  onClick={handleResetToQueue}
                  className="mt-6 rounded-xl border-2 border-black bg-[#FAF9F6] px-5 py-2.5 text-sm font-bold text-black transition hover:bg-black hover:text-[#FAF9F6] cursor-pointer"
                >
                  Back to Pending Queue
                </button>
              )}
            </div>
          ) : (
            <>
              {/* DESKTOP TABLE */}
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-black/10 bg-[#EFECE4] text-xs font-mono font-semibold uppercase tracking-wider text-black/75">
                    <tr>
                      <th className="py-4 pl-6 pr-3">Order ID</th>
                      <th className="px-4 py-4">Customer &amp; Contact</th>
                      <th className="px-4 py-4">Items</th>
                      <th className="px-4 py-4">Status</th>
                      <th className="px-4 py-4">Total</th>
                      <th className="px-4 py-4">Date</th>
                      <th className="py-4 pl-3 pr-6 text-right">Details</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-black/10">
                    {orders.map((order) => {
                      const phoneDisplay =
                        order.customer.phone || order.phone || "—";

                      return (
                        <tr
                          key={order.id}
                          onClick={() =>
                            router.push(
                              `/admin/orders/${encodeURIComponent(order.id)}`
                            )
                          }
                          className="group cursor-pointer transition hover:bg-[#FAF9F6]"
                        >
                          <td className="py-4 pl-6 pr-3 align-top">
                            <p className="font-bebas text-xl tracking-wide text-black group-hover:underline">
                              {order.orderNumber}
                            </p>
                            <p className="font-mono text-[11px] text-black/55">
                              {order.razorpayOrderId}
                            </p>
                          </td>

                          <td className="px-4 py-4 align-top">
                            <p className="font-semibold text-black">
                              {order.customer.name || "Customer"}
                            </p>
                            <p className="font-mono text-xs text-black/70">
                              WA: {order.customer.whatsapp || "—"}
                            </p>
                            <p className="font-mono text-xs text-black/60">
                              Ph: {phoneDisplay}
                            </p>
                            <p className="text-xs text-black/55 mt-0.5">
                              {order.customer.city}, {order.customer.state}
                            </p>
                          </td>

                          <td className="px-4 py-4 align-top">
                            <p className="font-mono text-xs font-bold text-black">
                              {order.totalQuantity}{" "}
                              {order.totalQuantity === 1 ? "kit" : "kits"}
                            </p>
                            {order.items.length > 0 && (
                              <ul className="mt-1 space-y-1 max-w-[260px]">
                                {order.items.slice(0, 3).map((item, idx) => (
                                  <li
                                    key={`${item.productId}-${item.size ?? "none"}-${idx}`}
                                    className="flex items-center gap-1.5 text-xs text-black/80"
                                  >
                                    <span className="truncate">
                                      {item.quantity}× {item.name}
                                    </span>
                                    <span
                                      className={`shrink-0 rounded border px-1.5 py-0.2 font-mono text-[10px] font-bold uppercase ${
                                        item.size
                                          ? "border-black bg-black text-[#FAF9F6]"
                                          : "border-black/20 bg-[#EFECE4] text-black/60"
                                      }`}
                                    >
                                      {item.size ? `Size: ${item.size}` : "No size"}
                                    </span>
                                  </li>
                                ))}
                                {order.items.length > 3 && (
                                  <li className="font-mono text-[10px] text-black/60">
                                    +{order.items.length - 3} more{" "}
                                    {order.items.length - 3 === 1 ? "item" : "items"}
                                  </li>
                                )}
                              </ul>
                            )}
                          </td>

                          <td className="px-4 py-4 align-top">
                            <div className="flex flex-col items-start gap-1.5">
                              <span
                                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${getPaymentBadgeClass(
                                  order.status
                                )}`}
                              >
                                Pay: {order.status}
                              </span>
                              <span
                                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${getFulfillmentBadgeClass(
                                  order.fulfillmentStatus
                                )}`}
                              >
                                {formatFulfillmentLabel(
                                  order.fulfillmentStatus
                                )}
                              </span>
                            </div>
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 align-top">
                            <span className="font-bebas text-2xl text-black">
                              {formatInr(order.totalAmount)}
                            </span>
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 align-top font-mono text-xs text-black/65">
                            {formatOrderDate(order.createdAt)}
                          </td>

                          <td className="whitespace-nowrap py-4 pl-3 pr-6 text-right align-top">
                            <span className="inline-flex items-center gap-1 rounded-xl border border-black/20 bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-black transition group-hover:border-black group-hover:bg-black group-hover:text-[#FAF9F6]">
                              <span>Open</span>
                              <span>→</span>
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* MOBILE & TABLET CARDS */}
              <div className="grid grid-cols-1 divide-y divide-black/10 lg:hidden">
                {orders.map((order) => {
                  const phoneDisplay =
                    order.customer.phone || order.phone || "—";

                  return (
                    <article
                      key={order.id}
                      onClick={() =>
                        router.push(
                          `/admin/orders/${encodeURIComponent(order.id)}`
                        )
                      }
                      className="p-4 sm:p-5 space-y-3 cursor-pointer transition hover:bg-[#FAF9F6]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="font-bebas text-2xl tracking-wide text-black leading-none">
                            {order.orderNumber}
                          </h3>
                          <p className="mt-0.5 font-mono text-[11px] text-black/55 break-all">
                            {order.razorpayOrderId}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="font-bebas text-2xl text-black leading-none">
                            {formatInr(order.totalAmount)}
                          </p>
                          <p className="mt-0.5 font-mono text-[10px] text-black/55">
                            {order.totalQuantity}{" "}
                            {order.totalQuantity === 1 ? "kit" : "kits"}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${getPaymentBadgeClass(
                            order.status
                          )}`}
                        >
                          Pay: {order.status}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${getFulfillmentBadgeClass(
                            order.fulfillmentStatus
                          )}`}
                        >
                          {formatFulfillmentLabel(order.fulfillmentStatus)}
                        </span>
                      </div>

                      <div className="rounded-xl border border-black/10 bg-[#F7F5F0] p-3 text-xs space-y-1">
                        <p className="font-semibold text-black">
                          {order.customer.name || "Customer"} —{" "}
                          <span className="font-normal text-black/70">
                            {order.customer.city}, {order.customer.state}
                          </span>
                        </p>
                        <p className="font-mono text-[11px] text-black/75">
                          WA: {order.customer.whatsapp || "—"} • Ph:{" "}
                          {phoneDisplay}
                        </p>
                        {order.items.length > 0 && (
                          <ul className="space-y-1 pt-1 border-t border-black/10">
                            {order.items.slice(0, 3).map((item, idx) => (
                              <li
                                key={`${item.productId}-${item.size ?? "none"}-${idx}`}
                                className="flex items-center justify-between gap-2 text-black/80"
                              >
                                <span className="truncate">
                                  {item.quantity}× {item.name}
                                </span>
                                <span
                                  className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                                    item.size
                                      ? "border-black bg-black text-[#FAF9F6]"
                                      : "border-black/20 bg-white text-black/60"
                                  }`}
                                >
                                  {item.size ? `Size: ${item.size}` : "No size"}
                                </span>
                              </li>
                            ))}
                            {order.items.length > 3 && (
                              <li className="font-mono text-[10px] text-black/60">
                                +{order.items.length - 3} more{" "}
                                {order.items.length - 3 === 1 ? "item" : "items"}
                              </li>
                            )}
                          </ul>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-1 text-xs">
                        <span className="font-mono text-[11px] text-black/55">
                          {formatOrderDate(order.createdAt)}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-black">
                          <span>Inspect Order</span>
                          <span>→</span>
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
