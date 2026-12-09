import React, { Suspense } from "react";
import type { Metadata } from "next";
import CheckoutPageClient from "@/app/components/CheckoutPageClient";

export const metadata: Metadata = {
  title: "Checkout | Street 11 Store",
  description:
    "Complete your Street 11 Store order with delivery details, automatic shipping calculation, and India or International checkout.",
};

function CheckoutPageSkeleton() {
  return (
    <div className="min-h-screen bg-[#F7F5F0] text-black">
      <section className="border-b border-black/15 bg-[#EFECE4]/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-pulse">
          <div className="h-6 w-48 rounded-full bg-black/10 mb-3" />
          <div className="h-14 w-56 rounded-xl bg-black/10 mb-2" />
          <div className="h-4 w-80 max-w-full rounded bg-black/10" />
        </div>
      </section>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 animate-pulse">
          <div className="lg:col-span-7 h-[520px] rounded-2xl bg-white border border-black/15" />
          <div className="lg:col-span-5 h-[420px] rounded-2xl bg-white border border-black/15" />
        </div>
      </section>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<CheckoutPageSkeleton />}>
      <CheckoutPageClient />
    </Suspense>
  );
}
