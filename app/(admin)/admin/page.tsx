"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "@/app/lib/firebase";
import Loading from "@/app/components/loading";

type Stats = { products: number; orders: number; offers?: number; activeOffers?: number };

export default function AdminDashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const user = auth.currentUser;
      if (!user) {
        router.replace("/adminLogin");
        return;
      }
      // force refresh so a freshly-granted admin claim is picked up
      const token = await user.getIdToken(true);
      const res = await fetch("/api/admin", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (res.status === 401 || res.status === 403) {
        setError("You are not authorized to view this page.");
        return;
      }
      if (!res.ok) throw new Error("Failed to load dashboard data");
      setStats(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) router.replace("/adminLogin");
      else loadStats();
    });
    return () => unsub();
  }, [router, loadStats]);

  const cards = [
    {
      title: "Products",
      href: "/adminProducts",
      count: stats?.products,
      desc: "Manage your store catalogue",
      icon: (
        <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
      ),
    },
    {
      title: "Orders",
      href: "/admin/orders",
      count: stats?.orders,
      desc: "Track and fulfil customer orders",
      icon: (
        <path d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
      ),
    },
    {
      title: "Offers",
      href: "/admin/offers",
      count: stats?.activeOffers ?? stats?.offers,
      desc: "Seasonal sales, coupons & banners",
      metaLabel:
        typeof stats?.offers === "number"
          ? `Active / ${stats.offers} Total`
          : "Active",
      icon: (
        <path d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
      ),
    },
  ];

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      router.replace("/adminLogin");
    } catch (error) {
      console.error("Sign out failed:", error);
    }
  };

  if (loading) return <Loading />;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#F7F5F0] text-black">
      <div className="relative mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        {/* HEADER */}
        <header className="mb-10 flex flex-col gap-6 border-b border-black/15 pb-7 sm:flex-row sm:items-center sm:justify-between">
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
                Administration
              </span>
            </div>

            <h1 className="font-bebas text-4xl sm:text-5xl tracking-wide uppercase text-black leading-none">
              Street11Store Admin.
            </h1>

            <p className="mt-2 text-sm text-black/65">
              Manage your store, products and orders from one place.
            </p>
          </div>

          {/* ACTION BUTTONS */}
          <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center">
            <button
              onClick={loadStats}
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-xl border border-black/20 bg-white px-4 py-3 text-sm font-semibold text-black transition hover:border-black hover:bg-[#EFECE4] disabled:opacity-50 cursor-pointer"
            >
              <svg
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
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
              {loading ? "Refreshing..." : "Refresh"}
            </button>

            <button
              onClick={handleSignOut}
              className="flex items-center justify-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 transition hover:border-red-500 hover:bg-red-100 cursor-pointer"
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
                  d="M9 16l4-4-4-4m4 4H3m9-9h6a2 2 0 012 2v14a2 2 0 01-2 2h-6"
                />
              </svg>
              Sign Out
            </button>
          </div>
        </header>

        {/* DASHBOARD TITLE */}
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="font-bebas text-3xl sm:text-4xl tracking-wide uppercase text-black">
              Dashboard Overview
            </h2>
            <p className="mt-1 text-sm text-black/65">
              Here&apos;s what&apos;s happening with your store.
            </p>
          </div>

          <span className="hidden rounded-full border border-black/15 bg-[#EFECE4] px-3 py-1.5 text-xs font-mono font-medium text-black sm:inline-flex">
            Store Dashboard
          </span>
        </div>

        {/* ERROR */}
        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-700">
            <span className="text-lg font-bold">!</span>
            {error}
          </div>
        )}

        {/* STATISTIC CARDS */}
        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => (
            <Link
              key={c.title}
              href={c.href}
              className="group relative overflow-hidden rounded-2xl border border-black/15 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-black hover:shadow-editorial sm:p-8"
            >
              <div className="relative">
                {/* ICON AND OPEN */}
                <div className="flex items-start justify-between">
                  <div className="rounded-2xl bg-[#EFECE4] border border-black/15 p-4 text-black transition-all duration-300 group-hover:scale-110 group-hover:bg-black group-hover:text-[#FAF9F6]">
                    <svg
                      className="h-7 w-7"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.8}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      viewBox="0 0 24 24"
                    >
                      {c.icon}
                    </svg>
                  </div>

                  <span className="flex items-center gap-2 rounded-full border border-black/15 bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-black transition group-hover:bg-black group-hover:text-[#FAF9F6]">
                    Open
                    <span className="transition-transform group-hover:translate-x-1">
                      →
                    </span>
                  </span>
                </div>

                {/* TITLE */}
                <div className="mt-7">
                  <h3 className="font-bebas text-3xl tracking-wide uppercase text-black">
                    {c.title}
                  </h3>

                  <p className="mt-1 text-sm leading-relaxed text-black/65">
                    {c.desc}
                  </p>
                </div>

                {/* COUNT */}
                <div className="mt-8 flex items-end justify-between border-t border-black/10 pt-5">
                  <div className="flex items-baseline gap-3">
                    {loading ? (
                      <div className="h-11 w-24 animate-pulse rounded-lg bg-[#EFECE4]" />
                    ) : (
                      <span className="font-bebas text-5xl tracking-wide text-black tabular-nums">
                        {c.count ?? "—"}
                      </span>
                    )}

                    <span className="text-xs font-mono font-semibold uppercase tracking-[0.2em] text-black/55">
                      {"metaLabel" in c && c.metaLabel ? c.metaLabel : "Total"}
                    </span>
                  </div>

                  <span className="text-2xl text-black/40 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-black">
                    ↗
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </section>
      </div>
    </main>
  );
}
