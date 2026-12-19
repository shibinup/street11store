"use client";

import React, { createContext, useCallback, useContext, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { getProductOfferPricing } from "@/app/lib/offersEngine";
import type { ProductOfferPricing, PublicOffer } from "@/app/types/offer";

interface OffersContextValue {
  offers: PublicOffer[];
  bannerOffers: PublicOffer[];
  marqueeOffers: PublicOffer[];
  isLoading: boolean;
  refetchOffers: () => void;
  getPricingForProduct: (product: {
    id: string;
    price: number;
    section?: string | null;
    customizationMethod?: string | null;
    sleeveVariant?: string | null;
  }) => ProductOfferPricing;
  getOfferById: (id: string) => PublicOffer | null;
}

const OffersContext = createContext<OffersContextValue | null>(null);

async function fetchActiveOffers(): Promise<PublicOffer[]> {
  const res = await fetch("/api/offers", {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    return [];
  }
  const data = (await res.json().catch(() => null)) as {
    success?: boolean;
    offers?: PublicOffer[];
  } | null;
  if (!data?.success || !Array.isArray(data.offers)) {
    return [];
  }
  return data.offers;
}

export function OffersProvider({ children }: { children: React.ReactNode }) {
  const query = useQuery<PublicOffer[]>({
    queryKey: ["public-active-offers"],
    queryFn: fetchActiveOffers,
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const offers = useMemo(() => query.data ?? [], [query.data]);

  const bannerOffers = useMemo(
    () => offers.filter((offer) => offer.showInBanner),
    [offers]
  );

  const marqueeOffers = useMemo(
    () => offers.filter((offer) => offer.showInMarquee),
    [offers]
  );

  const getPricingForProduct = useCallback(
    (product: {
      id: string;
      price: number;
      section?: string | null;
      customizationMethod?: string | null;
      sleeveVariant?: string | null;
    }) => getProductOfferPricing(product, offers),
    [offers]
  );

  const getOfferById = useCallback(
    (id: string) => {
      if (!id) return null;
      return offers.find((o) => o.id === id) ?? null;
    },
    [offers]
  );

  const refetchOffers = useCallback(() => {
    void query.refetch();
  }, [query]);

  const value = useMemo<OffersContextValue>(
    () => ({
      offers,
      bannerOffers,
      marqueeOffers,
      isLoading: query.isLoading,
      refetchOffers,
      getPricingForProduct,
      getOfferById,
    }),
    [
      offers,
      bannerOffers,
      marqueeOffers,
      query.isLoading,
      refetchOffers,
      getPricingForProduct,
      getOfferById,
    ]
  );

  return (
    <OffersContext.Provider value={value}>{children}</OffersContext.Provider>
  );
}

export function useOffers(): OffersContextValue {
  const ctx = useContext(OffersContext);
  if (!ctx) {
    throw new Error("useOffers must be used within an OffersProvider");
  }
  return ctx;
}
