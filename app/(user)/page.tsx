
"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { db } from "@/app/lib/firebase";
import { ArrowIcon } from "@/app/components/icon";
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
 * CONFIGURATION
 * -------------------------------------------------------------------------
 */

const FULL_COLLECTION_ROUTE = "/collection";

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1517466787929-bc90951d0974?q=80&w=800&auto=format&fit=crop";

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
 * These are not added to the database.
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
      "Premium breathable polyester matchday jersey with gold accents.",
    imageUrl: u("photo-1517466787929-bc90951d0974"),
    images: [u("photo-1517466787929-bc90951d0974")],
    badge: "BESTSELLER",
    rating: 4.9,
    reviewsCount: 142,
  },
  {
    id: "demo-2",
    name: "Street 11 LM10 World Champion Golden Kit",
    price: 2199,
    currency: "INR",
    category: "Special Edition",
    customizationMethod: "embroidery",
    description:
      "Golden detailing and premium embroidered crest.",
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
    name: "Retro Madrid 2002 Galactico Gold Jersey",
    price: 2499,
    currency: "INR",
    category: "Retro Vault",
    customizationMethod: "embroidery",
    description:
      "Vintage football-inspired jersey with classic collar styling.",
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
    description:
      "Anti-slip football socks designed for maximum traction.",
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
    description:
      "Classic commemorative football jersey.",
    imageUrl: u("photo-1489944440615-453fc2b6a9a9"),
    images: [u("photo-1489944440615-453fc2b6a9a9")],
    badge: "LIMITED",
    rating: 4.9,
    reviewsCount: 97,
  },
  {
    id: "demo-7",
    name: "Street 11 Black Gold Pro Tech Windbreaker",
    price: 2799,
    currency: "INR",
    category: "Streetwear",
    customizationMethod: "embroidery",
    description:
      "Premium weather-resistant streetwear windbreaker.",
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
    description:
      "Create your own football kit with custom name and number.",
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
    description:
      "Lightweight protective football shin guards.",
    imageUrl: u("photo-1543326727-cf6c39e8f84c"),
    images: [u("photo-1543326727-cf6c39e8f84c")],
    badge: "PRO GEAR",
    rating: 4.6,
    reviewsCount: 114,
  },
  {
    id: "demo-10",
    name: "Street 11 Golden Boot Graphic Tee",
    price: 1199,
    currency: "INR",
    category: "Streetwear",
    customizationMethod: "sublimation",
    description:
      "Premium heavyweight oversized football graphic T-shirt.",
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
  const [dataSource, setDataSource] = useState<
    "database" | "preview"
  >("preview");

  // CAROUSEL
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  // QUICK VIEW
  const [selectedProduct, setSelectedProduct] =
    useState<Product | null>(null);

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
        console.warn(
          "API route failed, attempting Firestore fallback:",
          err
        );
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

              customizationMethod:
                data.customizationMethod || "normal",

              description:
                data.description ||
                "High-performance matchday breathable football kit.",

              images:
                imgs.length > 0
                  ? imgs
                  : [
                      data.imageUrl ||
                        "/images/placeholder-kit.jpg",
                    ],

              imageUrl: data.imageUrl || imgs[0] || "",

              createdAt: data.createdAt
                ? String(data.createdAt)
                : undefined,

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

    setScrollProgress(
      maxScroll > 0
        ? (current / maxScroll) * 100
        : 0
    );

    setCanScrollLeft(current > 10);
    setCanScrollRight(current < maxScroll - 10);
  };

  const scrollByAmount = (
    direction: "left" | "right"
  ) => {
    scrollContainerRef.current?.scrollBy({
      left: direction === "left" ? -420 : 420,
      behavior: "smooth",
    });
  };

  /**
   * -----------------------------------------------------------------------
   * OPEN PRODUCT
   * -----------------------------------------------------------------------
   */

  const openProduct = (product: Product) => {
    setModalImageIndex(0);
    setSelectedSize("L");
    setSelectedProduct(product);
  };

  /**
   * -----------------------------------------------------------------------
   * RENDER
   * -----------------------------------------------------------------------
   */

  return (
    <div className="relative min-h-screen bg-[#050505] text-white selection:bg-yellow-400 selection:text-black overflow-x-hidden">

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
          TOP TICKER
      ========================================================= */}

      <div className="w-full bg-yellow-400 text-black py-2 font-black uppercase tracking-wider text-xs sm:text-sm overflow-hidden border-b-2 border-yellow-500 shadow-md">

        <div className="animate-marquee whitespace-nowrap flex items-center gap-8 font-mono">

          {[0, 1].map((n) => (
            <React.Fragment key={n}>
              <span>⚡ STREET 11 FOOTBALL VAULT ⚡</span>
              <span>OFFICIAL MATCHDAY KITS</span>
              <span>CUSTOM EMBROIDERY & SUBLIMATION</span>
              <span>SHIPPING ALL OVER INDIA</span>
            </React.Fragment>
          ))}

        </div>
      </div>

      {/* =========================================================
          NAVIGATION
      ========================================================= */}

      <header className="sticky top-0 z-40 backdrop-blur-xl bg-black/80 border-b border-yellow-500/20">

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">

          <Link
            href="/"
            className="flex items-center gap-3 group"
          >
            <div className="w-11 h-11 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-lg flex items-center justify-center font-black text-black text-2xl shadow-[0_0_20px_rgba(250,204,21,0.5)] transform -skew-x-6 group-hover:scale-105 transition-all">
              11
            </div>

            <div>
              <div className="text-xl sm:text-2xl font-black tracking-tighter uppercase text-white flex items-center gap-1.5">
                STREET <span className="text-yellow-400">11</span>

                <span className="text-[10px] bg-yellow-400/20 text-yellow-300 px-1.5 py-0.5 rounded border border-yellow-400/30 font-mono tracking-normal">
                  PRO
                </span>
              </div>

              <p className="text-[10px] text-zinc-400 tracking-widest uppercase font-mono">
                The Football Custom Vault
              </p>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-semibold tracking-wider uppercase text-zinc-300">

            <a
              href="#jersey-showcase"
              className="hover:text-yellow-400 transition-colors flex items-center gap-1.5"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse" />
              Player Showcase
            </a>

            <a
              href="#latest-drops"
              className="hover:text-yellow-400 transition-colors"
            >
              Latest 10 Drops
            </a>

            <a
              href="#features"
              className="hover:text-yellow-400 transition-colors"
            >
              Craftsmanship
            </a>

            <Link
              href={FULL_COLLECTION_ROUTE}
              className="hover:text-yellow-400 transition-colors text-yellow-400 font-bold"
            >
              Full Collection
            </Link>

          </nav>

          <div className="flex items-center gap-3">

            <Link
              href={FULL_COLLECTION_ROUTE}
              className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-yellow-400 text-black font-extrabold text-sm tracking-wide uppercase hover:bg-yellow-300 shadow-[0_0_25px_rgba(250,204,21,0.4)] transition-all transform hover:-translate-y-0.5"
            >
              <span>Explore Vault</span>
              <ArrowIcon />
            </Link>

            <Link
              href="/adminLogin"
              title="Admin Portal"
              aria-label="Admin Portal"
              className="p-2.5 rounded-lg border border-yellow-500/20 text-zinc-400 hover:text-yellow-400 hover:border-yellow-400/50 transition-all bg-zinc-900/50"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
                />
              </svg>
            </Link>

          </div>
        </div>
      </header>

      {/* =========================================================
          PREMIUM ANIMATED PLAYER JERSEY SHOWCASE
          Five players - Independent of Firestore products
      ========================================================= */}

      <PlayerJerseyShowcase />

      {/* =========================================================
          LATEST 10 PRODUCTS
      ========================================================= */}

      <section
        id="latest-drops"
        className="relative py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full"
      >

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 pb-6 border-b border-yellow-500/20">

          <div>

            <div className="inline-flex items-center gap-2 px-3 py-1 bg-yellow-400/10 border border-yellow-400/30 rounded-full text-yellow-400 text-xs font-mono uppercase tracking-widest mb-3">

              <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />

              <span>
                {dataSource === "database"
                  ? "LIVE FROM DATABASE • LATEST 10 ITEMS"
                  : "PREVIEW COLLECTION • LATEST 10 ITEMS"}
              </span>

            </div>

            <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-white">
              LATEST <span className="text-yellow-400">10 PRODUCTS</span>
            </h2>

            <p className="text-zinc-400 text-sm sm:text-base mt-2 max-w-xl">
              Freshly dropped football kits, custom embroidery
              pieces, and matchday gear. Scroll to explore the
              freshest releases.
            </p>

          </div>

          <div className="flex items-center gap-4">

            <div className="hidden sm:block text-right">
              <span className="text-xs font-mono uppercase tracking-widest text-zinc-500 block">
                Scroll Progress
              </span>

              <span className="text-sm font-mono text-yellow-400 font-bold">
                {Math.round(scrollProgress)}%
              </span>
            </div>

            <div className="flex items-center gap-2">

              {(["left", "right"] as const).map((dir) => {

                const enabled =
                  dir === "left"
                    ? canScrollLeft
                    : canScrollRight;

                return (
                  <button
                    key={dir}
                    onClick={() => scrollByAmount(dir)}
                    disabled={!enabled}
                    aria-label={`Scroll ${dir}`}
                    className={`p-3 rounded-xl border transition-all ${
                      enabled
                        ? "bg-zinc-900 border-yellow-500/40 text-yellow-400 hover:bg-yellow-400 hover:text-black shadow-[0_0_15px_rgba(250,204,21,0.2)]"
                        : "bg-zinc-950 border-zinc-800 text-zinc-600 cursor-not-allowed"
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

        {/* PROGRESS BAR */}

        <div className="w-full bg-zinc-900 h-1.5 rounded-full overflow-hidden mb-8">
          <div
            className="bg-gradient-to-r from-yellow-400 to-yellow-600 h-full transition-all duration-300 rounded-full shadow-[0_0_10px_#facc15]"
            style={{
              width: `${Math.max(10, scrollProgress)}%`,
            }}
          />
        </div>

        {/* LOADING SKELETON */}

        {loadingProducts ? (

          <div className="flex gap-6 overflow-hidden py-4">

            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="min-w-[280px] sm:min-w-[340px] rounded-2xl bg-zinc-900/50 border border-zinc-800 p-4 space-y-4 animate-pulse"
              >
                <div className="aspect-[4/5] bg-zinc-800 rounded-xl" />
                <div className="h-4 bg-zinc-800 rounded w-3/4" />
                <div className="h-4 bg-zinc-800 rounded w-1/2" />
                <div className="h-10 bg-zinc-800 rounded-lg" />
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
                  className="min-w-[290px] sm:min-w-[340px] max-w-[340px] snap-start rounded-2xl bg-gradient-to-b from-zinc-900/90 to-zinc-950 border border-yellow-500/20 hover:border-yellow-400 transition-all duration-300 p-4 flex flex-col justify-between group shadow-lg hover:shadow-[0_0_30px_rgba(250,204,21,0.2)] transform hover:-translate-y-1.5"
                >

                  <div>

                    {/* PRODUCT IMAGE */}

                    <div className="relative aspect-[4/5] rounded-xl overflow-hidden bg-black mb-4 border border-zinc-800 group-hover:border-yellow-500/40 transition-colors">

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

                        <span className="px-2.5 py-1 rounded bg-black/80 backdrop-blur-md border border-yellow-400/40 text-yellow-300 font-mono text-[10px] font-bold uppercase tracking-wider">
                          #{index + 1} LATEST
                        </span>

                        {product.customizationMethod && (
                          <span className="px-2.5 py-0.5 rounded bg-yellow-400 text-black font-extrabold text-[10px] uppercase tracking-wider">
                            {product.customizationMethod}
                          </span>
                        )}

                      </div>

                      {/* QUICK VIEW OVERLAY */}

                      <button
                        onClick={() => openProduct(product)}
                        aria-label={`Quick view ${product.name}`}
                        className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity flex items-center justify-center"
                      >

                        <span className="px-4 py-2 rounded-lg bg-yellow-400 text-black font-black uppercase text-xs flex items-center gap-2">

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

                    <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-400 mb-1">
                      {product.category || "Football Kit"}
                    </p>

                    <h3 className="text-base font-bold text-white uppercase line-clamp-1 group-hover:text-yellow-400 transition-colors">
                      {product.name}
                    </h3>

                    <p className="text-xs text-zinc-400 line-clamp-2 mt-1 leading-relaxed">
                      {product.description}
                    </p>

                  </div>

                  {/* PRICE AND BUY */}

                  <div className="pt-4 mt-3 border-t border-zinc-800 flex items-center justify-between">

                    <div>
                      <span className="text-xs text-zinc-400 line-through mr-2 font-mono">
                        ₹{Math.round(product.price * 1.3).toLocaleString("en-IN")}
                      </span>

                      <span className="text-xl font-black text-yellow-400 font-mono">
                        ₹{product.price.toLocaleString("en-IN")}
                      </span>
                    </div>

                    <button
                      onClick={() => openProduct(product)}
                      className="px-3.5 py-2 rounded-lg bg-yellow-400/10 border border-yellow-400/40 text-yellow-300 hover:bg-yellow-400 hover:text-black font-extrabold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5"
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

        {/* =========================================================
            FULL COLLECTION CTA
        ========================================================= */}

        <div className="mt-16 pt-12 border-t border-yellow-500/20">

          <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-zinc-950 via-zinc-900 to-black border-2 border-yellow-500/40 p-8 sm:p-12 text-center shadow-[0_0_50px_rgba(250,204,21,0.2)]">

            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-48 bg-yellow-400/10 blur-[100px] rounded-full pointer-events-none" />

            <div className="relative z-10 max-w-3xl mx-auto space-y-6">

              <span className="px-4 py-1.5 rounded-full bg-yellow-400/10 border border-yellow-400/30 text-yellow-400 font-mono text-xs uppercase tracking-widest inline-block">
                ⚡ COMPLETE FOOTBALL ARSENAL ⚡
              </span>

              <h3 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-white leading-tight">
                LOOKING FOR MORE?
                <br />

                <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-amber-300 to-yellow-500">
                  EXPLORE THE FULL VAULT COLLECTION
                </span>
              </h3>

              <p className="text-zinc-300 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
                Authentic retro classics, player edition kits,
                training hoodies, and bespoke custom jerseys.
                Choose your colors, numbers, and customization method.
              </p>

              <div className="pt-2">

                <Link
                  href={FULL_COLLECTION_ROUTE}
                  className="inline-flex items-center gap-3 px-10 py-5 rounded-2xl bg-gradient-to-r from-yellow-400 via-yellow-300 to-yellow-500 text-black font-black text-lg sm:text-xl uppercase tracking-wider shadow-[0_0_40px_rgba(250,204,21,0.5)] hover:scale-105 active:scale-95 transition-all transform hover:-translate-y-1"
                >
                  <span>VIEW FULL COLLECTION</span>
                  <ArrowIcon className="w-6 h-6" />
                </Link>

              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-4 text-xs font-mono text-zinc-400">

                <span className="text-zinc-500">
                  Popular Categories:
                </span>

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
                    className="px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 hover:border-yellow-400/50 hover:text-yellow-400 transition-colors"
                  >
                    {cat}
                  </Link>

                ))}

              </div>
            </div>
          </div>
        </div>

      </section>

      {/* =========================================================
          FEATURES
      ========================================================= */}

      <section
        id="features"
        className="relative py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-yellow-500/20"
      >

        <div className="text-center max-w-2xl mx-auto mb-16">

          <span className="text-xs font-mono text-yellow-400 uppercase tracking-widest block mb-2">
            Engineered For Champions
          </span>

          <h2 className="text-3xl sm:text-4xl font-black uppercase text-white tracking-tight">
            WHY BALLERS CHOOSE{" "}
            <span className="text-yellow-400">
              STREET 11
            </span>
          </h2>

        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

          {[
            {
              icon: "⚽",
              title: "100% Matchday Dri-Fit",
              desc: "Engineered with breathable aerodynamic microfiber fabric designed to keep you cool under peak pressure.",
            },
            {
              icon: "🪡",
              title: "Pro Embroidery & Print",
              desc: "Authentic club badges stitched with high-density embroidery and fade-proof sublimation.",
            },
            {
              icon: "⚡",
              title: "Express Dispatched",
              desc: "Orders processed and shipped within 24-48 hours with live tracking delivered right to your WhatsApp.",
            },
            {
              icon: "🛡️",
              title: "Hassle-Free Exchanges",
              desc: "Wrong size? We offer rapid seamless size exchanges so your matchday kit fits with absolute perfection.",
            },
          ].map((f) => (

            <div
              key={f.title}
              className="p-6 rounded-2xl bg-zinc-900/40 border border-yellow-500/20 hover:border-yellow-400 transition-all group hover:bg-zinc-900/80 hover:shadow-[0_0_25px_rgba(250,204,21,0.15)]"
            >

              <div className="text-3xl mb-4 group-hover:scale-125 transition-transform inline-block">
                {f.icon}
              </div>

              <h4 className="text-lg font-bold uppercase text-white mb-2 group-hover:text-yellow-400 transition-colors">
                {f.title}
              </h4>

              <p className="text-xs text-zinc-400 leading-relaxed">
                {f.desc}
              </p>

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
            e.target === e.currentTarget &&
            setSelectedProduct(null)
          }
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn"
        >

          <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-zinc-950 border-2 border-yellow-400 rounded-3xl p-6 sm:p-8 shadow-[0_0_60px_rgba(250,204,21,0.3)]">

            <button
              onClick={() => setSelectedProduct(null)}
              aria-label="Close"
              className="absolute top-5 right-5 z-10 p-2 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-400 hover:text-white hover:border-yellow-400 transition-colors"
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

                <div className="aspect-[4/5] rounded-2xl overflow-hidden bg-black border border-yellow-500/30">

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
                          className={`w-14 h-14 rounded-lg overflow-hidden border-2 transition-all ${
                            modalImageIndex === idx
                              ? "border-yellow-400 scale-105"
                              : "border-zinc-800 opacity-60"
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

                  <span className="text-[10px] font-mono uppercase tracking-widest text-yellow-400 px-2 py-0.5 rounded bg-yellow-400/10 border border-yellow-400/30">
                    {selectedProduct.category || "Pro Football Kit"}
                  </span>

                  <h3 className="text-xl sm:text-2xl font-black uppercase text-white mt-2 leading-tight">
                    {selectedProduct.name}
                  </h3>

                </div>

                <div className="flex items-baseline gap-3 flex-wrap">

                  <span className="text-2xl font-black text-yellow-400 font-mono">
                    ₹{selectedProduct.price.toLocaleString("en-IN")}
                  </span>

                  <span className="text-sm text-zinc-500 line-through font-mono">
                    ₹{Math.round(selectedProduct.price * 1.35).toLocaleString("en-IN")}
                  </span>

                  <span className="text-xs font-mono text-emerald-400 font-bold">
                    (SAVE 25%)
                  </span>

                </div>

                <p className="text-xs text-zinc-300 leading-relaxed">
                  {selectedProduct.description}
                </p>

                {selectedProduct.customizationMethod && (

                  <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-xs">

                    <span className="text-zinc-400 block font-mono">
                      Customization Method:
                    </span>

                    <span className="text-yellow-400 font-bold uppercase">
                      {selectedProduct.customizationMethod} Craftsmanship
                    </span>

                  </div>

                )}

                {/* SIZE SELECTION */}

                <div>

                  <span className="text-xs font-mono uppercase tracking-widest text-zinc-400 block mb-2">
                    Select Matchday Size:
                  </span>

                  <div className="flex gap-2">

                    {["S", "M", "L", "XL", "XXL"].map((size) => (

                      <button
                        key={size}
                        onClick={() => setSelectedSize(size)}
                        aria-pressed={selectedSize === size}
                        className={`w-10 h-10 rounded-lg font-bold font-mono text-xs uppercase border transition-all ${
                          selectedSize === size
                            ? "bg-yellow-400 text-black border-yellow-400 shadow-[0_0_15px_rgba(250,204,21,0.4)]"
                            : "bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-yellow-500/40"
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
                    className="w-full py-3.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-black uppercase text-sm tracking-wider flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(250,204,21,0.3)] transition-all"
                  >
                    <span>
                      Proceed To Order (Size {selectedSize})
                    </span>

                    <ArrowIcon />
                  </Link>

                  <button
                    onClick={() => setSelectedProduct(null)}
                    className="w-full py-2.5 rounded-xl border border-zinc-800 text-zinc-400 hover:text-white text-xs uppercase tracking-wider font-mono transition-colors"
                  >
                    Close Preview
                  </button>

                </div>

              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          FOOTER
      ========================================================= */}

      <footer className="border-t border-yellow-500/20 bg-black pt-16 pb-12">

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">

            {/* BRAND */}

            <div className="space-y-4 md:col-span-1">

              <div className="flex items-center gap-3">

                <div className="w-10 h-10 bg-yellow-400 rounded-lg flex items-center justify-center font-black text-black text-xl shadow-[0_0_15px_rgba(250,204,21,0.4)] transform -skew-x-6">
                  11
                </div>

                <span className="text-xl font-black uppercase tracking-tight text-white">
                  STREET <span className="text-yellow-400">11</span> STORE
                </span>

              </div>

              <p className="text-xs text-zinc-400 leading-relaxed">
                The premier hub for bespoke football kits, player
                edition streetwear, and authentic embroidery craftsmanship.
              </p>

              <div className="text-xs text-yellow-400/90 font-mono">
                CR7 • MESSI • BELLINGHAM • THE LEGENDS LIVE HERE
              </div>

            </div>

            {/* EXPLORE */}

            <div>

              <h5 className="text-xs font-mono uppercase tracking-widest text-yellow-400 mb-4">
                Explore The Arena
              </h5>

              <ul className="space-y-2 text-xs text-zinc-400 font-medium">

                <li>
                  <a href="#jersey-showcase" className="hover:text-yellow-400 transition-colors">
                    Player Jersey Showcase
                  </a>
                </li>

                <li>
                  <a href="#latest-drops" className="hover:text-yellow-400 transition-colors">
                    Latest 10 Products
                  </a>
                </li>

                <li>
                  <Link href={FULL_COLLECTION_ROUTE} className="hover:text-yellow-400 transition-colors text-yellow-400">
                    View Full Collection
                  </Link>
                </li>

                <li>
                  <a href="#features" className="hover:text-yellow-400 transition-colors">
                    Customization Process
                  </a>
                </li>

              </ul>
            </div>

            {/* SUPPORT */}

            <div>

              <h5 className="text-xs font-mono uppercase tracking-widest text-yellow-400 mb-4">
                Baller Support
              </h5>

              <ul className="space-y-2 text-xs text-zinc-400 font-medium">

                <li>
                  <span className="text-zinc-500">
                    WhatsApp Dispatch Support
                  </span>
                </li>

                <li>
                  <span className="text-zinc-500">
                    Size Guide (S - 2XL)
                  </span>
                </li>

                <li>
                  <span className="text-zinc-500">
                    Custom Kit Sublimation Guide
                  </span>
                </li>

                <li>
                  <Link href="/adminLogin" className="text-zinc-500 hover:text-yellow-400 transition-colors">
                    Admin Portal Login
                  </Link>
                </li>

              </ul>
            </div>

            {/* NEWSLETTER */}

            <div>

              <h5 className="text-xs font-mono uppercase tracking-widest text-yellow-400 mb-4">
                Matchday Drop Alerts
              </h5>

              <p className="text-xs text-zinc-400 mb-3">
                Be the first to secure limited-edition retro jerseys
                and tournament specials.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();

                  alert(
                    "Thank you! You are on the Street 11 drop list."
                  );

                  e.currentTarget.reset();
                }}
                className="flex gap-2"
              >

                <input
                  type="email"
                  required
                  placeholder="Enter your email"
                  aria-label="Email address"
                  className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-yellow-400 flex-1 min-w-0"
                />

                <button
                  type="submit"
                  className="px-4 py-2 bg-yellow-400 hover:bg-yellow-300 text-black font-black text-xs uppercase tracking-wider rounded-lg transition-colors"
                >
                  Join
                </button>

              </form>
            </div>

          </div>

          {/* COPYRIGHT */}

          <div className="pt-8 border-t border-zinc-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-zinc-500 font-mono">

            <p>
              STREET 11 STORE. ALL RIGHTS RESERVED.
            </p>

            <p className="text-yellow-400/80">
              BLACK & YELLOW EDITION • THE PITCH BELONGS TO US
            </p>

          </div>

        </div>
      </footer>

    </div>
  );
}
