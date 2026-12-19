"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/app/lib/firebase";
import Loading from "@/app/components/loading";
import OfferForm from "@/app/components/admin/OfferForm";
import type { AdminOfferRecord } from "@/app/types/offer";

export default function AdminEditOfferPage() {
  return (
    <Suspense fallback={<Loading message="Loading offer..." />}>
      <AdminEditOfferClient />
    </Suspense>
  );
}

function AdminEditOfferClient() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const offerId = params.id;

  const [offer, setOffer] = useState<AdminOfferRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOffer = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const user = auth.currentUser;
      if (!user) {
        router.replace("/adminLogin");
        return;
      }
      const token = await user.getIdToken();
      const res = await fetch(
        `/api/admin/offers/${encodeURIComponent(offerId)}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        }
      );
      const data = (await res.json().catch(() => null)) as {
        success?: boolean;
        offer?: AdminOfferRecord;
        error?: string;
      } | null;
      if (!res.ok || !data?.success || !data.offer) {
        throw new Error(data?.error || "Offer not found.");
      }
      setOffer(data.offer);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load offer.");
    } finally {
      setLoading(false);
    }
  }, [offerId, router]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.replace("/adminLogin");
      } else {
        void loadOffer();
      }
    });
    return () => unsub();
  }, [router, loadOffer]);

  if (loading) return <Loading message="Loading offer..." />;

  if (!offer) {
    return (
      <main className="min-h-screen bg-[#F7F5F0] text-black px-4 py-12">
        <div className="mx-auto max-w-xl rounded-2xl border border-black/15 bg-white p-8 text-center space-y-4">
          <h1 className="font-bebas text-3xl uppercase">Offer Not Found</h1>
          <p className="text-sm text-black/65">{error}</p>
          <Link
            href="/admin/offers"
            className="inline-flex px-5 py-2.5 rounded-xl bg-black text-[#FAF9F6] text-sm font-semibold"
          >
            Back to Offers
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F7F5F0] text-black px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-7">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-black/15 pb-6">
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
                Edit Promotion • {offer.usageCount} Redemptions
              </span>
            </div>
            <h1 className="font-bebas text-4xl sm:text-5xl uppercase tracking-wide leading-none">
              {offer.title}
            </h1>
          </div>
          <Link
            href="/admin/offers"
            className="px-4 py-2.5 rounded-xl border border-black/20 bg-white hover:border-black text-sm font-semibold transition"
          >
            Back to Offers
          </Link>
        </header>

        <OfferForm mode="edit" initialOffer={offer} />
      </div>
    </main>
  );
}
