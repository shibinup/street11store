"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowIcon } from "@/app/components/icons";
import { useOffers } from "@/app/components/OffersProvider";
import {
  formatOfferDiscountShort,
  formatTimeRemaining,
  getOfferBadgeLabel,
  getOfferTargetHref,
  getOfferThemeConfig,
  type PublicOffer,
} from "@/app/types/offer";

function OfferBannerCard({
  offer,
  featured = false,
}: {
  offer: PublicOffer;
  featured?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!offer.endsAt) return;
    const timer = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, [offer.endsAt]);

  const theme = getOfferThemeConfig(offer.accentTheme);
  const badgeLabel = getOfferBadgeLabel(offer);
  const discountLabel = formatOfferDiscountShort(offer);
  const href = getOfferTargetHref(offer);
  const countdown = formatTimeRemaining(offer.endsAt, nowMs);

  const handleCopyCode = async () => {
    if (!offer.couponCode) return;
    try {
      await navigator.clipboard.writeText(offer.couponCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <article
      className={`relative overflow-hidden rounded-2xl sm:rounded-3xl border-2 shadow-editorial transition-transform duration-300 hover:-translate-y-0.5 ${theme.bannerClass} ${theme.bannerBorderClass} ${
        featured ? "p-6 sm:p-10 lg:p-12" : "p-5 sm:p-7"
      }`}
    >
      {offer.bannerImageUrl && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={offer.bannerImageUrl}
            alt={offer.title}
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-black/20"
          />
        </>
      )}

      <div
        className={`relative z-10 flex flex-col ${
          featured ? "lg:flex-row lg:items-center" : "sm:flex-row sm:items-end"
        } justify-between gap-5`}
      >
        <div className="space-y-2.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 font-mono text-[10px] font-bold uppercase tracking-widest">
              <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
              {badgeLabel}
            </span>

            {offer.discountType !== "none" && (
              <span className="inline-block px-2.5 py-1 rounded-full bg-white text-black font-mono text-[10px] font-bold uppercase tracking-wider">
                {discountLabel}
              </span>
            )}

            {countdown && (
              <span className="inline-block px-2.5 py-1 rounded-full bg-black/35 backdrop-blur-sm border border-white/20 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
                {countdown}
              </span>
            )}
          </div>

          <h2
            className={`font-bebas uppercase tracking-wide leading-[0.95] ${
              featured ? "text-4xl sm:text-6xl lg:text-7xl" : "text-3xl sm:text-4xl"
            }`}
          >
            {offer.title}
          </h2>

          {offer.subtitle && (
            <p
              className={`text-xs sm:text-sm leading-relaxed ${theme.bannerMutedClass}`}
            >
              {offer.subtitle}
            </p>
          )}

          {offer.minOrderValue && (
            <p className={`font-mono text-[11px] uppercase tracking-wider ${theme.bannerMutedClass}`}>
              Min. order ₹{offer.minOrderValue.toLocaleString("en-IN")}
              {offer.maxDiscountAmount
                ? ` • Max discount ₹${offer.maxDiscountAmount.toLocaleString("en-IN")}`
                : ""}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {offer.applyMode === "coupon" && offer.couponCode && (
            <button
              type="button"
              onClick={() => void handleCopyCode()}
              className="px-4 py-2.5 rounded-xl border-2 border-dashed border-current/60 hover:border-current font-mono text-xs font-bold uppercase tracking-widest transition cursor-pointer"
              title="Click to copy promo code"
            >
              {copied ? "Copied ✓" : `Code: ${offer.couponCode}`}
            </button>
          )}

          <Link
            href={href}
            className={`inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border-2 font-bebas text-xl sm:text-2xl uppercase tracking-wider transition-all active:scale-95 ${theme.buttonClass}`}
          >
            <span>{offer.ctaText || "Shop Offer"}</span>
            <ArrowIcon className="w-4 h-4 shrink-0" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function OfferBanners() {
  const { bannerOffers } = useOffers();

  if (bannerOffers.length === 0) {
    return null;
  }

  const [featured, ...secondary] = bannerOffers;

  return (
    <section
      id="live-offers"
      aria-label="Current offers and seasonal promotions"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 space-y-4"
    >
      <OfferBannerCard offer={featured} featured />

      {secondary.length > 0 && (
        <div
          className={`grid grid-cols-1 gap-4 ${
            secondary.length >= 2 ? "md:grid-cols-2" : ""
          }`}
        >
          {secondary.slice(0, 4).map((offer) => (
            <OfferBannerCard key={offer.id} offer={offer} />
          ))}
        </div>
      )}
    </section>
  );
}
