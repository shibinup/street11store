"use client";

import React, { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ArrowIcon, CloseIcon, SearchIcon } from "@/app/components/icons";
import { useOffers } from "@/app/components/OffersProvider";
import {
  formatOfferDiscountShort,
  getOfferBadgeLabel,
  getOfferThemeConfig,
} from "@/app/types/offer";
import {
  areFiltersEqual,
  buildShopSearchParams,
  handleFiltering,
  useCollectionProducts,
  type DraftFilterValues,
} from "@/app/hooks/useCollectionProducts";
import {
  DEFAULT_SHOP_FILTERS,
  formatCustomizationMethod,
  formatProductSection,
  isDefaultShopFilters,
  normalizeShopFilters,
  type CustomizationFilter,
  type SectionFilter,
  type ShopFilterState,
  type ShopPageResponse,
  type SleeveFilter,
} from "@/app/types/shop";

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1517466787929-bc90951d0974?q=80&w=800&auto=format&fit=crop";

const SECTION_OPTIONS: {
  value: SectionFilter;
  label: string;
}[] = [
  { value: "all", label: "All Sections" },
  { value: "normal", label: "Normal" },
  { value: "kids", label: "Kids Section" },
  { value: "imported", label: "Imported Kits" },
];

const CUSTOMIZATION_OPTIONS: {
  value: CustomizationFilter;
  label: string;
  hint: string;
  sections: ("normal" | "kids" | "imported")[];
}[] = [
  {
    value: "all",
    label: "All",
    hint: "Every vault kit & piece",
    sections: ["normal", "kids", "imported"],
  },
  {
    value: "embroidery",
    label: "Embroidery",
    hint: "High-density stitched crest",
    sections: ["normal", "kids"],
  },
  {
    value: "sublimation",
    label: "Sublimation",
    hint: "Fade-proof all-over print",
    sections: ["normal", "kids"],
  },
  {
    value: "normal",
    label: "Normal",
    hint: "Standard matchday finish",
    sections: ["normal", "kids"],
  },
  {
    value: "player-version",
    label: "Player Version",
    hint: "Match-issue imported fit",
    sections: ["imported"],
  },
  {
    value: "master-edition",
    label: "Master Edition",
    hint: "Premium imported master grade",
    sections: ["imported"],
  },
  {
    value: "fan-edition",
    label: "Fan Edition",
    hint: "Classic imported supporter fit",
    sections: ["imported"],
  },
];

const SLEEVE_OPTIONS: { value: SleeveFilter; label: string }[] = [
  { value: "all", label: "All Cuts" },
  { value: "full-sleeve", label: "Full Sleeve" },
  { value: "half-sleeve", label: "Half Sleeve" },
  { value: "five-sleeve", label: "Five Sleeve" },
];

const PRICE_PRESETS: {
  label: string;
  min: string;
  max: string;
}[] = [
  { label: "All Prices", min: "", max: "" },
  { label: "Under ₹1,000", min: "", max: "1000" },
  { label: "₹1,000 – ₹2,000", min: "1000", max: "2000" },
  { label: "₹2,000+", min: "2000", max: "" },
];

interface ShopCollectionClientProps {
  initialFilters: ShopFilterState;
  initialData: ShopPageResponse;
}

function toDraftValues(filters: ShopFilterState): DraftFilterValues {
  return {
    section: filters.section,
    method: filters.method,
    minPrice: filters.minPrice !== null ? String(filters.minPrice) : "",
    maxPrice: filters.maxPrice !== null ? String(filters.maxPrice) : "",
    sleeve: filters.sleeve,
    onSale: filters.onSale,
  };
}

export default function ShopCollectionClient({
  initialFilters,
  initialData,
}: ShopCollectionClientProps) {
  void initialFilters;
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { getPricingForProduct, getOfferById } = useOffers();

  // Derive committed filters directly from live URL query params so any URL change
  // (from Home links, Navbar, Back/Forward, or Apply/Search) immediately syncs.
  const committedFilters = useMemo<ShopFilterState>(
    () =>
      normalizeShopFilters({
        section: searchParams.get("section"),
        method: searchParams.get("method"),
        minPrice: searchParams.get("minPrice"),
        maxPrice: searchParams.get("maxPrice"),
        search: searchParams.get("search"),
        sleeve: searchParams.get("sleeve"),
        offer: searchParams.get("offer"),
        onSale: searchParams.get("onSale"),
      }),
    [searchParams]
  );

  const activeOffer = committedFilters.offer
    ? getOfferById(committedFilters.offer)
    : null;

  // Track whether the user changed filters client-side since the last server initialData
  const [ssrDataRef, setSsrDataRef] = useState(initialData);
  const [hasClientNavigated, setHasClientNavigated] = useState(false);

  if (initialData !== ssrDataRef) {
    setSsrDataRef(initialData);
    setHasClientNavigated(false);
  }

  // Track last committed filters signature so draft inputs reset cleanly on URL changes
  const committedKey = useMemo(
    () =>
      JSON.stringify([
        committedFilters.section,
        committedFilters.method,
        committedFilters.minPrice,
        committedFilters.maxPrice,
        committedFilters.search,
        committedFilters.sleeve,
        committedFilters.offer,
        committedFilters.onSale,
      ]),
    [committedFilters]
  );
  const [lastSyncedKey, setLastSyncedKey] = useState(committedKey);

  // Staged filter inputs (only applied when clicking Apply button)
  const [draftFilters, setDraftFilters] = useState<DraftFilterValues>(() =>
    toDraftValues(committedFilters)
  );

  // Staged search input (only applied when clicking Search button / submitting form)
  const [searchInput, setSearchInput] = useState<string>(
    committedFilters.search
  );

  if (committedKey !== lastSyncedKey) {
    setLastSyncedKey(committedKey);
    setDraftFilters(toDraftValues(committedFilters));
    setSearchInput(committedFilters.search);
  }

  // Mobile filter drawer toggle
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileFiltersOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileFiltersOpen]);

  const allowInitialServerData =
    isDefaultShopFilters(committedFilters) || !hasClientNavigated;

  const {
    products,
    hasMore,
    isLoading,
    isFetching,
    isFetchingNextPage,
    isError,
    error,
    loadMore,
    refetch,
    totalLoaded,
  } = useCollectionProducts(committedFilters, initialData, {
    allowInitialServerData,
  });

  // Shallow-update URL query params so useSearchParams updates immediately
  // without triggering a redundant server RSC fetch alongside TanStack Query.
  const syncUrl = (nextFilters: ShopFilterState) => {
    const params = buildShopSearchParams(nextFilters);
    const qs = params.toString();
    const nextUrl = qs ? `${pathname}?${qs}` : pathname;
    const currentUrl = window.location.search
      ? `${window.location.pathname}${window.location.search}`
      : window.location.pathname;

    if (nextUrl === currentUrl) return;
    setHasClientNavigated(true);
    window.history.pushState(null, "", nextUrl);
  };

  // Detect whether draft filter controls differ from committed filters
  const hasUnappliedFilterChanges = useMemo(() => {
    const candidate = handleFiltering(
      draftFilters,
      committedFilters.search,
      committedFilters.offer
    );
    return (
      candidate.section !== committedFilters.section ||
      candidate.method !== committedFilters.method ||
      candidate.minPrice !== committedFilters.minPrice ||
      candidate.maxPrice !== committedFilters.maxPrice ||
      candidate.sleeve !== committedFilters.sleeve ||
      candidate.onSale !== committedFilters.onSale
    );
  }, [draftFilters, committedFilters]);

  const visibleCustomizationOptions = useMemo(() => {
    if (draftFilters.section === "all") {
      return CUSTOMIZATION_OPTIONS;
    }
    return CUSTOMIZATION_OPTIONS.filter((opt) =>
      opt.sections.includes(draftFilters.section as "normal" | "kids" | "imported")
    );
  }, [draftFilters.section]);

  // Apply filter button click handler
  const onApplyFilters = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const nextFilters = handleFiltering(
      draftFilters,
      committedFilters.search,
      committedFilters.offer
    );
    setDraftFilters(toDraftValues(nextFilters));
    setMobileFiltersOpen(false);
    if (!areFiltersEqual(nextFilters, committedFilters)) {
      syncUrl(nextFilters);
    }
  };

  // Search button click / submit handler (only queries on explicit submit)
  const onSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedSearch = searchInput.trim();

    if (trimmedSearch === committedFilters.search) {
      if (isError) {
        void refetch();
      }
      return;
    }

    const nextFilters: ShopFilterState = {
      ...committedFilters,
      search: trimmedSearch,
    };
    syncUrl(nextFilters);
  };

  // Clear search explicitly
  const onClearSearch = () => {
    setSearchInput("");
    if (committedFilters.search !== "") {
      const nextFilters: ShopFilterState = {
        ...committedFilters,
        search: "",
      };
      syncUrl(nextFilters);
    }
  };

  // Reset all filters & search back to default
  const onResetAll = () => {
    setSearchInput("");
    setDraftFilters(toDraftValues(DEFAULT_SHOP_FILTERS));
    setMobileFiltersOpen(false);
    if (!areFiltersEqual(committedFilters, DEFAULT_SHOP_FILTERS)) {
      syncUrl(DEFAULT_SHOP_FILTERS);
    }
  };

  const hasActiveFiltersOrSearch =
    committedFilters.section !== "all" ||
    committedFilters.method !== "all" ||
    committedFilters.minPrice !== null ||
    committedFilters.maxPrice !== null ||
    committedFilters.sleeve !== "all" ||
    committedFilters.search !== "" ||
    committedFilters.offer !== "" ||
    committedFilters.onSale;

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-black">
      {/* =========================================================
          COLLECTION HERO & SEARCH BAR
      ========================================================= */}
      <section className="border-b border-black/15 bg-[#EFECE4]/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              {activeOffer && (
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-block px-3 py-1 rounded-full border font-mono text-[10px] font-bold uppercase tracking-widest ${
                      getOfferThemeConfig(activeOffer.accentTheme).badgeClass
                    }`}
                  >
                    {getOfferBadgeLabel(activeOffer)} •{" "}
                    {formatOfferDiscountShort(activeOffer)}
                  </span>
                  {activeOffer.applyMode === "coupon" &&
                    activeOffer.couponCode && (
                      <span className="inline-block px-2.5 py-1 rounded-md border border-dashed border-black bg-white font-mono text-[10px] font-bold uppercase tracking-widest">
                        Code: {activeOffer.couponCode}
                      </span>
                    )}
                </div>
              )}
              <h1 className="font-bebas text-5xl sm:text-6xl lg:text-7xl uppercase tracking-wide text-black leading-[0.95]">
                {activeOffer
                  ? activeOffer.title
                  : committedFilters.onSale
                    ? "Live Offers & Sale"
                    : "Full Collection"}
              </h1>
              {activeOffer?.subtitle && (
                <p className="text-sm text-black/70">{activeOffer.subtitle}</p>
              )}
            </div>

            {/* SEARCH BAR (commits ONLY on Search button click / submit) */}
            <form
              onSubmit={onSearchSubmit}
              role="search"
              aria-label="Search collection"
              className="w-full lg:w-[460px]"
            >
              <label
                htmlFor="shop-search-input"
                className="block font-bebas text-sm uppercase tracking-widest text-black/70 mb-1.5"
              >
                Search Vault Kits
              </label>

              <div className="flex items-stretch gap-2">
                <div className="relative flex-1">
                  <SearchIcon className="w-4 h-4 text-black/50 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="shop-search-input"
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search jersey, retro, embroidery..."
                    className="w-full h-12 pl-10 pr-9 rounded-xl bg-white border-2 border-black/20 focus:border-black focus:outline-none text-sm text-black placeholder:text-black/45 font-sans transition-colors"
                  />
                  {searchInput && (
                    <button
                      type="button"
                      onClick={onClearSearch}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full hover:bg-[#EFECE4] flex items-center justify-center text-black/60 hover:text-black cursor-pointer"
                    >
                      ×
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  className="font-bebas px-6 h-12 rounded-xl bg-black text-[#FAF9F6] hover:bg-neutral-800 active:scale-[0.98] text-xl uppercase tracking-wider transition-all cursor-pointer shrink-0 border-2 border-black"
                >
                  Search
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* =========================================================
          MAIN SHOP WORKSPACE (FILTERS + GRID)
      ========================================================= */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10">
        {/* TOP UTILITY BAR (Sticky on mobile so Filter Kits stays visible while scrolling) */}
        <div className="sticky top-16 sm:top-20 z-30 lg:static bg-[#F7F5F0]/95 backdrop-blur-md lg:bg-transparent lg:backdrop-blur-none -mx-3 px-3 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 py-3 sm:py-3.5 lg:py-0 lg:pb-6 mb-5 sm:mb-8 border-b border-black/15 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              aria-expanded={mobileFiltersOpen}
              className="lg:hidden inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border-2 border-black text-black font-bebas text-lg uppercase tracking-wider cursor-pointer hover:bg-black hover:text-[#FAF9F6] transition-colors shadow-xs"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 4.5h18M6.75 12h10.5M10.5 19.5h3"
                />
              </svg>
              <span>{mobileFiltersOpen ? "Hide Filters" : "Filter Kits"}</span>
            </button>

            <div className="flex items-center gap-2">
            
              {isFetching && !isLoading && (
                <span className="text-[11px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-[#EFECE4] border border-black/15 text-black/75">
                  Syncing
                </span>
              )}
            </div>
          </div>

          {/* ACTIVE FILTER CHIPS */}
          <div className="flex flex-wrap items-center gap-2">
            {committedFilters.section !== "all" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-black text-xs font-mono uppercase">
                Section: {formatProductSection(committedFilters.section)}
              </span>
            )}
            {committedFilters.method !== "all" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-black text-xs font-mono uppercase">
                Option: {formatCustomizationMethod(committedFilters.method)}
              </span>
            )}
            {(committedFilters.minPrice !== null ||
              committedFilters.maxPrice !== null) && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-black text-xs font-mono uppercase">
                Price:{" "}
                {committedFilters.minPrice !== null
                  ? `₹${committedFilters.minPrice}`
                  : "₹0"}{" "}
                –{" "}
                {committedFilters.maxPrice !== null
                  ? `₹${committedFilters.maxPrice}`
                  : "Any"}
              </span>
            )}
            {committedFilters.sleeve !== "all" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-black text-xs font-mono uppercase">
                Sleeve: {committedFilters.sleeve}
              </span>
            )}
            {committedFilters.onSale && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-700 text-white text-xs font-mono uppercase font-bold">
                On Sale Only
              </span>
            )}
            {committedFilters.offer && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black text-[#FAF9F6] text-xs font-mono uppercase font-bold">
                Offer: {activeOffer?.title || committedFilters.offer}
              </span>
            )}
            {committedFilters.search && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black text-[#FAF9F6] text-xs font-mono uppercase">
                Search: &ldquo;{committedFilters.search}&rdquo;
              </span>
            )}
            {hasActiveFiltersOrSearch && (
              <button
                type="button"
                onClick={onResetAll}
                className="px-3 py-1 rounded-full border border-black/25 hover:border-black text-xs font-mono uppercase text-black/80 hover:text-black transition-colors cursor-pointer"
              >
                Reset All
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
          {/* MOBILE FILTER BACKDROP */}
          {mobileFiltersOpen && (
            <div
              className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] lg:hidden"
              onClick={() => setMobileFiltersOpen(false)}
              aria-hidden="true"
            />
          )}

          {/* =========================================================
              FILTER SIDEBAR (Sticky on desktop, slide-over drawer on mobile)
          ========================================================= */}
          <aside
            className={
              mobileFiltersOpen
                ? "fixed inset-y-0 left-0 z-50 w-[min(90vw,360px)] overflow-y-auto bg-[#F7F5F0] p-4 shadow-2xl lg:static lg:inset-auto lg:z-auto lg:w-68 lg:shrink-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:sticky lg:top-24 lg:self-start lg:overflow-visible"
                : "hidden lg:block lg:w-68 lg:shrink-0 lg:sticky lg:top-24 lg:self-start"
            }
          >
            <form
              onSubmit={onApplyFilters}
              className="rounded-2xl bg-white border-2 border-black/15 p-5 sm:p-6 space-y-6 shadow-sm lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-black/10 gap-2">
                <h2 className="font-bebas text-2xl uppercase tracking-wide text-black">
                  Filter Options
                </h2>
                <div className="flex items-center gap-2">
                  {hasUnappliedFilterChanges && (
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#EFECE4] border border-black/20 text-black font-bold">
                      Pending
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(false)}
                    aria-label="Close filters"
                    className="lg:hidden w-8 h-8 rounded-lg border border-black/15 flex items-center justify-center text-black hover:bg-black hover:text-[#FAF9F6] transition-colors cursor-pointer"
                  >
                    <CloseIcon className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* PRODUCT SECTION FILTER */}
              <div className="space-y-2.5">
                <span className="block font-bebas text-lg uppercase tracking-wider text-black">
                  Product Section
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {SECTION_OPTIONS.map((opt) => {
                    const selected = draftFilters.section === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setDraftFilters((prev) => {
                            const nextMethodValid =
                              opt.value === "all" ||
                              prev.method === "all" ||
                              CUSTOMIZATION_OPTIONS.some(
                                (c) =>
                                  c.value === prev.method &&
                                  c.sections.includes(opt.value as "normal" | "kids" | "imported")
                              );
                            return {
                              ...prev,
                              section: opt.value,
                              method: nextMethodValid ? prev.method : "all",
                            };
                          })
                        }
                        aria-pressed={selected}
                        className={`px-3 py-2 rounded-xl text-xs font-mono uppercase border transition-colors cursor-pointer text-left ${
                          selected
                            ? "bg-black text-[#FAF9F6] border-black"
                            : "bg-[#F7F5F0] text-black border-black/15 hover:border-black"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* CUSTOMIZATION OPTION FILTER */}
              <div className="space-y-2.5 pt-2 border-t border-black/10">
                <span className="block font-bebas text-lg uppercase tracking-wider text-black">
                  Customization Option
                </span>
                <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
                  {visibleCustomizationOptions.map((opt) => {
                    const selected = draftFilters.method === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setDraftFilters((prev) => ({
                            ...prev,
                            method: opt.value,
                          }))
                        }
                        aria-pressed={selected}
                        className={`text-left px-3.5 py-2.5 rounded-xl border transition-all cursor-pointer ${
                          selected
                            ? "bg-black text-[#FAF9F6] border-black shadow-xs"
                            : "bg-[#F7F5F0] text-black border-black/15 hover:border-black"
                        }`}
                      >
                        <div className="font-bebas text-lg uppercase tracking-wider leading-none">
                          {opt.label}
                        </div>
                        <div
                          className={`text-[11px] mt-0.5 ${
                            selected ? "text-[#FAF9F6]/75" : "text-black/60"
                          }`}
                        >
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* PRICE RANGE FILTER */}
              <div className="space-y-3 pt-2 border-t border-black/10">
                <span className="block font-bebas text-lg uppercase tracking-wider text-black">
                  Price Range (INR)
                </span>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="min-price-input"
                      className="block text-[10px] font-mono uppercase tracking-wider text-black/65 mb-1"
                    >
                      Min ₹
                    </label>
                    <input
                      id="min-price-input"
                      type="number"
                      min={0}
                      inputMode="numeric"
                      placeholder="0"
                      value={draftFilters.minPrice}
                      onChange={(e) =>
                        setDraftFilters((prev) => ({
                          ...prev,
                          minPrice: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#F7F5F0] border border-black/20 focus:border-black focus:outline-none text-sm font-mono text-black"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="max-price-input"
                      className="block text-[10px] font-mono uppercase tracking-wider text-black/65 mb-1"
                    >
                      Max ₹
                    </label>
                    <input
                      id="max-price-input"
                      type="number"
                      min={0}
                      inputMode="numeric"
                      placeholder="5000"
                      value={draftFilters.maxPrice}
                      onChange={(e) =>
                        setDraftFilters((prev) => ({
                          ...prev,
                          maxPrice: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#F7F5F0] border border-black/20 focus:border-black focus:outline-none text-sm font-mono text-black"
                    />
                  </div>
                </div>

                {/* QUICK PRICE PRESETS */}
                <div className="flex flex-wrap gap-1.5">
                  {PRICE_PRESETS.map((preset) => {
                    const isSelected =
                      draftFilters.minPrice === preset.min &&
                      draftFilters.maxPrice === preset.max;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          setDraftFilters((prev) => ({
                            ...prev,
                            minPrice: preset.min,
                            maxPrice: preset.max,
                          }))
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-black text-[#FAF9F6] border-black"
                            : "bg-[#F7F5F0] text-black border-black/15 hover:border-black"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SLEEVE CUT FILTER */}
              <div className="space-y-2.5 pt-2 border-t border-black/10">
                <span className="block font-bebas text-lg uppercase tracking-wider text-black">
                  Sleeve Cut
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {SLEEVE_OPTIONS.map((opt) => {
                    const selected = draftFilters.sleeve === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setDraftFilters((prev) => ({
                            ...prev,
                            sleeve: opt.value,
                          }))
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono uppercase border transition-colors cursor-pointer ${
                          selected
                            ? "bg-black text-[#FAF9F6] border-black"
                            : "bg-[#F7F5F0] text-black border-black/15 hover:border-black"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* ON SALE / OFFERS FILTER */}
              <div className="pt-2 border-t border-black/10">
                <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-black/15 bg-[#F7F5F0] cursor-pointer hover:border-black transition-colors">
                  <div>
                    <span className="block font-bebas text-lg uppercase tracking-wider text-black leading-none">
                      Offers &amp; Sale Only
                    </span>
                    <span className="text-[11px] text-black/60">
                      Show kits with active discounts
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={draftFilters.onSale}
                    onChange={(e) =>
                      setDraftFilters((prev) => ({
                        ...prev,
                        onSale: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-black cursor-pointer shrink-0"
                  />
                </label>
              </div>

              {/* APPLY & CLEAR BUTTONS */}
              <div className="pt-3 border-t border-black/10 space-y-2">
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-black text-[#FAF9F6] hover:bg-neutral-800 active:scale-[0.99] font-bebas text-2xl uppercase tracking-wider transition-all cursor-pointer shadow-sm"
                >
                  Apply Filters
                </button>

                <button
                  type="button"
                  onClick={onResetAll}
                  className="w-full py-2.5 rounded-xl bg-[#F7F5F0] border border-black/20 text-black hover:border-black font-mono text-xs uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            </form>
          </aside>

          {/* =========================================================
              PRODUCTS GRID + CURSOR PAGINATION (15 INITIAL, +8 SHOW MORE)
          ========================================================= */}
          <div className="flex-1 w-full">
            {isLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-x-3 gap-y-6 sm:gap-x-4 sm:gap-y-8 lg:gap-x-5">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div key={idx} className="animate-pulse">
                    <div className="aspect-[4/5] rounded-xl bg-[#EFECE4]" />
                    <div className="mt-3 h-2.5 bg-[#EFECE4] rounded w-1/3" />
                    <div className="mt-2 h-4 bg-[#EFECE4] rounded w-3/4" />
                    <div className="mt-2 h-3.5 bg-[#EFECE4] rounded w-1/2" />
                  </div>
                ))}
              </div>
            ) : isError ? (
              <div className="rounded-2xl bg-white border-2 border-black p-8 sm:p-12 text-center space-y-4">
                <h3 className="font-bebas text-3xl uppercase tracking-wide text-black">
                  Could Not Load Vault Collection
                </h3>
                <p className="text-sm text-black/70 max-w-md mx-auto">
                  {error?.message ||
                    "Something went wrong while fetching products from the server."}
                </p>
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="font-bebas px-8 py-3 rounded-xl bg-black text-[#FAF9F6] text-xl uppercase tracking-wider hover:bg-neutral-800 cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : products.length === 0 ? (
              <div className="rounded-2xl bg-white border-2 border-black/15 p-10 sm:p-14 text-center space-y-4">
                <span className="inline-block px-3 py-1 rounded-full bg-[#EFECE4] border border-black/15 text-[11px] font-mono uppercase tracking-widest text-black">
                  0 Matches Found
                </span>
                <h3 className="font-bebas text-4xl uppercase tracking-wide text-black">
                  No Kits Match Your Selection
                </h3>
                <p className="text-sm text-black/70 max-w-md mx-auto">
                  Try widening your price range, switching customization option
                  back to All, or clearing your search query.
                </p>
                <button
                  type="button"
                  onClick={onResetAll}
                  className="font-bebas px-8 py-3 rounded-xl bg-black text-[#FAF9F6] text-xl uppercase tracking-wider hover:bg-neutral-800 cursor-pointer"
                >
                  View All Products
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-x-3 gap-y-6 sm:gap-x-4 sm:gap-y-8 lg:gap-x-5">
                  {products.map((product) => {
                    const displayImg =
                      product.imageUrl || product.images[0] || FALLBACK_IMG;
                    const pricing = getPricingForProduct({
                      id: product.id,
                      price: product.price,
                      section: product.section,
                      customizationMethod: product.customizationMethod,
                      sleeveVariant: product.sleeveVariant,
                    });
                    const offerBadgeTheme = pricing.appliedOffer
                      ? getOfferThemeConfig(pricing.appliedOffer.accentTheme)
                      : pricing.promoOffer
                        ? getOfferThemeConfig(pricing.promoOffer.accentTheme)
                        : null;

                    return (
                      <Link
                        key={product.id}
                        href={`/shop/${encodeURIComponent(product.id)}`}
                        prefetch={true}
                        aria-label={`${product.name} - view details`}
                        className="group flex flex-col rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
                      >
                        {/* PRODUCT IMAGE */}
                        <div className="relative aspect-[4/5] rounded-xl overflow-hidden bg-[#EFECE4]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={displayImg}
                            alt={product.name}
                            loading="lazy"
                            className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                            onError={(e) => {
                              e.currentTarget.src = FALLBACK_IMG;
                            }}
                          />

                          {/* TAGS */}
                          <div className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 flex flex-wrap gap-1 z-10">
                            <span className="px-2 py-0.5 sm:py-1 rounded-full bg-white/90 backdrop-blur-sm text-black text-[8px] sm:text-[9px] font-semibold uppercase tracking-[0.12em]">
                              {formatCustomizationMethod(
                                product.customizationMethod
                              )}
                            </span>
                            {product.sleeveVariant && (
                              <span className="hidden sm:inline-block px-2 py-1 rounded-full bg-black/60 backdrop-blur-sm text-white text-[9px] font-semibold uppercase tracking-[0.12em]">
                                {product.sleeveVariant.replace("-", " ")}
                              </span>
                            )}
                          </div>

                          {/* LIVE OFFER BADGE */}
                          {pricing.badgeText && offerBadgeTheme && (
                            <span
                              className={`absolute top-2 right-2 sm:top-2.5 sm:right-2.5 z-10 px-2 py-0.5 sm:py-1 rounded-full border font-mono text-[8px] sm:text-[9px] font-bold uppercase tracking-wider shadow-xs ${offerBadgeTheme.badgeClass}`}
                            >
                              {pricing.badgeText}
                            </span>
                          )}

                          {/* HOVER CTA */}
                          <div className="absolute inset-x-0 bottom-0 p-2.5 z-10 pointer-events-none hidden sm:block translate-y-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
                            <span className="flex items-center justify-center gap-1.5 w-full py-2 rounded-lg bg-black text-[#F7F5F0] text-[11px] font-semibold uppercase tracking-wider">
                              View Details
                              <ArrowIcon className="w-3 h-3" />
                            </span>
                          </div>
                        </div>

                        {/* PRODUCT DETAILS */}
                        <div className="pt-3 px-0.5">
                          

                          <h3 className="font-bebas text-lg sm:text-xl leading-tight tracking-wide text-black uppercase line-clamp-1">
                            {product.name}
                          </h3>

                          <div className="mt-1 flex items-baseline gap-2 flex-wrap">
                            <span className="font-price text-sm text-black">
                              ₹{pricing.finalPrice.toLocaleString("en-IN")}
                            </span>
                            {pricing.hasDiscount && (
                              <>
                                <span className="font-price text-[11px] text-black/40 line-through">
                                  ₹{pricing.originalPrice.toLocaleString("en-IN")}
                                </span>
                                <span className="text-[10px] font-mono font-bold text-emerald-700 uppercase">
                                  {pricing.discountPercent}% off
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>

                {/* SHOW MORE CURSOR PAGINATION (+8 ITEMS) */}
                <div className="mt-10 sm:mt-12 flex flex-col items-center gap-3">
                  {hasMore ? (
                    <button
                      type="button"
                      onClick={() => loadMore()}
                      disabled={isFetchingNextPage}
                      className="font-bebas px-8 sm:px-10 py-3.5 sm:py-4 rounded-2xl bg-white border-2 border-black text-black hover:bg-black hover:text-[#FAF9F6] disabled:opacity-60 disabled:cursor-wait text-xl sm:text-2xl uppercase tracking-wider transition-all shadow-sm cursor-pointer flex items-center gap-3"
                    >
                      {isFetchingNextPage ? (
                        <>
                          <span className="w-5 h-5 rounded-full border-2 border-current border-t-transparent animate-spin" />
                          <span>Loading Next 8 Kits...</span>
                        </>
                      ) : (
                        <>
                          <span>Show More (+8 Kits)</span>
                          <ArrowIcon className="w-5 h-5" />
                        </>
                      )}
                    </button>
                  ) : (
                    <p className="text-xs font-mono uppercase tracking-widest text-black/60 py-2 px-4 rounded-full bg-[#EFECE4] border border-black/15">
                      Showing all matching vault kits
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}