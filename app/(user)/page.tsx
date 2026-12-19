"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { Bebas_Neue } from "next/font/google";
import { db } from "@/app/lib/firebase";
import { ArrowIcon } from "@/app/components/icons";
import OfferBanners from "@/app/components/OfferBanners";
import { useOffers } from "@/app/components/OffersProvider";
import {
  formatCustomizationMethod,
  normalizeProductSection,
} from "@/app/types/shop";
import { getOfferThemeConfig } from "@/app/types/offer";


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

const FULL_COLLECTION_ROUTE = "/shop";

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1517466787929-bc90951d0974?q=80&w=800&auto=format&fit=crop";

/**
 * HERO IMAGE
 * For a sharp hero, the source file in /public should be at least
 * 2560px wide (ideal: 3200-3840px wide), exported at high quality.
 * NOTE: quality values used below (90) must be listed in
 * next.config.js -> images.qualities (see instructions).
 */
const HERO_IMAGE = "/hero.jpg";
const HERO_QUALITY = 90;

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
    href: "/shop?sleeve=five",
  },
  {
    id: "full-sleeve",
    title: "Full Sleeve",
    image: "/fullsleeve.jpg",
    href: "/shop?sleeve=full",
  },
  {
    id: "half-sleeve",
    title: "Half Sleeve",
    image: "/halfsleeve.jpg",
    href: "/shop?sleeve=half",
  },
];

const COLLECTION_SECTIONS: SleeveCategory[] = [
  {
    id: "kids-section",
    title: "Kids",
    image: "/kidsection.JPG",
    href: "/shop?section=kids",
  },
  {
    id: "imported-kits",
    title: "Imported Kits",
    image: "/importedkits.JPG",
    href: "/shop?section=imported",
  },
];

/**
 * -------------------------------------------------------------------------
 * FAQ
 * `answer` is a short paragraph; `points` renders as a bullet list.
 * -------------------------------------------------------------------------
 */

interface FaqItem {
  question: string;
  answer: string;
  points?: string[];
}

const FAQS: FaqItem[] = [
  {
    question: "What is your return policy?",
    answer: "We offer a 2-day return policy from the date of delivery.",
    points: [
      "Sale or offer products are not eligible for return or refund.",
      "Returns are accepted only for damaged or defective products.",
      "Size exchanges are not available.",
      "A 360-degree unboxing video is mandatory to request a return.",
      "Items must be unused, with original tags and packaging, and proof of purchase.",
    ],
  },
  {
    question: "How long does shipping take?",
    answer: "Standard shipping usually takes 5–7 days.",
  },
  {
    question: "How can I choose the right size?",
    answer:
      "Each product page includes a size guide. If you're between sizes or unsure, feel free to contact our support team — we're happy to help!",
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
  section?: string;
  customizationMethod?: string;
  sleeveVariant?: string;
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
  const { getPricingForProduct } = useOffers();

  // PRODUCTS
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  // CAROUSEL
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  // FAQ (first item open by default; set to null to start all closed)
  const [openFaq, setOpenFaq] = useState<number | null>(null);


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
        const res = await fetch("/api/homeproducts");

        if (res.ok) {
          const data = await res.json();

          if (
            data.success &&
            Array.isArray(data.products) &&
            data.products.length > 0 &&
            isMounted
          ) {
            setProducts(data.products);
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

            const section = normalizeProductSection(data.section);
            const defaultCategory =
              section === "kids"
                ? "Kids Section"
                : section === "imported"
                  ? "Imported Kits"
                  : "Football Kits";

            return {
              id: d.id,
              name: data.name || "Matchday Football Kit",
              price:
                typeof data.price === "number"
                  ? data.price
                  : parseFloat(data.price) || 999,
              currency: data.currency || "INR",
              category: data.category || defaultCategory,
              section,
              customizationMethod: data.customizationMethod || "normal",
              sleeveVariant: data.sleeveVariant
                ? String(data.sleeveVariant)
                : undefined,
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
    setCanScrollRight(maxScroll > 10 && current < maxScroll - 10);
  };

  useEffect(() => {
    if (loadingProducts) return;
    handleScroll();
    window.addEventListener("resize", handleScroll);
    return () => window.removeEventListener("resize", handleScroll);
  }, [loadingProducts, products.length]);

  const scrollByAmount = (direction: "left" | "right") => {
    scrollContainerRef.current?.scrollBy({
      left: direction === "left" ? -420 : 420,
      behavior: "smooth",
    });
  };

  return (
    <div className="relative min-h-screen bg-[#F7F5F0] text-black selection:bg-black selection:text-[#F7F5F0] overflow-x-hidden">
      {/* =========================================================
          HERO
          Full-width responsive banner (sharp / high quality)
      ========================================================= */}

<section
  id="hero"
  aria-label="Street 11 hero banner"
  className="relative w-full overflow-hidden bg-[#1a1a1a]"
>
  <Image
    src="/hero4.png"
    alt="Hero"
    width={1672}
    height={941}
    priority
    quality={100}
    sizes="100vw"
    className="w-full h-auto block"
  />

  {/* Legibility gradient */}
  <div
    aria-hidden="true"
    className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/10 md:bg-gradient-to-r md:from-black/65 md:via-black/25 md:to-transparent"
  />

  {/* Text overlay positioned directly over the image */}
  <div className="absolute inset-0 z-10 flex items-end md:items-center">
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-5 sm:pb-12 md:pb-0">
      <div className="max-w-xl lg:max-w-2xl text-white">
        <p className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.25em] sm:tracking-[0.3em] text-white/80 mb-1.5 sm:mb-4">
          New Season &bull; Football Kits
        </p>
        <h1
          className={`${bebas.className} uppercase leading-[0.9] tracking-wide text-3xl sm:text-6xl lg:text-8xl`}
          style={{ textShadow: "0 2px 16px rgba(0,0,0,0.35)" }}
        >
          Wear The Game. <br /> Own The Street.
        </h1>
        <p className="mt-2 sm:mt-6 text-xs sm:text-base text-white/85 leading-relaxed max-w-md">
          Premium matchday jerseys,{" "}
          <br className="hidden sm:inline" />
          retro classics and fully custom kits
        </p>
      </div>
    </div>
  </div>
</section>

      {/* =========================================================
          LIVE ADMIN OFFERS / SEASONAL BANNERS
      ========================================================= */}
      <OfferBanners />

      {/* =========================================================
          LATEST 10 PRODUCTS
      ========================================================= */}

      <section
        id="latest-drops"
        className="relative py-12 sm:py-16 lg:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full"
      >
        <div className="flex flex-row items-end justify-between gap-4 mb-8 sm:mb-10 pb-5 sm:pb-6 border-b border-black/15">
          <div className="min-w-0">
            <h2
              className={`${bebas.className} text-4xl sm:text-6xl uppercase tracking-wide text-black leading-none`}
            >
              New Arrivals
            </h2>
          </div>

          <div className="flex items-center gap-4 shrink-0">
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
                    type="button"
                    onClick={() => scrollByAmount(dir)}
                    disabled={!enabled}
                    aria-label={`Scroll ${dir}`}
                    className={`p-2.5 sm:p-3 rounded-xl border transition-all cursor-pointer ${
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
          <div className="flex gap-4 sm:gap-5 overflow-hidden py-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <div
                key={n}
                className="w-[200px] sm:w-[230px] lg:w-[250px] shrink-0 animate-pulse"
              >
                <div className="aspect-[4/5] bg-[#EFECE4] rounded-xl" />
                <div className="mt-3 h-2.5 bg-[#EFECE4] rounded w-1/3" />
                <div className="mt-2 h-4 bg-[#EFECE4] rounded w-3/4" />
                <div className="mt-2 h-3.5 bg-[#EFECE4] rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : (
          /* PRODUCT CAROUSEL */
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="flex gap-4 sm:gap-5 overflow-x-auto no-scrollbar scroll-smooth py-2 snap-x snap-mandatory"
          >
            {products.map((product, index) => {
              const displayImg =
                product.imageUrl ||
                (product.images && product.images[0]) ||
                FALLBACK_IMG;
              const productHref = `/shop/${encodeURIComponent(product.id)}`;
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
                  key={product.id || index}
                  href={productHref}
                  prefetch={true}
                  aria-label={`${product.name} - view details`}
                  className="group w-[200px] sm:w-[230px] lg:w-[250px] shrink-0 snap-start flex flex-col rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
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

                    {/* CUSTOMIZATION TAG */}
                    {product.customizationMethod && (
                      <span className="absolute top-2.5 left-2.5 z-10 px-2 py-1 rounded-full bg-white/90 backdrop-blur-sm text-black text-[9px] font-semibold uppercase tracking-[0.12em]">
                        {formatCustomizationMethod(product.customizationMethod)}
                      </span>
                    )}

                    {/* LIVE OFFER BADGE */}
                    {pricing.badgeText && offerBadgeTheme && (
                      <span
                        className={`absolute top-2.5 right-2.5 z-10 px-2 py-1 rounded-full border text-[9px] font-mono font-bold uppercase tracking-wider shadow-xs ${offerBadgeTheme.badgeClass}`}
                      >
                        {pricing.badgeText}
                      </span>
                    )}

                    {/* HOVER CTA */}
                    <div className="absolute inset-x-0 bottom-0 p-2.5 z-10 pointer-events-none translate-y-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
                      <span className="flex items-center justify-center gap-1.5 w-full py-2 rounded-lg bg-black text-[#F7F5F0] text-[11px] font-semibold uppercase tracking-wider">
                        View Details
                        <ArrowIcon className="w-3 h-3" />
                      </span>
                    </div>
                  </div>

                  {/* PRODUCT DETAILS */}
                  <div className="pt-3 px-0.5">

                    <h3
                      className={`${bebas.className} text-lg sm:text-xl leading-tight tracking-wide text-black uppercase line-clamp-1`}
                    >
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
                            Save ₹{pricing.discountAmount.toLocaleString("en-IN")}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* =========================================================
          SHOP BY SLEEVE
          Full-bleed image tiles. Title is centred, white, Bebas Neue.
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
              className="group relative block w-full aspect-[4/5] sm:aspect-[16/10] md:aspect-[3/4] lg:aspect-[4/5] overflow-hidden bg-[#EFECE4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white"
            >
              <Image
                src={cat.image}
                alt={cat.title}
                fill
                sizes="(min-width: 768px) 33vw, 100vw"
                priority={i === 0}
                className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
              />

              {/* CENTRED WHITE BEBAS NEUE TITLE - no background box, no image overlay */}
              <div className="absolute inset-0 flex items-center justify-center px-4 pointer-events-none">
                <h2
                  className={`${bebas.className} text-white uppercase text-center leading-none tracking-wider whitespace-nowrap text-[clamp(2.75rem,11vw,4.25rem)] sm:text-6xl md:text-5xl lg:text-6xl xl:text-7xl transition-transform duration-300 group-hover:scale-105`}
                  style={{ textShadow: "0 2px 12px rgba(0,0,0,0.35)" }}
                >
                  {cat.title}
                </h2>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* =========================================================
          SHOP BY SECTION (KIDS SECTION & IMPORTED KITS)
          Full-bleed image tiles matching sleeve section above.
      ========================================================= */}

      <section
        id="shop-by-section"
        aria-label="Shop by section"
        className="w-full border-b border-black/15"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-black/15">
          {COLLECTION_SECTIONS.map((cat) => (
            <Link
              key={cat.id}
              href={cat.href}
              aria-label={`Shop ${cat.title}`}
              className="group relative block w-full aspect-[4/5] sm:aspect-[16/10] md:aspect-[3/4] lg:aspect-[4/5] overflow-hidden bg-[#EFECE4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white"
            >
              <Image
                src={cat.image}
                alt={cat.title}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
              />

              {/* CENTRED WHITE BEBAS NEUE TITLE - no background box, no image overlay */}
              <div className="absolute inset-0 flex items-center justify-center px-4 pointer-events-none">
                <h2
                  className={`${bebas.className} text-white uppercase text-center leading-none tracking-wider whitespace-nowrap text-[clamp(2.75rem,11vw,4.25rem)] sm:text-6xl md:text-5xl lg:text-6xl xl:text-7xl transition-transform duration-300 group-hover:scale-105`}
                  style={{ textShadow: "0 2px 12px rgba(0,0,0,0.35)" }}
                >
                  {cat.title}
                </h2>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* =========================================================
          FULL COLLECTION CALLOUT BANNER
      ========================================================= */}

      <section className="w-full py-12 sm:py-16 lg:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="relative rounded-3xl overflow-hidden bg-[#EFECE4] border-2 border-black/15 px-6 py-10 sm:p-12 md:p-14 text-center shadow-editorial">
          <div className="relative z-10 max-w-3xl mx-auto flex flex-col items-center justify-center gap-6">
            <h3
              className={`${bebas.className} text-4xl sm:text-6xl uppercase tracking-wide text-black leading-none`}
            >
              EXPLORE THE FULL COLLECTION
            </h3>

            <Link
              href={FULL_COLLECTION_ROUTE}
              className={`${bebas.className} inline-flex items-center justify-center gap-3 px-8 sm:px-10 py-3.5 sm:py-4 rounded-2xl bg-white border-2 border-black text-black hover:bg-black hover:text-[#FAF9F6] text-2xl sm:text-3xl uppercase tracking-wider shadow-sm hover:scale-105 active:scale-95 transition-all transform hover:-translate-y-0.5`}
            >
              <span>VIEW FULL COLLECTION</span>
              <ArrowIcon className="w-6 h-6 shrink-0" />
            </Link>
          </div>
        </div>
      </section>

      {/* =========================================================
          FAQ
      ========================================================= */}

      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="w-full pb-12 sm:pb-16 lg:pb-20 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto"
      >
        <div className="mb-8 sm:mb-10 pb-5 sm:pb-6 border-b border-black/15">
          <h2
            id="faq-heading"
            className={`${bebas.className} text-4xl sm:text-6xl uppercase tracking-wide text-black leading-none`}
          >
            FAQ
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((faq, i) => {
            const isOpen = openFaq === i;

            return (
              <div
                key={faq.question}
                className={`rounded-2xl bg-white border transition-colors ${
                  isOpen ? "border-black" : "border-black/15 hover:border-black/40"
                }`}
              >
                <h3>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${i}`}
                    id={`faq-trigger-${i}`}
                    className="w-full flex items-center justify-between gap-4 px-5 sm:px-6 py-4 sm:py-5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-black rounded-2xl"
                  >
                    <span className="text-sm sm:text-base font-bold text-black">
                      {faq.question}
                    </span>
                    <svg
                      className={`w-5 h-5 shrink-0 text-black transition-transform duration-300 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M19.5 8.25l-7.5 7.5-7.5-7.5"
                      />
                    </svg>
                  </button>
                </h3>

                <div
                  id={`faq-panel-${i}`}
                  role="region"
                  aria-labelledby={`faq-trigger-${i}`}
                  className={`grid transition-all duration-300 ease-out ${
                    isOpen
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="px-5 sm:px-6 pb-5 text-sm text-black/70 leading-relaxed">
                      <p>{faq.answer}</p>

                      {faq.points && (
                        <ul className="mt-3 space-y-2 list-disc pl-5 marker:text-black/40">
                          {faq.points.map((point) => (
                            <li key={point}>{point}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}