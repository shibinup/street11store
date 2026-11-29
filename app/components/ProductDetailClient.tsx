"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { ShopProduct } from "@/app/types/shop";

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1517466787929-bc90951d0974?q=80&w=800&auto=format&fit=crop";

interface ProductDetailClientProps {
  product: ShopProduct;
}

function formatCreatedDate(iso: string): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime()) || date.getTime() <= 0) return null;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function ProductDetailClient({
  product,
}: ProductDetailClientProps) {
  const galleryImages = useMemo(() => {
    const raw =
      Array.isArray(product.images) && product.images.length > 0
        ? product.images
        : product.imageUrl
          ? [product.imageUrl]
          : [];
    const cleaned = raw
      .filter((img): img is string => typeof img === "string" && img.trim().length > 0)
      .slice(0, 3);
    return cleaned.length > 0 ? cleaned : [FALLBACK_IMG];
  }, [product.images, product.imageUrl]);

  const [activeIndex, setActiveIndex] = useState(0);
  const currentImage = galleryImages[activeIndex] ?? galleryImages[0] ?? FALLBACK_IMG;
  const formattedDate = formatCreatedDate(product.createdAt);


  return (
    <div className="min-h-screen bg-[#F7F5F0] text-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-14">
        {/* BREADCRUMB */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-wider text-black/65 mb-6 sm:mb-8"
        >
          <Link
            href="/shop"
            className="hover:text-black underline underline-offset-4 transition-colors"
          >
            shop
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-black font-bold truncate max-w-[240px] sm:max-w-md">
            {product.name}
          </span>
        </nav>

        {/* PRODUCT DETAIL GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* LEFT: 1 TO 3 IMAGE GALLERY */}
          <div className="lg:col-span-6 space-y-3 sm:space-y-4">
            <div className="relative aspect-[4/5] w-full rounded-2xl overflow-hidden bg-[#EFECE4] border-2 border-black/15 shadow-editorial">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentImage}
                alt={`${product.name} - Image ${activeIndex + 1}`}
                className="w-full h-full object-cover object-center"
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_IMG;
                }}
              />

              {/* TOP TAGS */}
              <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-10">
                <span className="px-2.5 py-1 rounded bg-white/95 backdrop-blur-sm border border-black text-black font-mono text-[10px] sm:text-xs font-bold uppercase tracking-wider">
                  {product.customizationMethod}
                </span>
                {product.sleeveVariant && (
                  <span className="px-2.5 py-1 rounded bg-[#FAF9F6]/95 border border-black/25 text-black font-mono text-[10px] sm:text-xs uppercase tracking-wider">
                    {product.sleeveVariant.replace("-", " ")}
                  </span>
                )}
              </div>

              {galleryImages.length > 1 && (
                <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-black text-[#FAF9F6] font-mono text-[10px] sm:text-xs tracking-widest">
                  0{activeIndex + 1} / 0{galleryImages.length}
                </div>
              )}
            </div>

            {/* THUMBNAILS (1 TO 3 IMAGES) */}
            {galleryImages.length > 1 && (
              <div className="grid grid-cols-3 gap-3">
                {galleryImages.map((img, idx) => {
                  const isActive = activeIndex === idx;
                  return (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`View product image ${idx + 1}`}
                      aria-pressed={isActive}
                      className={`relative aspect-square rounded-xl overflow-hidden bg-[#EFECE4] transition-all cursor-pointer ${
                        isActive
                          ? "border-2 border-black shadow-sm"
                          : "border border-black/20 opacity-70 hover:opacity-100 hover:border-black/60"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img}
                        alt={`${product.name} thumbnail ${idx + 1}`}
                        className="w-full h-full object-cover object-center"
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_IMG;
                        }}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* RIGHT: COMPLETE PRODUCT INFORMATION */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-3 pb-5 border-b border-black/15">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-black/15 text-[11px] font-mono uppercase tracking-widest text-black">
                <span className="w-2 h-2 rounded-full bg-black" />
                <span>{product.category || "Football Kits"}</span>
              </div>

              <h1 className="font-bebas text-4xl sm:text-5xl lg:text-6xl uppercase tracking-wide text-black leading-[0.95]">
                {product.name}
              </h1>

              <div className="flex items-baseline gap-3 flex-wrap pt-1">
                <span className="font-bebas text-4xl sm:text-5xl text-black tracking-wide leading-none">
                  ₹{product.price.toLocaleString("en-IN")}
                </span>
                <span className="px-2.5 py-0.5 rounded bg-[#EFECE4] border border-black/20 text-[11px] font-mono uppercase font-bold text-black">
                  {product.currency || "INR"}
                </span>
              </div>
            </div>

            {/* FULL DESCRIPTION */}
            <div className="space-y-2">
              <h2 className="font-bebas text-2xl uppercase tracking-wider text-black">
                Product Description
              </h2>
              <p className="text-sm sm:text-base text-black/80 leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>

            {/* COMPLETE SPECIFICATIONS */}
            <div className="rounded-2xl bg-white border border-black/15 p-4 sm:p-5 space-y-3">
              <h2 className="font-bebas text-2xl uppercase tracking-wider text-black pb-2 border-b border-black/10">
                Kit Specifications
              </h2>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                <div className="p-3 rounded-xl bg-[#F7F5F0] border border-black/10">
                  <dt className="font-mono text-[10px] uppercase tracking-widest text-black/60">
                    Category
                  </dt>
                  <dd className="font-bebas text-xl uppercase tracking-wide text-black mt-0.5">
                    {product.category || "Football Kits"}
                  </dd>
                </div>

                <div className="p-3 rounded-xl bg-[#F7F5F0] border border-black/10">
                  <dt className="font-mono text-[10px] uppercase tracking-widest text-black/60">
                    Customization Method
                  </dt>
                  <dd className="font-bebas text-xl uppercase tracking-wide text-black mt-0.5">
                    {product.customizationMethod}
                  </dd>
                </div>

                {product.sleeveVariant && (
                  <div className="p-3 rounded-xl bg-[#F7F5F0] border border-black/10">
                    <dt className="font-mono text-[10px] uppercase tracking-widest text-black/60">
                      Sleeve Cut
                    </dt>
                    <dd className="font-bebas text-xl uppercase tracking-wide text-black mt-0.5">
                      {product.sleeveVariant.replace("-", " ")}
                    </dd>
                  </div>
                )}

              </dl>
            </div>

            {/* ONLY ADD TO CART & BUY IT NOW BUTTONS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                className="w-full py-3.5 px-6 rounded-xl bg-white border-2 border-black text-black hover:bg-[#EFECE4] active:scale-[0.99] font-bebas text-2xl uppercase tracking-wider transition-all cursor-pointer"
              >
                Add to Cart
              </button>

              <button
                type="button"
                className="w-full py-3.5 px-6 rounded-xl bg-black border-2 border-black text-[#FAF9F6] hover:bg-neutral-800 active:scale-[0.99] font-bebas text-2xl uppercase tracking-wider transition-all cursor-pointer shadow-sm"
              >
                Buy It Now
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
