"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "@/app/lib/firebase";
import Loading from "@/app/components/loading";
import {
  formatOfferDiscountShort,
  formatOfferScopeLabel,
  formatOfferTypeLabel,
  getOfferBadgeLabel,
  getOfferRuntimeStatus,
  getOfferThemeConfig,
  type AdminOfferRecord,
  type OfferRuntimeStatus,
} from "@/app/types/offer";

type FilterTab = "all" | OfferRuntimeStatus;

function statusPillClass(status: OfferRuntimeStatus): string {
  switch (status) {
    case "active":
      return "border-emerald-300 bg-emerald-50 text-emerald-800";
    case "scheduled":
      return "border-blue-300 bg-blue-50 text-blue-800";
    case "expired":
      return "border-amber-300 bg-amber-50 text-amber-800";
    case "exhausted":
      return "border-purple-300 bg-purple-50 text-purple-800";
    case "inactive":
    default:
      return "border-black/20 bg-[#EFECE4] text-black/70";
  }
}

export default function AdminOffersPage() {
  const router = useRouter();
  const [offers, setOffers] = useState<AdminOfferRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [tab, setTab] = useState<FilterTab>("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadOffers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const user = auth.currentUser;
      if (!user) {
        router.replace("/adminLogin");
        return;
      }
      const token = await user.getIdToken(true);
      const res = await fetch("/api/admin/offers", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (res.status === 401 || res.status === 403) {
        await signOut(auth);
        router.replace("/adminLogin");
        return;
      }
      const data = (await res.json().catch(() => null)) as {
        success?: boolean;
        offers?: AdminOfferRecord[];
        error?: string;
      } | null;
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || "Failed to load offers.");
      }
      setOffers(data.offers ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load offers.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.replace("/adminLogin");
      } else {
        void loadOffers();
      }
    });
    return () => unsub();
  }, [router, loadOffers]);

  const handleToggleActive = async (offer: AdminOfferRecord) => {
    const user = auth.currentUser;
    if (!user || busyId) return;
    setBusyId(offer.id);
    setError(null);
    setMessage(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `/api/admin/offers/${encodeURIComponent(offer.id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ isActive: !offer.isActive }),
        }
      );
      const data = (await res.json().catch(() => null)) as {
        success?: boolean;
        offer?: AdminOfferRecord;
        message?: string;
        error?: string;
      } | null;
      if (!res.ok || !data?.success || !data.offer) {
        throw new Error(data?.error || "Failed to update offer status.");
      }
      setOffers((prev) =>
        prev.map((item) => (item.id === offer.id ? data.offer! : item))
      );
      setMessage(data.message || "Offer updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (offer: AdminOfferRecord) => {
    if (
      !window.confirm(
        `Delete offer "${offer.title}"? This will immediately remove it from the storefront.`
      )
    ) {
      return;
    }
    const user = auth.currentUser;
    if (!user || busyId) return;
    setBusyId(offer.id);
    setError(null);
    setMessage(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `/api/admin/offers/${encodeURIComponent(offer.id)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: string;
      } | null;
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || "Failed to delete offer.");
      }
      setOffers((prev) => prev.filter((item) => item.id !== offer.id));
      setMessage(`Deleted "${offer.title}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusyId(null);
    }
  };

  const enriched = useMemo(() => {
    return offers.map((offer) => ({
      offer,
      status: getOfferRuntimeStatus(offer),
    }));
  }, [offers]);

  const counts = useMemo(() => {
    const c = {
      all: enriched.length,
      active: 0,
      scheduled: 0,
      expired: 0,
      inactive: 0,
      exhausted: 0,
      redemptions: 0,
    };
    for (const row of enriched) {
      c[row.status] += 1;
      c.redemptions += row.offer.usageCount;
    }
    return c;
  }, [enriched]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched.filter(({ offer, status }) => {
      if (tab !== "all" && status !== tab) return false;
      if (!q) return true;
      const haystack = [
        offer.title,
        offer.subtitle,
        offer.customLabel,
        offer.offerType,
        offer.couponCode || "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [enriched, tab, search]);

  if (loading) return <Loading message="Loading offers..." />;

  return (
    <main className="min-h-screen bg-[#F7F5F0] text-black px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-7">
        {/* HEADER */}
        <header className="flex flex-col gap-5 border-b border-black/15 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2.5">
              <Image
                src="/logo2.png"
                alt="Street 11 Store"
                width={80}
                height={40}
                className="h-6 w-auto object-contain"
              />
              <span className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-black/65">
                Promotions &amp; Offers
              </span>
            </div>
            <h1 className="font-bebas text-4xl sm:text-5xl uppercase tracking-wide leading-none">
              Manage Offers
            </h1>
            <p className="mt-2 text-sm text-black/65">
              Create seasonal sales, flash deals, festival promos, coupon codes, and storefront banners.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/admin"
              className="px-4 py-2.5 rounded-xl border border-black/20 bg-white hover:border-black text-sm font-semibold transition"
            >
              Dashboard
            </Link>
            <button
              type="button"
              onClick={() => void loadOffers()}
              className="px-4 py-2.5 rounded-xl border border-black/20 bg-white hover:border-black text-sm font-semibold transition cursor-pointer"
            >
              Refresh
            </button>
            <Link
              href="/admin/offers/new"
              className="px-5 py-2.5 rounded-xl border-2 border-black bg-black text-[#FAF9F6] hover:bg-neutral-800 font-bebas text-xl uppercase tracking-wider transition"
            >
              + Create Offer
            </Link>
          </div>
        </header>

        {/* STATS */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Active Live", value: counts.active },
            { label: "Scheduled", value: counts.scheduled },
            { label: "Total Offers", value: counts.all },
            { label: "Redemptions", value: counts.redemptions },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-black/15 bg-white p-4 sm:p-5"
            >
              <p className="font-mono text-[10px] uppercase tracking-widest text-black/55">
                {stat.label}
              </p>
              <p className="mt-1 font-bebas text-4xl text-black tabular-nums leading-none">
                {stat.value}
              </p>
            </div>
          ))}
        </section>

        {/* MESSAGES */}
        {error && (
          <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}
        {message && (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-800">
            {message}
          </div>
        )}

        {/* FILTERS */}
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: "all", label: `All (${counts.all})` },
                { key: "active", label: `Active (${counts.active})` },
                { key: "scheduled", label: `Scheduled (${counts.scheduled})` },
                { key: "inactive", label: `Paused (${counts.inactive})` },
                { key: "expired", label: `Expired (${counts.expired})` },
              ] as { key: FilterTab; label: string }[]
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-mono font-bold uppercase border transition cursor-pointer ${
                  tab === t.key
                    ? "bg-black text-[#FAF9F6] border-black"
                    : "bg-white text-black border-black/15 hover:border-black"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title or coupon code..."
            className="sm:w-64 rounded-xl border border-black/20 bg-white px-4 py-2 text-sm outline-none focus:border-black"
          />
        </div>

        {/* LIST */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-black/20 bg-white p-12 text-center space-y-4">
            <h2 className="font-bebas text-3xl uppercase tracking-wide">
              No Offers Found
            </h2>
            <p className="text-sm text-black/65 max-w-md mx-auto">
              Create your first seasonal sale, flash deal, festival offer, or promo code to boost conversions across Street 11 Store.
            </p>
            <Link
              href="/admin/offers/new"
              className="inline-flex items-center px-6 py-3 rounded-xl bg-black text-[#FAF9F6] font-bebas text-xl uppercase tracking-wider hover:bg-neutral-800"
            >
              + Create First Offer
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map(({ offer, status }) => {
              const theme = getOfferThemeConfig(offer.accentTheme);
              const badge = getOfferBadgeLabel(offer);
              const discountText = formatOfferDiscountShort(offer);
              const isBusy = busyId === offer.id;

              return (
                <article
                  key={offer.id}
                  className="rounded-2xl border border-black/15 bg-white p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center gap-5 justify-between"
                >
                  <div className="space-y-2.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full border font-mono text-[10px] font-bold uppercase tracking-wider ${statusPillClass(
                          status
                        )}`}
                      >
                        {status}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full border font-mono text-[10px] font-bold uppercase tracking-wider ${theme.badgeClass}`}
                      >
                        {badge}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full border border-black/15 bg-[#FAF9F6] font-mono text-[10px] font-bold uppercase tracking-wider text-black">
                        {formatOfferTypeLabel(offer.offerType)}
                      </span>
                      {offer.discountType !== "none" && (
                        <span className="px-2.5 py-0.5 rounded-full bg-black text-[#FAF9F6] font-mono text-[10px] font-bold uppercase">
                          {discountText}
                          {offer.maxDiscountAmount
                            ? ` (up to ₹${offer.maxDiscountAmount})`
                            : ""}
                        </span>
                      )}
                      {offer.applyMode === "coupon" && offer.couponCode && (
                        <span className="px-2.5 py-0.5 rounded-md border border-dashed border-black font-mono text-[10px] font-bold uppercase tracking-widest">
                          CODE: {offer.couponCode}
                        </span>
                      )}
                    </div>

                    <div>
                      <h2 className="font-bebas text-2xl sm:text-3xl uppercase tracking-wide text-black leading-tight">
                        {offer.title}
                      </h2>
                      {offer.subtitle && (
                        <p className="text-xs sm:text-sm text-black/65 mt-0.5">
                          {offer.subtitle}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono text-black/60">
                      <span>{formatOfferScopeLabel(offer)}</span>
                      {offer.minOrderValue && (
                        <span>
                          Min order: ₹{offer.minOrderValue.toLocaleString("en-IN")}
                        </span>
                      )}
                      <span>
                        Used: {offer.usageCount}
                        {offer.usageLimit ? ` / ${offer.usageLimit}` : ""}
                      </span>
                      <span>
                        {offer.showInBanner ? "Banner ✓" : "Banner —"} ·{" "}
                        {offer.showInMarquee ? "Ticker ✓" : "Ticker —"}
                      </span>
                      {offer.endsAt && (
                        <span>
                          Ends: {new Date(offer.endsAt).toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleToggleActive(offer)}
                      className={`px-3.5 py-2 rounded-xl border text-xs font-mono font-bold uppercase transition cursor-pointer disabled:opacity-50 ${
                        offer.isActive
                          ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                          : "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                      }`}
                    >
                      {offer.isActive ? "Pause" : "Activate"}
                    </button>

                    <Link
                      href={`/admin/offers/${encodeURIComponent(offer.id)}`}
                      className="px-4 py-2 rounded-xl border border-black/20 bg-[#FAF9F6] hover:border-black text-xs font-mono font-bold uppercase transition"
                    >
                      Edit
                    </Link>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDelete(offer)}
                      className="px-3.5 py-2 rounded-xl border border-red-300 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-mono font-bold uppercase transition cursor-pointer disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
