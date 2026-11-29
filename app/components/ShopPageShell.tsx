import React, { Suspense } from "react";
import ShopCollectionClient from "@/app/components/ShopCollectionClient";
import { getInitial } from "@/app/lib/shopProductsServer";
import {
  INITIAL_PAGE_SIZE,
  normalizeShopFilters,
  type ShopPageResponse,
} from "@/app/types/shop";

export type ShopSearchParams = Promise<{
  method?: string | string[];
  minPrice?: string | string[];
  maxPrice?: string | string[];
  search?: string | string[];
  sleeve?: string | string[];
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

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="hidden lg:block w-72 h-[480px] rounded-2xl bg-white border border-black/10 animate-pulse" />
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-white border border-black/10 p-4 space-y-4 animate-pulse"
              >
                <div className="aspect-[4/5] rounded-xl bg-[#EFECE4]" />
                <div className="h-5 bg-[#EFECE4] rounded w-3/4" />
                <div className="h-4 bg-[#EFECE4] rounded w-1/2" />
                <div className="h-10 bg-[#EFECE4] rounded-lg" />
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
    method: firstParam(resolved.method),
    minPrice: firstParam(resolved.minPrice),
    maxPrice: firstParam(resolved.maxPrice),
    search: firstParam(resolved.search),
    sleeve: firstParam(resolved.sleeve),
  });

  let initialData: ShopPageResponse;

  try {
    initialData = await getInitial(initialFilters);
  } catch (error) {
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
