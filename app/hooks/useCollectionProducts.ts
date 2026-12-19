"use client";

import { useMemo } from "react";
import {
  useInfiniteQuery,
  type InfiniteData,
} from "@tanstack/react-query";
import {
  isCacheableShopFilters,
  normalizeShopFilters,
  type CustomizationFilter,
  type SectionFilter,
  type ShopFilterState,
  type ShopPageResponse,
  type ShopProduct,
  type SleeveFilter,
} from "@/app/types/shop";

export interface DraftFilterValues {
  section: SectionFilter;
  method: CustomizationFilter;
  minPrice: string;
  maxPrice: string;
  sleeve: SleeveFilter;
  onSale: boolean;
}

export function buildShopSearchParams(
  filters: ShopFilterState,
  cursor?: string | null
): URLSearchParams {
  const params = new URLSearchParams();

  if (filters.section && filters.section !== "all") {
    params.set("section", filters.section);
  }
  if (filters.method && filters.method !== "all") {
    params.set("method", filters.method);
  }
  if (filters.minPrice !== null) {
    params.set("minPrice", String(filters.minPrice));
  }
  if (filters.maxPrice !== null) {
    params.set("maxPrice", String(filters.maxPrice));
  }
  if (filters.search) {
    params.set("search", filters.search);
  }
  if (filters.sleeve && filters.sleeve !== "all") {
    params.set("sleeve", filters.sleeve);
  }
  if (filters.offer) {
    params.set("offer", filters.offer);
  }
  if (filters.onSale) {
    params.set("onSale", "true");
  }
  if (cursor) {
    params.set("cursor", cursor);
  }

  return params;
}

export function getCollectionQueryKey(filters: ShopFilterState) {
  return [
    "collection-products",
    {
      section: filters.section,
      method: filters.method,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      search: filters.search,
      sleeve: filters.sleeve,
      offer: filters.offer,
      onSale: filters.onSale,
    },
  ] as const;
}

export function areFiltersEqual(
  a: ShopFilterState,
  b: ShopFilterState
): boolean {
  return (
    a.section === b.section &&
    a.method === b.method &&
    a.minPrice === b.minPrice &&
    a.maxPrice === b.maxPrice &&
    a.search === b.search &&
    a.sleeve === b.sleeve &&
    a.offer === b.offer &&
    a.onSale === b.onSale
  );
}

/**
 * Client-side filter handler function.
 * Normalizes staged filter values (section, customization method, price range, sleeve)
 * and merges them with the active search term only when Apply is clicked.
 */
export function handleFiltering(
  draftFilters: DraftFilterValues,
  committedSearch: string,
  committedOffer = ""
): ShopFilterState {
  return normalizeShopFilters({
    section: draftFilters.section,
    method: draftFilters.method,
    minPrice: draftFilters.minPrice,
    maxPrice: draftFilters.maxPrice,
    sleeve: draftFilters.sleeve,
    search: committedSearch,
    offer: committedOffer,
    onSale: draftFilters.onSale,
  });
}

async function fetchCollectionPage(
  filters: ShopFilterState,
  cursor: string | null
): Promise<ShopPageResponse> {
  const params = buildShopSearchParams(filters, cursor);
  const queryString = params.toString();
  const url = queryString ? `/api/shop?${queryString}` : "/api/shop";
  const isCacheablePreset = !cursor && isCacheableShopFilters(filters);

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    ...(isCacheablePreset ? {} : { cache: "no-store" as const }),
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch products (HTTP ${response.status})`);
  }

  const data = (await response.json()) as ShopPageResponse;
  if (!data.success) {
    throw new Error("Unable to load products from the store.");
  }

  return data;
}

/**
 * TanStack Query hook for the shop/collection page.
 * - Initial load fetches 15 products
 * - Each Show More click loads +8 products via Firestore cursor pagination
 * - Standalone homepage/shop landing views (default, full/half/five sleeve,
 *   normal/kids/imported without secondary filters) are cached client-side;
 *   combined filters, price/method/search/offer filters, and pagination
 *   bypass cache and always fetch fresh results.
 */
export function useCollectionProducts(
  filters: ShopFilterState,
  initialServerData?: ShopPageResponse,
  options?: { allowInitialServerData?: boolean }
) {
  const isCacheablePreset = isCacheableShopFilters(filters);
  const allowInitial = options?.allowInitialServerData ?? true;

  const matchesInitial = Boolean(
    allowInitial &&
      initialServerData &&
      initialServerData.success &&
      areFiltersEqual(filters, initialServerData.appliedFilters)
  );

  const initialInfiniteData:
    | InfiniteData<ShopPageResponse, string | null>
    | undefined = matchesInitial && initialServerData
    ? {
        pages: [initialServerData],
        pageParams: [null],
      }
    : undefined;

  const query = useInfiniteQuery<
    ShopPageResponse,
    Error,
    InfiniteData<ShopPageResponse, string | null>,
    ReturnType<typeof getCollectionQueryKey>,
    string | null
  >({
    queryKey: getCollectionQueryKey(filters),
    initialPageParam: null,
    queryFn: ({ pageParam }) => fetchCollectionPage(filters, pageParam),
    getNextPageParam: (lastPage) =>
      lastPage.hasMore && lastPage.nextCursor ? lastPage.nextCursor : undefined,
    initialData: initialInfiniteData,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    staleTime: isCacheablePreset ? 5 * 60 * 1000 : 0,
    gcTime: isCacheablePreset ? 30 * 60 * 1000 : 0,
  });

  const products = useMemo<ShopProduct[]>(() => {
    if (!query.data?.pages) return [];
    const seenIds = new Set<string>();
    const list: ShopProduct[] = [];

    for (const page of query.data.pages) {
      for (const item of page.products) {
        if (!seenIds.has(item.id)) {
          seenIds.add(item.id);
          list.push(item);
        }
      }
    }

    return list;
  }, [query.data]);

  return {
    products,
    hasMore: Boolean(query.hasNextPage),
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isFetchingNextPage: query.isFetchingNextPage,
    isError: query.isError,
    error: query.error,
    loadMore: query.fetchNextPage,
    refetch: query.refetch,
    totalLoaded: products.length,
    pagesLoaded: query.data?.pages.length ?? 0,
  };
}
