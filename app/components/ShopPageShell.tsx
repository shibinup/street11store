import React, { Suspense } from "react";
import ShopCollectionClient from "@/app/components/ShopCollectionClient";
import { getInitial } from "@/app/lib/shopProductsServer";
import {
  INITIAL_PAGE_SIZE,
  normalizeShopFilters,
  type ShopPageResponse,
} from "@/app/types/shop";
import { unstable_rethrow } from "next/navigation";
export type ShopSearchParams = Promise<{
  section?: string | string[];
  method?: string | string[];
  minPrice?: string | string[];
  maxPrice?: string | string[];
  search?: string | string[];
  sleeve?: string | string[];
  offer?: string | string[];
  onSale?: string | string[];
}>;

function firstParam(val?: string | string[]): string | undefined {
  if (Array.isArray(val)) return val[0];
  return val;
}

export function ShopPageSkeleton() {
  return (
    <div className="min-h-screen bg-[#F7F5F0] text-black">
      <section className="border-b border-black/15 bg-[#EFECE4]/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-pulse">
          <div className="h-6 w-44 rounded-full bg-black/10 mb-4" />
          <div className="h-14 w-80 max-w-full rounded-xl bg-black/10 mb-3" />
          <div className="h-4 w-96 max-w-full rounded bg-black/10" />
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10">
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
          <div className="hidden lg:block w-68 h-[460px] rounded-2xl bg-white border border-black/10 animate-pulse shrink-0" />
          <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-xl sm:rounded-2xl bg-white border border-black/10 p-2.5 sm:p-3.5 space-y-2.5 animate-pulse"
              >
                <div className="aspect-[4/5] rounded-lg sm:rounded-xl bg-[#EFECE4]" />
                <div className="h-4 bg-[#EFECE4] rounded w-3/4" />
                <div className="h-3 bg-[#EFECE4] rounded w-1/2" />
                <div className="h-8 bg-[#EFECE4] rounded-lg" />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

async function ShopDataLoader({
  searchParams,
}: {
  searchParams: ShopSearchParams;
}) {
  const resolved = await searchParams;

  const initialFilters = normalizeShopFilters({
    section: firstParam(resolved.section),
    method: firstParam(resolved.method),
    minPrice: firstParam(resolved.minPrice),
    maxPrice: firstParam(resolved.maxPrice),
    search: firstParam(resolved.search),
    sleeve: firstParam(resolved.sleeve),
    offer: firstParam(resolved.offer),
    onSale: firstParam(resolved.onSale),
  });

  let initialData: ShopPageResponse;

  try {
    initialData = await getInitial(initialFilters);
  } catch (error) {
    unstable_rethrow(error); // NEW
    console.error("SHOP_SSR_INITIAL_ERROR:", error);
    initialData = {
      success: false,
      products: [],
      nextCursor: null,
      hasMore: false,
      count: 0,
      pageSize: INITIAL_PAGE_SIZE,
      fetchedAt: 0,
      appliedFilters: initialFilters,
      source: "fallback",
    };
  }

  return (
    <ShopCollectionClient
      initialFilters={initialFilters}
      initialData={initialData}
    />
  );
}
export default function ShopPageShell({
  searchParams,
}: {
  searchParams: ShopSearchParams;
}) {
  return (
    <Suspense fallback={<ShopPageSkeleton />}>
      <ShopDataLoader searchParams={searchParams} />
    </Suspense>
  );
}
