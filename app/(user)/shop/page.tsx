"use client";

import React, { useState } from "react";
import Link from "next/link";
import { SearchIcon, CheckIcon, CartIcon } from "@/app/components/icons";

interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  sleeve: "five" | "full" | "half" | "all";
  customMethod: "sublimation" | "embroidery" | "normal";
  badge?: string;
  rating: number;
  reviewsCount: number;
  imageUrl: string;
  description: string;
}

const PRODUCTS_DATA: Product[] = [
  {
    id: "shop-1",
    name: "Street 11 CR7 SIUUU Championship Edition Jersey",
    price: 1899,
    category: "Pro Matchday Kit",
    sleeve: "half",
    customMethod: "sublimation",
    badge: "BESTSELLER",
    rating: 4.9,
    reviewsCount: 142,
    imageUrl:
      "https://images.unsplash.com/photo-1517466787929-bc90951d0974?q=80&w=800&auto=format&fit=crop",
    description:
      "Premium breathable matchday jersey with crisp SIUUU typography and thermal dye crest.",
  },
  {
    id: "shop-2",
    name: "Street 11 LM10 World Champion Edition Kit",
    price: 2199,
    category: "Special Edition",
    sleeve: "full",
    customMethod: "embroidery",
    badge: "WORLD CHAMPION",
    rating: 5.0,
    reviewsCount: 218,
    imageUrl:
      "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?q=80&w=800&auto=format&fit=crop",
    description:
      "Archival detailing and 3D heavy-thread embroidered crest honoring the 2022 champions.",
  },
  {
    id: "shop-3",
    name: "JB5 Belligol Blackout Training Top",
    price: 1499,
    category: "Training Wear",
    sleeve: "five",
    customMethod: "sublimation",
    badge: "NEW DROP",
    rating: 4.8,
    reviewsCount: 89,
    imageUrl:
      "https://images.unsplash.com/photo-1522778119026-d647f0596c20?q=80&w=800&auto=format&fit=crop",
    description:
      "Aerodynamic training top engineered for high-intensity cage and turf football.",
  },
  {
    id: "shop-4",
    name: "Retro Madrid 2002 Galactico Edition Jersey",
    price: 2499,
    category: "Retro Vault",
    sleeve: "full",
    customMethod: "embroidery",
    badge: "RARE RETRO",
    rating: 4.9,
    reviewsCount: 164,
    imageUrl:
      "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?q=80&w=800&auto=format&fit=crop",
    description:
      "Archival collar styling with iconic retro sleeve stripes and high-thread badge.",
  },
  {
    id: "shop-5",
    name: "Manchester 99 Treble Commemorative Kit",
    price: 2299,
    category: "Retro Vault",
    sleeve: "half",
    customMethod: "embroidery",
    badge: "LIMITED",
    rating: 4.9,
    reviewsCount: 97,
    imageUrl:
      "https://images.unsplash.com/photo-1489944440615-453fc2b6a9a9?q=80&w=800&auto=format&fit=crop",
    description:
      "Commemorating European glory with deep red weaves and vintage collar buttoning.",
  },
  {
    id: "shop-6",
    name: "Street 11 Pitch Precision Grip Socks",
    price: 699,
    category: "Accessories",
    sleeve: "all",
    customMethod: "normal",
    badge: "ESSENTIAL",
    rating: 4.7,
    reviewsCount: 312,
    imageUrl:
      "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?q=80&w=800&auto=format&fit=crop",
    description:
      "Cushioned anti-slip silicone pads on soles for razor-sharp direction shifts on turf.",
  },
  {
    id: "shop-7",
    name: "Street 11 Pro Tech Windbreaker",
    price: 2799,
    category: "Streetwear",
    sleeve: "full",
    customMethod: "embroidery",
    badge: "WINTER DROP",
    rating: 4.8,
    reviewsCount: 76,
    imageUrl:
      "https://images.unsplash.com/photo-1556906781-9a412961c28c?q=80&w=800&auto=format&fit=crop",
    description:
      "Weather-resistant ripstop nylon shell with embroidered Street 11 crest.",
  },
  {
    id: "shop-8",
    name: "Custom Name & Number Matchday Kit",
    price: 1999,
    category: "Pro Matchday Kit",
    sleeve: "half",
    customMethod: "sublimation",
    badge: "CUSTOMIZABLE",
    rating: 5.0,
    reviewsCount: 420,
    imageUrl:
      "https://images.unsplash.com/photo-1511886929837-354d827aae26?q=80&w=800&auto=format&fit=crop",
    description:
      "Design your custom squad kit with bespoke player name, squad number, and team crest.",
  },
];

export default function ShopPage() {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedSleeve, setSelectedSleeve] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<
    "featured" | "price-low" | "price-high" | "rating"
  >("featured");
  const [addedItem, setAddedItem] = useState<string | null>(null);

  const categories = [
    "All",
    "Pro Matchday Kit",
    "Retro Vault",
    "Special Edition",
    "Training Wear",
    "Streetwear",
    "Accessories",
  ];

  // Filter products
  const filteredProducts = PRODUCTS_DATA.filter((p) => {
    const matchesCategory =
      selectedCategory === "All" || p.category === selectedCategory;
    const matchesSleeve =
      selectedSleeve === "all" ||
      p.sleeve === selectedSleeve ||
      p.sleeve === "all";
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSleeve && matchesSearch;
  }).sort((a, b) => {
    if (sortBy === "price-low") return a.price - b.price;
    if (sortBy === "price-high") return b.price - a.price;
    if (sortBy === "rating") return b.rating - a.rating;
    return 0;
  });

  const handleAddToCart = (product: Product) => {
    setAddedItem(product.name);
    setTimeout(() => setAddedItem(null), 2500);
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-black">
      {/* Toast Alert */}
      {addedItem && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#FAF9F6] border-2 border-black text-black px-4 py-3 rounded-xl shadow-editorial-lg font-mono text-xs font-bold flex items-center gap-3">
          <div className="w-5 h-5 rounded-full bg-black text-[#FAF9F6] flex items-center justify-center shrink-0">
            <CheckIcon className="w-3.5 h-3.5" />
          </div>
          <span>Added &ldquo;{addedItem}&rdquo; to Cart!</span>
          <Link href="/cart" className="underline ml-2 font-black">
            View Cart →
          </Link>
        </div>
      )}

      {/* =========================================================
          HERO BANNER
      ========================================================= */}
      <section className="relative pt-12 pb-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-black/15">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EFECE4] border border-black/15 text-black text-xs font-mono uppercase tracking-widest mb-3">
              <span className="w-2 h-2 rounded-full bg-black animate-pulse" />
              The Vault Catalog // 2026 Collection
            </div>
            <h1 className="font-bebas text-4xl sm:text-6xl uppercase tracking-wide text-black leading-none">
              Shop All Kits &amp; Drops
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/cart"
              className="px-4 py-2.5 rounded-lg bg-white border border-black/20 text-black hover:border-black hover:bg-[#EFECE4] transition-all font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-2"
            >
              <CartIcon className="w-4 h-4" />
              <span>Go to Cart</span>
            </Link>
          </div>
        </div>

        {/* =========================================================
            FILTERS & SEARCH BAR
        ========================================================= */}
        <div className="mt-8 space-y-4">
          <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by kit, team, or player..."
                className="w-full bg-white border border-black/20 rounded-lg pl-9 pr-4 py-2.5 text-xs sm:text-sm font-sans text-black placeholder:text-black/45 focus:outline-none focus:border-black transition-all"
              />
              <div className="absolute left-3 top-3 text-black/50">
                <SearchIcon className="w-4 h-4" />
              </div>
            </div>

            {/* Sleeve Filter & Sort Dropdown */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Sleeve length buttons */}
              <div className="flex items-center gap-1 bg-[#EFECE4] p-1 rounded-lg border border-black/15">
                {[
                  { id: "all", label: "All Sleeves" },
                  { id: "half", label: "Half" },
                  { id: "five", label: "Five Sleeve" },
                  { id: "full", label: "Full" },
                ].map((sl) => (
                  <button
                    key={sl.id}
                    onClick={() => setSelectedSleeve(sl.id)}
                    className={`px-3 py-1.5 rounded text-xs font-mono uppercase tracking-wider transition-all cursor-pointer ${
                      selectedSleeve === sl.id
                        ? "bg-white text-black border border-black font-bold shadow-xs"
                        : "text-black/65 hover:text-black border border-transparent"
                    }`}
                  >
                    {sl.label}
                  </button>
                ))}
              </div>

              {/* Sort By */}
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as
                      | "featured"
                      | "price-low"
                      | "price-high"
                      | "rating"
                  )
                }
                className="bg-white border border-black/20 rounded-lg px-3 py-2 text-xs font-mono text-black focus:outline-none focus:border-black cursor-pointer"
              >
                <option value="featured">Sort: Featured Drops</option>
                <option value="price-low">Sort: Price: Low to High</option>
                <option value="price-high">Sort: Price: High to Low</option>
                <option value="rating">Sort: Athlete Rating</option>
              </select>
            </div>
          </div>

          {/* Category Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-mono uppercase tracking-wider whitespace-nowrap transition-all border cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-[#EFECE4] text-black border-black font-bold shadow-xs"
                    : "bg-white text-black/70 border-black/15 hover:text-black hover:border-black/40"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================
          PRODUCT GRID
      ========================================================= */}
      <section className="py-6 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        {filteredProducts.length === 0 ? (
          <div className="text-center py-24 space-y-4">
            <p className="text-base text-black/70 font-mono">
              No vault items match &ldquo;{searchQuery}&rdquo;.
            </p>
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("All");
                setSelectedSleeve("all");
              }}
              className="px-5 py-2.5 bg-white border border-black text-black hover:bg-black hover:text-[#FAF9F6] font-bold uppercase text-xs rounded-lg font-mono transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="group rounded-2xl border border-black/10 bg-white overflow-hidden hover:border-black hover:shadow-editorial transition-all duration-300 flex flex-col"
              >
                {/* Image Container */}
                <div className="relative aspect-square overflow-hidden bg-[#EFECE4]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />

                  {/* Badge */}
                  {product.badge && (
                    <div className="absolute top-3 left-3 bg-[#FAF9F6]/95 border border-black text-black font-mono font-black text-[10px] px-2 py-0.5 rounded uppercase tracking-wider shadow-xs">
                      {product.badge}
                    </div>
                  )}

                  {/* Method Pill */}
                  <div className="absolute bottom-3 left-3 bg-[#FAF9F6]/90 backdrop-blur-md text-black border border-black/20 font-mono text-[9px] px-2 py-0.5 rounded uppercase tracking-wider font-bold">
                    {product.customMethod}
                  </div>
                </div>

                {/* Details */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-black/60 font-mono">
                      <span>{product.category}</span>
                      <span className="text-black font-bold">
                        ★ {product.rating} ({product.reviewsCount})
                      </span>
                    </div>

                    <h3 className="font-bebas text-xl tracking-wide text-black leading-snug line-clamp-2">
                      {product.name}
                    </h3>

                    <p className="text-xs text-black/70 line-clamp-2 font-sans">
                      {product.description}
                    </p>
                  </div>

                  {/* Price & Add to Cart */}
                  <div className="pt-3 border-t border-black/10 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono text-black/55 uppercase block">
                        Price
                      </span>
                      <span className="text-base font-black text-black font-mono">
                        ₹{product.price.toLocaleString("en-IN")}
                      </span>
                    </div>

                    <button
                      onClick={() => handleAddToCart(product)}
                      className="px-3.5 py-2 bg-[#FAF9F6] border border-black hover:bg-black text-black hover:text-[#FAF9F6] font-mono font-bold uppercase text-xs rounded-lg transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
                    >
                      <CartIcon className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
