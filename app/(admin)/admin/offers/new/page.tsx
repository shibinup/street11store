"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/app/lib/firebase";
import Loading from "@/app/components/loading";
import OfferForm from "@/app/components/admin/OfferForm";

export default function AdminNewOfferPage() {
  const router = useRouter();
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.replace("/adminLogin");
      } else {
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, [router]);

  if (authLoading) return <Loading />;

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
                New Promotion
              </span>
            </div>
            <h1 className="font-bebas text-4xl sm:text-5xl uppercase tracking-wide leading-none">
              Create Offer
            </h1>
            <p className="mt-2 text-sm text-black/65">
              Launch a seasonal sale, festival discount, flash deal, coupon code, or announcement banner.
            </p>
          </div>
          <Link
            href="/admin/offers"
            className="px-4 py-2.5 rounded-xl border border-black/20 bg-white hover:border-black text-sm font-semibold transition"
          >
            Back to Offers
          </Link>
        </header>

        <OfferForm mode="create" />
      </div>
    </main>
  );
}
