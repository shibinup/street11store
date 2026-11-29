"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowIcon, SearchIcon } from "@/app/components/icons";
import {
  buildShopSearchParams,
  handleFiltering,
  useCollectionProducts,
  type DraftFilterValues,
} from "@/app/hooks/useCollectionProducts";
import {
  DEFAULT_SHOP_FILTERS,
  type CustomizationFilter,
  type ShopFilterState,
  type ShopPageResponse,
  type ShopProduct,
  type SleeveFilter,
} from "@/app/types/shop";

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1517466787929-bc90951d0974?q=80&w=800&auto=format&fit=crop";

const CUSTOMIZATION_OPTIONS: {
  value: CustomizationFilter;
  label: string;
  hint: string;
}[] = [
  { value: "all", label: "All", hint: "Every vault kit & piece" },
  { value: "embroidery", label: "Embroidery", hint: "High-density stitched crest" },
  { value: "sublimation", label: "Sublimation", hint: "Fade-proof all-over print" },
  { value: "normal", label: "Normal", hint: "Standard matchday finish" },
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
    method: filters.method,
    minPrice: filters.minPrice !== null ? String(filters.minPrice) : "",
    maxPrice: filters.maxPrice !== null ? String(filters.maxPrice) : "",
    sleeve: filters.sleeve,
  };
}

export default function ShopCollectionClient({
  initialFilters,
  initialData,
}: ShopCollectionClientProps) {
  const router = useRouter();
  const pathname = usePathname();

  // Committed query state (drives TanStack Query cache & API requests)
  const [committedFilters, setCommittedFilters] =
    useState<ShopFilterState>(initialFilters);

  // Staged filter inputs (only applied when clicking Apply button)
  const [draftFilters, setDraftFilters] = useState<DraftFilterValues>(() =>
    toDraftValues(initialFilters)
  );

  // Staged search input (only applied when clicking Search button / submitting form)
  const [searchInput, setSearchInput] = useState<string>(initialFilters.search);

  // Mobile filter drawer toggle
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Quick View Modal state
  const [selectedProduct, setSelectedProduct] = useState<ShopProduct | null>(
    null
  );
  const [selectedSize, setSelectedSize] = useState("L");
  const [modalImageIndex, setModalImageIndex] = useState(0);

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
  } = useCollectionProducts(committedFilters, initialData);

  // Sync URL query params cleanly without full page reload
  const syncUrl = (nextFilters: ShopFilterState) => {
    const params = buildShopSearchParams(nextFilters);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  // Detect whether draft filter controls differ from committed filters
  const hasUnappliedFilterChanges = useMemo(() => {
    const candidate = handleFiltering(draftFilters, committedFilters.search);
    return (
      candidate.method !== committedFilters.method ||
      candidate.minPrice !== committedFilters.minPrice ||
      candidate.maxPrice !== committedFilters.maxPrice ||
      candidate.sleeve !== committedFilters.sleeve
    );
  }, [draftFilters, committedFilters]);

  // Apply filter button click handler
  const onApplyFilters = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const nextFilters = handleFiltering(draftFilters, committedFilters.search);
    setDraftFilters(toDraftValues(nextFilters));
    setCommittedFilters(nextFilters);
    syncUrl(nextFilters);
    setMobileFiltersOpen(false);
  };

  // Search button click / submit handler
  const onSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedSearch = searchInput.trim();
    const nextFilters: ShopFilterState = {
      ...committedFilters,
      search: trimmedSearch,
    };
    setCommittedFilters(nextFilters);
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
      setCommittedFilters(nextFilters);
      syncUrl(nextFilters);
    }
  };

  // Reset all filters & search back to default
  const onResetAll = () => {
    setSearchInput("");
    setDraftFilters(toDraftValues(DEFAULT_SHOP_FILTERS));
    setCommittedFilters(DEFAULT_SHOP_FILTERS);
    syncUrl(DEFAULT_SHOP_FILTERS);
    setMobileFiltersOpen(false);
  };

  const hasActiveFiltersOrSearch =
    committedFilters.method !== "all" ||
    committedFilters.minPrice !== null ||
    committedFilters.maxPrice !== null ||
    committedFilters.sleeve !== "all" ||
    committedFilters.search !== "";

  // Close Quick View modal on Escape
  useEffect(() => {
    if (!selectedProduct) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedProduct(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedProduct]);

  const openQuickView = (product: ShopProduct) => {
    setModalImageIndex(0);
    setSelectedSize("L");
    setSelectedProduct(product);
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-black">
      {/* =========================================================
          COLLECTION HERO & SEARCH BAR
      ========================================================= */}
      <section className="border-b border-black/15 bg-[#EFECE4]/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-black/15 text-[11px] font-mono uppercase tracking-widest text-black">
                <span className="w-2 h-2 rounded-full bg-black" />
                <span>Street 11 Vault Archive</span>
              </div>

              <h1 className="font-bebas text-5xl sm:text-6xl lg:text-7xl uppercase tracking-wide text-black leading-[0.95]">
                Full Vault Collection
              </h1>

              <p className="text-sm sm:text-base text-black/75 leading-relaxed">
                Explore official matchday kits, bespoke embroidery crests,
                fade-proof sublimation jerseys, and streetwear essentials.
              </p>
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
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* TOP UTILITY BAR (Mobile Filter Toggle + Count + Active Chips) */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-black/15">
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              aria-expanded={mobileFiltersOpen}
              className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border-2 border-black text-black font-bebas text-lg uppercase tracking-wider cursor-pointer hover:bg-black hover:text-[#FAF9F6] transition-colors"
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
              <span className="font-bebas text-2xl sm:text-3xl uppercase tracking-wide text-black">
                {isLoading ? "Loading Kits..." : `${totalLoaded} Products`}
              </span>
              {isFetching && !isLoading && (
                <span className="text-[11px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-[#EFECE4] border border-black/15 text-black/75">
                  Syncing
                </span>
              )}
            </div>
          </div>

          {/* ACTIVE FILTER CHIPS */}
          <div className="flex flex-wrap items-center gap-2">
            {committedFilters.method !== "all" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-black text-xs font-mono uppercase">
                Option: {committedFilters.method}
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

        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* =========================================================
              FILTER SIDEBAR (Drafts only commit on Apply click)
          ========================================================= */}
          <aside
            className={`w-full lg:w-72 shrink-0 ${
              mobileFiltersOpen ? "block" : "hidden lg:block"
            }`}
          >
            <form
              onSubmit={onApplyFilters}
              className="lg:sticky lg:top-28 rounded-2xl bg-white border-2 border-black/15 p-5 sm:p-6 space-y-6 shadow-sm"
            >
              <div className="flex items-center justify-between pb-3 border-b border-black/10">
                <h2 className="font-bebas text-2xl uppercase tracking-wide text-black">
                  Filter Options
                </h2>
                {hasUnappliedFilterChanges && (
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#EFECE4] border border-black/20 text-black font-bold">
                    Pending
                  </span>
                )}
              </div>

              {/* CUSTOMIZATION OPTION FILTER */}
              <div className="space-y-2.5">
                <span className="block font-bebas text-lg uppercase tracking-wider text-black">
                  Customization Option
                </span>
                <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
                  {CUSTOMIZATION_OPTIONS.map((opt) => {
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
                          {opt.hint}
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
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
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
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {products.map((product) => {
                    const displayImg =
                      product.imageUrl || product.images[0] || FALLBACK_IMG;

                    return (
                      <article
                        key={product.id}
                        className="rounded-2xl bg-white border border-black/10 hover:border-black transition-all duration-300 p-4 flex flex-col justify-between group shadow-sm hover:shadow-editorial"
                      >
                        <div>
                          {/* PRODUCT IMAGE */}
                          <div className="relative aspect-[4/5] rounded-xl overflow-hidden bg-[#EFECE4] mb-4 border border-black/10 group-hover:border-black/30 transition-colors">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={displayImg}
                              alt={product.name}
                              loading="lazy"
                              className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                              onError={(e) => {
                                e.currentTarget.src = FALLBACK_IMG;
                              }}
                            />

                            {/* BADGES */}
                            <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-10">
                              <span className="px-2.5 py-0.5 rounded bg-white/95 backdrop-blur-sm border border-black text-black font-mono text-[10px] font-bold uppercase tracking-wider">
                                {product.customizationMethod}
                              </span>
                              {product.sleeveVariant && (
                                <span className="px-2.5 py-0.5 rounded bg-[#FAF9F6]/95 border border-black/20 text-black font-mono text-[10px] uppercase tracking-wider">
                                  {product.sleeveVariant.replace("-", " ")}
                                </span>
                              )}
                            </div>

                            {/* QUICK VIEW OVERLAY */}
                            <button
                              type="button"
                              onClick={() => openQuickView(product)}
                              aria-label={`Quick view ${product.name}`}
                              className="absolute inset-0 bg-[#FAF9F6]/45 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
                            >
                              <span className="px-4 py-2 rounded-lg bg-[#FAF9F6] border-2 border-black text-black font-bebas text-lg uppercase tracking-wider shadow-md">
                                Quick View
                              </span>
                            </button>
                          </div>

                          {/* PRODUCT DETAILS */}
                          <p className="text-[11px] font-mono uppercase tracking-widest text-black/55 mb-1">
                            {product.category || "Football Kits"}
                          </p>

                          <h3 className="font-bebas text-2xl tracking-wide text-black uppercase line-clamp-1">
                            {product.name}
                          </h3>

                          <p className="text-xs text-black/70 line-clamp-2 mt-1 leading-relaxed">
                            {product.description}
                          </p>
                        </div>

                        {/* PRICE & ACTION */}
                        <div className="pt-4 mt-4 border-t border-black/10 flex items-center justify-between gap-2">
                          <div>
                            <span className="text-xs text-black/45 line-through mr-2 font-mono">
                              ₹
                              {Math.round(product.price * 1.3).toLocaleString(
                                "en-IN"
                              )}
                            </span>
                            <span className="text-xl font-black text-black font-mono">
                              ₹{product.price.toLocaleString("en-IN")}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => openQuickView(product)}
                            className="px-4 py-2 rounded-lg bg-[#FAF9F6] border border-black text-black hover:bg-black hover:text-[#FAF9F6] font-bebas text-base uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            <span>View Kit</span>
                            <ArrowIcon className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* SHOW MORE CURSOR PAGINATION (+8 ITEMS) */}
                <div className="mt-12 flex flex-col items-center gap-3">
                  {hasMore ? (
                    <button
                      type="button"
                      onClick={() => loadMore()}
                      disabled={isFetchingNextPage}
                      className="font-bebas px-10 py-4 rounded-2xl bg-white border-2 border-black text-black hover:bg-black hover:text-[#FAF9F6] disabled:opacity-60 disabled:cursor-wait text-2xl uppercase tracking-wider transition-all shadow-sm cursor-pointer flex items-center gap-3"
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
                      Showing all {totalLoaded} matching vault kits
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* =========================================================
          QUICK VIEW MODAL
      ========================================================= */}
      {selectedProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedProduct.name}
          onClick={(e) =>
            e.target === e.currentTarget && setSelectedProduct(null)
          }
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-md"
        >
          <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#FAF9F6] border-2 border-black rounded-3xl p-6 sm:p-8 shadow-editorial-lg text-black">
            <button
              type="button"
              onClick={() => setSelectedProduct(null)}
              aria-label="Close modal"
              className="absolute top-5 right-5 z-10 w-9 h-9 rounded-full bg-white border border-black/20 text-black hover:bg-black hover:text-[#FAF9F6] flex items-center justify-center transition-colors cursor-pointer"
            >
              ✕
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              <div>
                <div className="aspect-[4/5] rounded-2xl overflow-hidden bg-[#EFECE4] border border-black/15">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      selectedProduct.images[modalImageIndex] ||
                      selectedProduct.imageUrl ||
                      FALLBACK_IMG
                    }
                    alt={selectedProduct.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_IMG;
                    }}
                  />
                </div>

                {selectedProduct.images.length > 1 && (
                  <div className="flex gap-2 mt-3">
                    {selectedProduct.images.map((img, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setModalImageIndex(idx)}
                        aria-label={`View image ${idx + 1}`}
                        className={`w-14 h-14 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                          modalImageIndex === idx
                            ? "border-black scale-105"
                            : "border-black/15 opacity-60"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img}
                          alt={`Preview ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-black px-2.5 py-0.5 rounded bg-[#EFECE4] border border-black/20">
                    {selectedProduct.category}
                  </span>

                  <h3 className="font-bebas text-3xl uppercase text-black mt-2 leading-tight tracking-wide">
                    {selectedProduct.name}
                  </h3>
                </div>

                <div className="flex items-baseline gap-3 flex-wrap">
                  <span className="text-2xl font-black text-black font-mono">
                    ₹{selectedProduct.price.toLocaleString("en-IN")}
                  </span>
                  <span className="text-sm text-black/45 line-through font-mono">
                    ₹
                    {Math.round(selectedProduct.price * 1.3).toLocaleString(
                      "en-IN"
                    )}
                  </span>
                </div>

                <p className="text-xs text-black/75 leading-relaxed">
                  {selectedProduct.description}
                </p>

                <div className="p-3 rounded-xl bg-[#EFECE4] border border-black/15 text-xs space-y-1">
                  <div>
                    <span className="text-black/60 font-mono">Method: </span>
                    <span className="font-bold uppercase">
                      {selectedProduct.customizationMethod}
                    </span>
                  </div>
                  {selectedProduct.sleeveVariant && (
                    <div>
                      <span className="text-black/60 font-mono">Sleeve: </span>
                      <span className="font-bold uppercase">
                        {selectedProduct.sleeveVariant}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <span className="text-xs font-mono uppercase tracking-widest text-black/65 block mb-2">
                    Select Size:
                  </span>
                  <div className="flex gap-2">
                    {["S", "M", "L", "XL", "XXL"].map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        aria-pressed={selectedSize === size}
                        className={`w-10 h-10 rounded-lg font-bold font-mono text-xs uppercase border transition-all cursor-pointer ${
                          selectedSize === size
                            ? "bg-black text-[#FAF9F6] border-black"
                            : "bg-white text-black border-black/20 hover:border-black"
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <Link
                    href="/cart"
                    className="w-full py-3.5 rounded-xl bg-black text-[#FAF9F6] hover:bg-neutral-800 font-bebas text-2xl uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
                  >
                    <span>Proceed To Cart (Size {selectedSize})</span>
                    <ArrowIcon />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(null)}
                    className="w-full py-2.5 rounded-xl border border-black/20 text-black/75 hover:text-black hover:border-black text-xs uppercase tracking-wider font-mono transition-colors cursor-pointer"
                  >
                    Close Preview
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
