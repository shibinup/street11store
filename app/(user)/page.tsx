"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { Bebas_Neue } from "next/font/google";
import { db } from "@/app/lib/firebase";
import { ArrowIcon } from "@/app/components/icons";
import PlayerJerseyShowcase from "@/app/components/PlayerJerseyShowcase";

import {
  collection,
  getDocs,
  query,
  orderBy,
  limit as firestoreLimit,
} from "firebase/firestore/lite";

/**
 * -------------------------------------------------------------------------
 * FONT  (Bebas Neue for display & sleeve section titles)
 * -------------------------------------------------------------------------
 */

const bebas = Bebas_Neue({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

/**
 * -------------------------------------------------------------------------
 * CONFIGURATION
 * -------------------------------------------------------------------------
 */

const FULL_COLLECTION_ROUTE = "/collection";

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1517466787929-bc90951d0974?q=80&w=800&auto=format&fit=crop";

interface SleeveCategory {
  id: string;
  title: string;
  image: string;
  href: string;
}

const SLEEVE_CATEGORIES: SleeveCategory[] = [
  {
    id: "five-sleeve",
    title: "Five Sleeve",
    image: "/fivesleeve.jpg",
    href: "/collection?sleeve=five",
  },
  {
    id: "full-sleeve",
    title: "Full Sleeve",
    image: "/fullsleeve.jpg",
    href: "/collection?sleeve=full",
  },
  {
    id: "half-sleeve",
    title: "Half Sleeve",
    image: "/halfsleeve.jpg",
    href: "/collection?sleeve=half",
  },
];

/**
 * -------------------------------------------------------------------------
 * TYPES
 * -------------------------------------------------------------------------
 */

export interface Product {
  id: string;
  name: string;
  price: number;
  currency?: string;
  category?: string;
  customizationMethod?: "normal" | "embroidery" | "sublimation" | string;
  description?: string;
  images?: string[];
  imageUrl?: string;
  createdAt?: string;
  badge?: string;
  rating?: number;
  reviewsCount?: number;
}

/**
 * -------------------------------------------------------------------------
 * DEMO PRODUCTS
 * Used only when Firestore has no products or fetching fails.
 * -------------------------------------------------------------------------
 */

const u = (id: string) =>
  `https://images.unsplash.com/${id}?q=80&w=800&auto=format&fit=crop`;

const DEMO_LATEST_PRODUCTS: Product[] = [
  {
    id: "demo-1",
    name: "Street 11 CR7 SIUUU Championship Edition Jersey",
    price: 1899,
    currency: "INR",
    category: "Pro Matchday Kit",
    customizationMethod: "sublimation",
    description:
      "Premium breathable polyester matchday jersey with crisp signature accents.",
    imageUrl: u("photo-1517466787929-bc90951d0974"),
    images: [u("photo-1517466787929-bc90951d0974")],
    badge: "BESTSELLER",
    rating: 4.9,
    reviewsCount: 142,
  },
  {
    id: "demo-2",
    name: "Street 11 LM10 World Champion Edition Kit",
    price: 2199,
    currency: "INR",
    category: "Special Edition",
    customizationMethod: "embroidery",
    description: "Archival detailing and premium embroidered crest.",
    imageUrl: u("photo-1579952363873-27f3bade9f55"),
    images: [u("photo-1579952363873-27f3bade9f55")],
    badge: "WORLD CHAMPION",
    rating: 5.0,
    reviewsCount: 218,
  },
  {
    id: "demo-3",
    name: "JB5 Belligol Blackout Training Top",
    price: 1499,
    currency: "INR",
    category: "Training Wear",
    customizationMethod: "sublimation",
    description:
      "Aerodynamic training top designed for high-intensity performance.",
    imageUrl: u("photo-1522778119026-d647f0596c20"),
    images: [u("photo-1522778119026-d647f0596c20")],
    badge: "NEW DROP",
    rating: 4.8,
    reviewsCount: 89,
  },
  {
    id: "demo-4",
    name: "Retro Madrid 2002 Galactico Edition Jersey",
    price: 2499,
    currency: "INR",
    category: "Retro Vault",
    customizationMethod: "embroidery",
    description: "Vintage football-inspired jersey with classic collar styling.",
    imageUrl: u("photo-1508098682722-e99c43a406b2"),
    images: [u("photo-1508098682722-e99c43a406b2")],
    badge: "RARE RETRO",
    rating: 4.9,
    reviewsCount: 164,
  },
  {
    id: "demo-5",
    name: "Street 11 Pitch Precision Grip Socks",
    price: 699,
    currency: "INR",
    category: "Pro Accessories",
    customizationMethod: "normal",
    description: "Anti-slip football socks designed for maximum traction.",
    imageUrl: u("photo-1518609878373-06d740f60d8b"),
    images: [u("photo-1518609878373-06d740f60d8b")],
    badge: "ESSENTIAL",
    rating: 4.7,
    reviewsCount: 312,
  },
  {
    id: "demo-6",
    name: "Manchester 99 Treble Commemorative Kit",
    price: 2299,
    currency: "INR",
    category: "Retro Vault",
    customizationMethod: "embroidery",
    description: "Classic commemorative football jersey.",
    imageUrl: u("photo-1489944440615-453fc2b6a9a9"),
    images: [u("photo-1489944440615-453fc2b6a9a9")],
    badge: "LIMITED",
    rating: 4.9,
    reviewsCount: 97,
  },
  {
    id: "demo-7",
    name: "Street 11 Pro Tech Windbreaker",
    price: 2799,
    currency: "INR",
    category: "Streetwear",
    customizationMethod: "embroidery",
    description: "Premium weather-resistant streetwear windbreaker.",
    imageUrl: u("photo-1556906781-9a412961c28c"),
    images: [u("photo-1556906781-9a412961c28c")],
    badge: "WINTER DROP",
    rating: 4.8,
    reviewsCount: 76,
  },
  {
    id: "demo-8",
    name: "Custom Name Number Football Kit",
    price: 1999,
    currency: "INR",
    category: "Custom Build",
    customizationMethod: "sublimation",
    description: "Create your own football kit with custom name and number.",
    imageUrl: u("photo-1511886929837-354d827aae26"),
    images: [u("photo-1511886929837-354d827aae26")],
    badge: "CUSTOMIZABLE",
    rating: 5.0,
    reviewsCount: 420,
  },
  {
    id: "demo-9",
    name: "Street 11 Carbon Matchday Shin Guards",
    price: 899,
    currency: "INR",
    category: "Safety & Gear",
    customizationMethod: "normal",
    description: "Lightweight protective football shin guards.",
    imageUrl: u("photo-1543326727-cf6c39e8f84c"),
    images: [u("photo-1543326727-cf6c39e8f84c")],
    badge: "PRO GEAR",
    rating: 4.6,
    reviewsCount: 114,
  },
  {
    id: "demo-10",
    name: "Street 11 Championship Graphic Tee",
    price: 1199,
    currency: "INR",
    category: "Streetwear",
    customizationMethod: "sublimation",
    description: "Premium heavyweight oversized football graphic T-shirt.",
    imageUrl: u("photo-1503342217505-b0a15ec3261c"),
    images: [u("photo-1503342217505-b0a15ec3261c")],
    badge: "TRENDING",
    rating: 4.9,
    reviewsCount: 88,
  },
];

/**
 * -------------------------------------------------------------------------
 * HOME PAGE
 * -------------------------------------------------------------------------
 */

export default function UserHomePage() {
  // PRODUCTS
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [dataSource, setDataSource] = useState<"database" | "preview">(
    "preview"
  );

  // CAROUSEL
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  // QUICK VIEW
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedSize, setSelectedSize] = useState("L");
  const [modalImageIndex, setModalImageIndex] = useState(0);

  /**
   * -----------------------------------------------------------------------
   * FETCH LATEST 10 PRODUCTS
   * -----------------------------------------------------------------------
   */

  useEffect(() => {
    let isMounted = true;

    async function loadProducts() {
      setLoadingProducts(true);

      // First: API route
      try {
        const res = await fetch("/api/products?limit=10");

        if (res.ok) {
          const data = await res.json();

          if (
            data.success &&
            Array.isArray(data.products) &&
            data.products.length > 0 &&
            isMounted
          ) {
            setProducts(data.products);
            setDataSource("database");
            setLoadingProducts(false);
            return;
          }
        }
      } catch (err) {
        console.warn("API route failed, attempting Firestore fallback:", err);
      }

      // Second: Firestore client SDK
      try {
        const productsCol = collection(db, "products");

        const q = query(
          productsCol,
          orderBy("createdAt", "desc"),
          firestoreLimit(10)
        );

        const snapshot = await getDocs(q);

        if (!snapshot.empty) {
          const fetched: Product[] = snapshot.docs.map((d) => {
            const data = d.data();

            const imgs = Array.isArray(data.images)
              ? data.images
              : data.imageUrl
                ? [data.imageUrl]
                : [];

            return {
              id: d.id,
              name: data.name || "Matchday Football Kit",
              price:
                typeof data.price === "number"
                  ? data.price
                  : parseFloat(data.price) || 999,
              currency: data.currency || "INR",
              category: data.category || "Football Kits",
              customizationMethod: data.customizationMethod || "normal",
              description:
                data.description ||
                "High-performance matchday breathable football kit.",
              images:
                imgs.length > 0
                  ? imgs
                  : [data.imageUrl || "/images/placeholder-kit.jpg"],
              imageUrl: data.imageUrl || imgs[0] || "",
              createdAt: data.createdAt ? String(data.createdAt) : undefined,
              badge: "DATABASE DROP",
              rating: 4.9,
              reviewsCount: 88,
            };
          });

          if (isMounted && fetched.length > 0) {
            setProducts(fetched);
            setDataSource("database");
            setLoadingProducts(false);
            return;
          }
        }
      } catch (err) {
        console.warn("Firestore fallback error:", err);
      }

      // Third: Preview products
      if (isMounted) {
        setProducts(DEMO_LATEST_PRODUCTS);
        setDataSource("preview");
        setLoadingProducts(false);
      }
    }

    loadProducts();

    return () => {
      isMounted = false;
    };
  }, []);

  /**
   * -----------------------------------------------------------------------
   * CLOSE MODAL ON ESCAPE
   * -----------------------------------------------------------------------
   */

  useEffect(() => {
    if (!selectedProduct) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedProduct(null);
      }
    };

    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [selectedProduct]);

  /**
   * -----------------------------------------------------------------------
   * CAROUSEL
   * -----------------------------------------------------------------------
   */

  const handleScroll = () => {
    const el = scrollContainerRef.current;

    if (!el) return;

    const maxScroll = el.scrollWidth - el.clientWidth;
    const current = el.scrollLeft;

    setScrollProgress(maxScroll > 0 ? (current / maxScroll) * 100 : 0);
    setCanScrollLeft(current > 10);
    setCanScrollRight(current < maxScroll - 10);
  };

  const scrollByAmount = (direction: "left" | "right") => {
    scrollContainerRef.current?.scrollBy({
      left: direction === "left" ? -420 : 420,
      behavior: "smooth",
    });
  };

  const openProduct = (product: Product) => {
    setModalImageIndex(0);
    setSelectedSize("L");
    setSelectedProduct(product);
  };

  return (
    <div className="relative min-h-screen bg-[#F7F5F0] text-black selection:bg-black selection:text-[#F7F5F0] overflow-x-hidden">
      <style>{`
        @keyframes s11-marquee {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }

        .animate-marquee {
          width: max-content;
          animation: s11-marquee 30s linear infinite;
        }

        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }

        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }

        @keyframes s11-fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .animate-fadeIn {
          animation: s11-fadeIn .25s ease-out;
        }

        @media (prefers-reduced-motion: reduce) {
          .animate-marquee {
            animation: none !important;
          }

          *, *::before, *::after {
            scroll-behavior: auto !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>

      {/* =========================================================
          PREMIUM ANIMATED PLAYER JERSEY SHOWCASE
      ========================================================= */}

      <PlayerJerseyShowcase />

      {/* =========================================================
          LATEST 10 PRODUCTS
      ========================================================= */}

      <section
        id="latest-drops"
        className="relative py-16 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 pb-6 border-b border-black/15">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#EFECE4] border border-black/15 rounded-full text-black text-xs font-mono uppercase tracking-widest mb-3">
              <span className="w-2 h-2 rounded-full bg-black animate-pulse" />
              <span>
                {dataSource === "database" ? "Live Vault Drops" : "Latest Vault Drops"}
              </span>
            </div>

            <h2
              className={`${bebas.className} text-4xl sm:text-6xl uppercase tracking-wide text-black leading-none`}
            >
              New Arrivals
            </h2>

            <p className="text-black/70 text-sm sm:text-base mt-2 max-w-xl">
              Freshly dropped football kits, custom embroidery pieces, and
              matchday gear. Scroll to explore the freshest releases.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-right">
              <span className="text-xs font-mono uppercase tracking-widest text-black/55 block">
                Scroll Progress
              </span>

              <span className="text-sm font-mono text-black font-bold">
                {Math.round(scrollProgress)}%
              </span>
            </div>

            <div className="flex items-center gap-2">
              {(["left", "right"] as const).map((dir) => {
                const enabled =
                  dir === "left" ? canScrollLeft : canScrollRight;

                return (
                  <button
                    key={dir}
                    onClick={() => scrollByAmount(dir)}
                    disabled={!enabled}
                    aria-label={`Scroll ${dir}`}
                    className={`p-3 rounded-xl border transition-all cursor-pointer ${
                      enabled
                        ? "bg-white border-black text-black hover:bg-black hover:text-[#FAF9F6] shadow-xs"
                        : "bg-[#EFECE4] border-black/10 text-black/30 cursor-not-allowed"
                    }`}
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d={
                          dir === "left"
                            ? "M15.75 19.5L8.25 12l7.5-7.5"
                            : "M8.25 4.5l7.5 7.5-7.5 7.5"
                        }
                      />
                    </svg>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* LOADING SKELETON */}
        {loadingProducts ? (
          <div className="flex gap-6 overflow-hidden py-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="min-w-[280px] sm:min-w-[340px] rounded-2xl bg-white border border-black/10 p-4 space-y-4 animate-pulse"
              >
                <div className="aspect-[4/5] bg-[#EFECE4] rounded-xl" />
                <div className="h-4 bg-[#EFECE4] rounded w-3/4" />
                <div className="h-4 bg-[#EFECE4] rounded w-1/2" />
                <div className="h-10 bg-[#EFECE4] rounded-lg" />
              </div>
            ))}
          </div>
        ) : (
          /* PRODUCT CAROUSEL */
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="flex gap-6 overflow-x-auto no-scrollbar scroll-smooth py-4 px-1 -mx-1 snap-x snap-mandatory"
          >
            {products.map((product, index) => {
              const displayImg =
                product.imageUrl ||
                (product.images && product.images[0]) ||
                FALLBACK_IMG;

              return (
                <div
                  key={product.id || index}
                  className="min-w-[290px] sm:min-w-[340px] max-w-[340px] snap-start rounded-2xl bg-white border border-black/10 hover:border-black transition-all duration-300 p-4 flex flex-col justify-between group shadow-sm hover:shadow-editorial transform hover:-translate-y-1.5"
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

                      <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
                        <span className="px-2.5 py-1 rounded bg-[#FAF9F6]/95 backdrop-blur-md border border-black/20 text-black font-mono text-[10px] font-bold uppercase tracking-wider">
                          #{index + 1} LATEST
                        </span>

                        {product.customizationMethod && (
                          <span className="px-2.5 py-0.5 rounded bg-white/95 border border-black text-black font-extrabold text-[10px] uppercase tracking-wider">
                            {product.customizationMethod}
                          </span>
                        )}
                      </div>

                      {/* QUICK VIEW OVERLAY */}
                      <button
                        onClick={() => openProduct(product)}
                        aria-label={`Quick view ${product.name}`}
                        className="absolute inset-0 bg-[#FAF9F6]/45 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
                      >
                        <span className="px-4 py-2 rounded-lg bg-[#FAF9F6] border-2 border-black text-black font-black uppercase text-xs flex items-center gap-2 shadow-md">
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
                            />
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                            />
                          </svg>
                          Quick View
                        </span>
                      </button>
                    </div>

                    {/* PRODUCT DETAILS */}
                    <p className="text-[11px] font-mono uppercase tracking-widest text-black/60 mb-1">
                      {product.category || "Football Kit"}
                    </p>

                    <h3
                      className={`${bebas.className} text-xl tracking-wide text-black uppercase line-clamp-1`}
                    >
                      {product.name}
                    </h3>

                    <p className="text-xs text-black/70 line-clamp-2 mt-1 leading-relaxed">
                      {product.description}
                    </p>
                  </div>

                  {/* PRICE AND BUY */}
                  <div className="pt-4 mt-3 border-t border-black/10 flex items-center justify-between">
                    <div>
                      <span className="text-xs text-black/45 line-through mr-2 font-mono">
                        ₹{Math.round(product.price * 1.3).toLocaleString("en-IN")}
                      </span>

                      <span className="text-xl font-black text-black font-mono">
                        ₹{product.price.toLocaleString("en-IN")}
                      </span>
                    </div>

                    <button
                      onClick={() => openProduct(product)}
                      className="px-3.5 py-2 rounded-lg bg-[#FAF9F6] border border-black text-black hover:bg-black hover:text-[#FAF9F6] font-extrabold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Buy Now</span>
                      <ArrowIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* =========================================================
          SHOP BY SLEEVE
          Full-bleed image tiles. Title is centred, black, Bebas Neue.
      ========================================================= */}

      <section
        id="shop-by-sleeve"
        aria-label="Shop by sleeve"
        className="w-full border-y border-black/15"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-black/15">
          {SLEEVE_CATEGORIES.map((cat, i) => (
            <Link
              key={cat.id}
              href={cat.href}
              aria-label={`Shop ${cat.title}`}
              className="group relative block w-full aspect-[4/5] sm:aspect-[16/10] md:aspect-[3/4] lg:aspect-[4/5] overflow-hidden bg-[#EFECE4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-black"
            >
              <Image
                src={cat.image}
                alt={cat.title}
                fill
                sizes="(min-width: 768px) 33vw, 100vw"
                priority={i === 0}
                className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
              />

              {/* Subtle off-white light veil so black Bebas Neue title stays crisp */}
              <div className="absolute inset-0 bg-[#F7F5F0]/30 group-hover:bg-[#F7F5F0]/45 transition-colors duration-300" />

              {/* CENTRED BLACK BEBAS NEUE TITLE */}
              <div className="absolute inset-0 flex items-center justify-center px-4 pointer-events-none">
                <div className="bg-[#FAF9F6]/85 backdrop-blur-md border border-black/20 px-6 py-3 rounded-lg shadow-sm transition-transform duration-300 group-hover:scale-105">
                  <h2
                    className={`${bebas.className} text-black uppercase text-center leading-none tracking-wider whitespace-nowrap text-[clamp(2.75rem,11vw,4.25rem)] sm:text-6xl md:text-5xl lg:text-6xl xl:text-7xl`}
                  >
                    {cat.title}
                  </h2>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* =========================================================
          FULL COLLECTION CALLOUT BANNER
      ========================================================= */}

      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="relative rounded-3xl overflow-hidden bg-[#EFECE4] border-2 border-black/15 p-8 sm:p-12 text-center shadow-editorial">
          <div className="relative z-10 max-w-3xl mx-auto space-y-6">
            <span className="px-4 py-1.5 rounded-full bg-white border border-black/20 text-black font-mono text-xs uppercase tracking-widest inline-block">
              Complete Football Arsenal
            </span>

            <h3
              className={`${bebas.className} text-4xl sm:text-6xl uppercase tracking-wide text-black leading-none`}
            >
              LOOKING FOR MORE?
              <span className="block mt-1">
                EXPLORE THE FULL VAULT COLLECTION
              </span>
            </h3>

            <p className="text-black/75 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
              Authentic retro classics, player edition kits, training hoodies,
              and bespoke custom jerseys. Choose your colors, numbers, and
              customization method.
            </p>

            <div className="pt-2">
              <Link
                href={FULL_COLLECTION_ROUTE}
                className={`${bebas.className} inline-flex items-center gap-3 px-10 py-4 rounded-2xl bg-white border-2 border-black text-black hover:bg-black hover:text-[#FAF9F6] text-2xl sm:text-3xl uppercase tracking-wider shadow-sm hover:scale-105 active:scale-95 transition-all transform hover:-translate-y-0.5`}
              >
                <span>VIEW FULL COLLECTION</span>
                <ArrowIcon className="w-6 h-6" />
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-4 text-xs font-mono text-black/70">
              <span className="text-black/60">Popular Categories:</span>

              {[
                "Retro Kits",
                "2026/27 Drops",
                "Fan Edition",
                "Player Issue",
                "Tracksuits",
                "Accessories",
              ].map((cat) => (
                <Link
                  key={cat}
                  href={FULL_COLLECTION_ROUTE}
                  className="px-3 py-1 rounded-full bg-white border border-black/15 text-black hover:bg-black hover:text-[#FAF9F6] hover:border-black transition-colors"
                >
                  {cat}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          FEATURES
      ========================================================= */}

      <section
        id="features"
        className="relative py-16 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-black/15"
      >
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs font-mono text-black/65 uppercase tracking-widest block mb-2">
            Engineered For Champions
          </span>

          <h2
            className={`${bebas.className} text-4xl sm:text-5xl uppercase text-black tracking-wide leading-none`}
          >
            WHY BALLERS CHOOSE STREET 11
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: "01",
              title: "100% Matchday Dri-Fit",
              desc: "Engineered with breathable aerodynamic microfiber fabric designed to keep you cool under peak pressure.",
            },
            {
              icon: "02",
              title: "Pro Embroidery & Print",
              desc: "Authentic club badges stitched with high-density embroidery and fade-proof sublimation.",
            },
            {
              icon: "03",
              title: "Express Dispatched",
              desc: "Orders processed and shipped within 24-48 hours with live tracking delivered right to your WhatsApp.",
            },
            {
              icon: "04",
              title: "Hassle-Free Exchanges",
              desc: "Wrong size? We offer rapid seamless size exchanges so your matchday kit fits with absolute perfection.",
            },
          ].map((f) => (
            <div
              key={f.title}
              className="p-6 rounded-2xl bg-white border border-black/10 hover:border-black transition-all group hover:shadow-editorial"
            >
              <div
                className={`${bebas.className} text-3xl text-black/40 group-hover:text-black mb-3 transition-colors`}
              >
                {f.icon}
              </div>

              <h4
                className={`${bebas.className} text-2xl uppercase text-black tracking-wide mb-2`}
              >
                {f.title}
              </h4>

              <p className="text-xs text-black/70 leading-relaxed">{f.desc}</p>
            </div>
          ))}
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-md animate-fadeIn"
        >
          <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#FAF9F6] border-2 border-black rounded-3xl p-6 sm:p-8 shadow-editorial-lg text-black">
            <button
              onClick={() => setSelectedProduct(null)}
              aria-label="Close"
              className="absolute top-5 right-5 z-10 p-2 rounded-full bg-white border border-black/20 text-black hover:bg-black hover:text-[#FAF9F6] transition-colors cursor-pointer"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              {/* MODAL IMAGE */}
              <div>
                <div className="aspect-[4/5] rounded-2xl overflow-hidden bg-[#EFECE4] border border-black/15">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      (selectedProduct.images &&
                        selectedProduct.images[modalImageIndex]) ||
                      selectedProduct.imageUrl ||
                      FALLBACK_IMG
                    }
                    alt={selectedProduct.name}
                    className="w-full h-full object-cover"
                  />
                </div>

                {selectedProduct.images &&
                  selectedProduct.images.length > 1 && (
                    <div className="flex gap-2 mt-3">
                      {selectedProduct.images.map((img, idx) => (
                        <button
                          key={idx}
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
                            alt={`View ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
              </div>

              {/* MODAL DETAILS */}
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-black px-2.5 py-0.5 rounded bg-[#EFECE4] border border-black/20">
                    {selectedProduct.category || "Pro Football Kit"}
                  </span>

                  <h3
                    className={`${bebas.className} text-2xl sm:text-3xl uppercase text-black mt-2 leading-tight tracking-wide`}
                  >
                    {selectedProduct.name}
                  </h3>
                </div>

                <div className="flex items-baseline gap-3 flex-wrap">
                  <span className="text-2xl font-black text-black font-mono">
                    ₹{selectedProduct.price.toLocaleString("en-IN")}
                  </span>

                  <span className="text-sm text-black/45 line-through font-mono">
                    ₹
                    {Math.round(selectedProduct.price * 1.35).toLocaleString(
                      "en-IN"
                    )}
                  </span>

                  <span className="text-xs font-mono text-black font-bold bg-[#EFECE4] px-2 py-0.5 rounded border border-black/15">
                    SAVE 25%
                  </span>
                </div>

                <p className="text-xs text-black/75 leading-relaxed">
                  {selectedProduct.description}
                </p>

                {selectedProduct.customizationMethod && (
                  <div className="p-3 rounded-xl bg-[#EFECE4] border border-black/15 text-xs">
                    <span className="text-black/60 block font-mono">
                      Customization Method:
                    </span>

                    <span className="text-black font-bold uppercase">
                      {selectedProduct.customizationMethod} Craftsmanship
                    </span>
                  </div>
                )}

                {/* SIZE SELECTION */}
                <div>
                  <span className="text-xs font-mono uppercase tracking-widest text-black/65 block mb-2">
                    Select Matchday Size:
                  </span>

                  <div className="flex gap-2">
                    {["S", "M", "L", "XL", "XXL"].map((size) => (
                      <button
                        key={size}
                        onClick={() => setSelectedSize(size)}
                        aria-pressed={selectedSize === size}
                        className={`w-10 h-10 rounded-lg font-bold font-mono text-xs uppercase border transition-all cursor-pointer ${
                          selectedSize === size
                            ? "bg-black text-[#FAF9F6] border-black shadow-sm"
                            : "bg-white text-black border-black/20 hover:border-black"
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                {/* ORDER */}
                <div className="space-y-2 pt-2">
                  <Link
                    href={FULL_COLLECTION_ROUTE}
                    className="w-full py-3.5 rounded-xl bg-white border-2 border-black text-black hover:bg-black hover:text-[#FAF9F6] font-black uppercase text-sm tracking-wider flex items-center justify-center gap-2 transition-all"
                  >
                    <span>Proceed To Order (Size {selectedSize})</span>
                    <ArrowIcon />
                  </Link>

                  <button
                    onClick={() => setSelectedProduct(null)}
                    className="w-full py-2.5 rounded-xl border border-black/15 text-black/70 hover:text-black hover:border-black text-xs uppercase tracking-wider font-mono transition-colors cursor-pointer"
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
