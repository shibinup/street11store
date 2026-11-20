"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { onAuthStateChanged,signOut } from "firebase/auth";
import { auth } from "@/app/lib/firebase";
import Loading from "@/app/components/loading";


type Stats = { products: number; orders: number };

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
      if (!user) {
        console.log("!user called so routed back")
        router.replace("/adminLogin")
        ;}

      else {loadStats();}
    });
    return () => unsub();
  }, [router, loadStats]);

  const cards = [
    {
      title: "Products",
      href: "/admin/products",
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
  ];
  const handleSignOut = async () => {
  try {
    await signOut(auth);
    router.replace("/adminLogin"); // Change if your login route differs
  } catch (error) {
    console.error("Sign out failed:", error);
  }
};


if(loading) return <Loading/>
return (
  <main className="relative min-h-screen overflow-hidden bg-[#090909] text-white">

    {/* Background decoration */}
    <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-yellow-400/[0.07] blur-[120px]" />

    <div className="relative mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">

      {/* HEADER */}
      <header className="mb-10 flex flex-col gap-6 border-b border-white/10 pb-7 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-yellow-400 shadow-[0_0_12px_#facc15]" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-yellow-400">
              Administration
            </span>
          </div>

          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
            Street11Store
            <span className="ml-2 text-yellow-400">Admin.</span>
          </h1>

          <p className="mt-2 text-sm text-neutral-400">
            Manage your store, products and orders from one place.
          </p>
        </div>

        {/* ACTION BUTTONS */}
        <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center">

          <button
            onClick={loadStats}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-semibold transition hover:border-yellow-400/40 hover:bg-yellow-400/10 disabled:opacity-50"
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
            className="flex items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-400 transition hover:border-red-500/50 hover:bg-red-500/20"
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
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
            Dashboard Overview
          </h2>
          <p className="mt-1 text-sm text-neutral-500">
            Here's what's happening with your store.
          </p>
        </div>

        <span className="hidden rounded-full border border-yellow-400/20 bg-yellow-400/10 px-3 py-1.5 text-xs font-medium text-yellow-400 sm:inline-flex">
          Store Dashboard
        </span>
      </div>

      {/* ERROR */}
      {error && (
        <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          <span className="text-lg">!</span>
          {error}
        </div>
      )}

      {/* STATISTIC CARDS */}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2">

        {cards.map((c) => {
          const isYellow = /product|order/i.test(c.title);

          return (
            <Link
              key={c.title}
              href={c.href}
              className={`group relative overflow-hidden rounded-2xl border p-6 transition-all duration-300 hover:-translate-y-1 sm:p-8 ${
                isYellow
                  ? "border-yellow-400/30 bg-gradient-to-br from-[#24200d] via-[#15140e] to-[#111111] hover:border-yellow-400/70 hover:shadow-[0_10px_40px_rgba(250,204,21,0.10)]"
                  : "border-white/10 bg-gradient-to-br from-[#191919] to-[#101010] hover:border-white/30 hover:shadow-xl"
              }`}
            >

              {/* Decorative background glow */}
              <div
                className={`pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full blur-3xl transition-opacity duration-300 group-hover:opacity-100 ${
                  isYellow
                    ? "bg-yellow-400/10 opacity-60"
                    : "bg-white/5 opacity-40"
                }`}
              />

              <div className="relative">

                {/* ICON AND OPEN */}
                <div className="flex items-start justify-between">

                  <div
                    className={`rounded-2xl p-4 transition-transform duration-300 group-hover:scale-110 ${
                      isYellow
                        ? "bg-yellow-400 text-black"
                        : "bg-white/10 text-white"
                    }`}
                  >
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

                  <span
                    className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      isYellow
                        ? "bg-yellow-400/10 text-yellow-400 group-hover:bg-yellow-400 group-hover:text-black"
                        : "bg-white/5 text-neutral-400 group-hover:bg-white/10 group-hover:text-white"
                    }`}
                  >
                    Open
                    <span className="transition-transform group-hover:translate-x-1">
                      →
                    </span>
                  </span>

                </div>

                {/* TITLE */}
                <div className="mt-7">
                  <h3
                    className={`text-xl font-bold ${
                      isYellow ? "text-yellow-400" : "text-white"
                    }`}
                  >
                    {c.title}
                  </h3>

                  <p className="mt-2 text-sm leading-relaxed text-neutral-400">
                    {c.desc}
                  </p>
                </div>

                {/* COUNT */}
                <div className="mt-8 flex items-end justify-between border-t border-white/10 pt-5">

                  <div className="flex items-baseline gap-3">

                    {loading ? (
                      <div className="h-11 w-24 animate-pulse rounded-lg bg-white/10" />
                    ) : (
                      <span
                        className={`text-5xl font-black tracking-tight tabular-nums ${
                          isYellow ? "text-yellow-400" : "text-white"
                        }`}
                      >
                        {c.count ?? "—"}
                      </span>
                    )}

                    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">
                      Total
                    </span>

                  </div>

                  <span
                    className={`text-2xl transition-transform duration-300 group-hover:translate-x-1 ${
                      isYellow ? "text-yellow-400/50" : "text-white/20"
                    }`}
                  >
                    ↗
                  </span>

                </div>

              </div>
            </Link>
          );
        })}

      </section>

      {/* FOOTER */}
    
    </div>
  </main>
)
}
