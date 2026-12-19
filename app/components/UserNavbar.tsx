"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  CartIcon,
  CloseIcon,
  GoogleIcon,
  LogoutIcon,
  UserIcon,
} from "@/app/components/icons";
import { useAuth } from "@/app/components/AuthProvider";
import { useCart } from "@/app/components/CartProvider";
import { useOffers } from "@/app/components/OffersProvider";
import {
  formatOfferDiscountShort,
  getOfferTargetHref,
} from "@/app/types/offer";

interface NavItem {
  id: number;
  label: string;
  href: string;
  subtitle: string;
  tag?: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 1,
    label: "Home",
    href: "/",
    subtitle: "Official Kits, Celebration Drops & Vault",
  },
  {
    id: 2,
    label: "Shop",
    href: "/shop",
    subtitle: "Full & Half Sleeves, Retro Classics & Gear",
  },
  {
    id: 3,
    label: "Cart",
    href: "/cart",
    subtitle: "Review Your Selected Jerseys & Checkout",
  },
 
  {
    id: 5,
    label: "Contact Us",
    href: "/contact-us",
    subtitle: "WhatsApp Support, Email & Registered Address",
  },
  {
    id: 6,
    label: "Tracking and update",
    href: "/tracking",
    subtitle: "Live Courier Milestones & Custom Print Status",
    tag: "LIVE STATUS",
  },
];

/**
 * Shared floating-panel positioning.
 * - Mobile: full width with 12px gutters, sits just under the 64px header.
 * - sm+: fixed width, right aligned, sits under the 80px header.
 * - lg+: right edge aligns with the 7xl container.
 */
const PANEL_TOP = "fixed z-50 top-[64px] sm:top-[72px] inset-x-3 sm:inset-x-auto";
const MENU_POSITION = `${PANEL_TOP} sm:left-6`;
const ACCOUNT_POSITION = `${PANEL_TOP} sm:right-6 lg:right-[max(calc((100vw-1280px)/2),24px)]`;

export default function UserNavbar() {
  const pathname = usePathname();
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const [accountOpenForPath, setAccountOpenForPath] = useState<string | null>(null);

  const {
    user,
    loading,
    isSigningIn,
    isLoggingOut,
    authError,
    signInWithGoogle,
    logout,
    clearAuthError,
  } = useAuth();
  const { totalItems: cartCount } = useCart();
  const { marqueeOffers } = useOffers();

  const isOpen = openForPath === pathname;
  const isAccountOpen = accountOpenForPath === pathname;

  const setIsOpen = (open: boolean) => {
    setOpenForPath(open ? pathname : null);
    if (open) setAccountOpenForPath(null);
  };

  const setIsAccountOpen = (open: boolean) => {
    setAccountOpenForPath(open ? pathname : null);
    if (open) {
      setOpenForPath(null);
      clearAuthError();
    }
  };

  useEffect(() => {
    if (isOpen || isAccountOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen, isAccountOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenForPath(null);
        setAccountOpenForPath(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <>
      {/* ANNOUNCEMENT MARQUEE */}
      <div className="w-full bg-[#EFECE4] text-black py-1.5 sm:py-2 font-bold uppercase tracking-wider text-[10px] sm:text-xs md:text-sm overflow-hidden border-b border-black/15">
        <div className="animate-marquee w-max whitespace-nowrap flex items-center gap-6 sm:gap-8 font-mono text-black">
          {[0, 1].map((n) => (
            <React.Fragment key={n}>
              {marqueeOffers.map((offer) => (
                <Link
                  key={`${n}-${offer.id}`}
                  href={getOfferTargetHref(offer)}
                  className="shrink-0 inline-flex items-center gap-1.5 hover:underline underline-offset-2"
                >
                  <span className="px-1.5 py-0.5 rounded bg-black text-[#FAF9F6] text-[9px] leading-none">
                    {offer.discountType !== "none"
                      ? formatOfferDiscountShort(offer)
                      : "OFFER"}
                  </span>
                  <span>
                    {offer.title}
                    {offer.applyMode === "coupon" && offer.couponCode
                      ? ` • CODE: ${offer.couponCode}`
                      : ""}
                  </span>
                </Link>
              ))}
              <span className="shrink-0">• STREET 11 FOOTBALL VAULT</span>
              <span className="shrink-0">OFFICIAL MATCHDAY KITS</span>
              <span className="shrink-0">CUSTOM EMBROIDERY &amp; SUBLIMATION</span>
              <span className="shrink-0">SHIPPING ALL OVER INDIA</span>
              <span className="shrink-0">6 WORKING DAYS DELIVERY</span>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* STICKY HEADER */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-[#FAF9F6]/90 border-b border-black/10">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          {/* LEFT: HAMBURGER (mobile/tablet) + INLINE NAVIGATION (desktop) */}
          <div className="flex items-center justify-start gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="lg:hidden group h-8 w-8 sm:h-9 sm:w-9 flex items-center justify-center rounded-md text-black hover:bg-black/5 transition-colors cursor-pointer"
              aria-expanded={isOpen}
              aria-label="Toggle navigation menu"
            >
              <div className="flex flex-col justify-center items-center gap-1 w-4 h-4">
                <span className="w-4 h-[2px] bg-current rounded-full" />
                <span className="w-3 h-[2px] bg-current rounded-full self-start group-hover:w-4 transition-all" />
                <span className="w-4 h-[2px] bg-current rounded-full" />
              </div>
            </button>

            <nav
              aria-label="Primary Navigation"
              className="hidden lg:flex items-center gap-4 xl:gap-5"
            >
              {[
                { label: "Home", href: "/" },
                { label: "Shop", href: "/shop" },
                { label: "About us", href: "/about-us" },
                { label: "Contact us", href: "/contact-us" },
                { label: "Tracking", href: "/tracking" },
                { label: "Returns", href: "/returns" },
              ].map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`font-bebas text-sm xl:text-base tracking-wider uppercase whitespace-nowrap transition-all relative py-1 ${
                      active
                        ? "text-black after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-black"
                        : "text-black/70 hover:text-black"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* CENTER: LOGO */}
          <Link
            href="/"
            aria-label="Street 11 home"
            className="flex items-center justify-center shrink-0"
          >
            <Image
              src="/logo2.png"
              alt="Street 11"
              width={160}
              height={48}
              priority
              className="h-9 sm:h-11 w-auto object-contain"
            />
          </Link>

          {/* RIGHT: ACCOUNT + CART */}
          <div className="flex items-center justify-end gap-0.5 sm:gap-1 min-w-0">
            {/* ACCOUNT */}
            <button
              type="button"
              onClick={() => setIsAccountOpen(!isAccountOpen)}
              className={`h-8 min-w-8 sm:h-9 px-2 sm:px-2.5 rounded-md transition-colors flex items-center justify-center gap-1.5 group relative cursor-pointer ${
                isAccountOpen
                  ? "bg-black text-[#F7F5F0]"
                  : "text-black hover:bg-black/5"
              }`}
              aria-expanded={isAccountOpen}
              aria-label="Account"
            >
              <UserIcon className="w-4 h-4 shrink-0" />

              <span className="hidden md:inline font-bebas text-sm tracking-wider uppercase leading-none pt-0.5">
                Account
              </span>

              {user && (
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 max-md:absolute max-md:top-1 max-md:right-1 ${
                    isAccountOpen ? "bg-[#F7F5F0]" : "bg-black"
                  }`}
                  title="Signed in"
                />
              )}
            </button>

            {/* CART */}
            <Link
              href="/cart"
              className="h-8 min-w-8 sm:h-9 px-2 sm:px-2.5 rounded-md text-black hover:bg-black/5 transition-colors flex items-center justify-center gap-1.5 group relative"
              aria-label={`View shopping cart (${cartCount} items)`}
            >
              <CartIcon className="w-4 h-4 shrink-0 text-black" />

              <span className="hidden md:inline font-bebas text-sm tracking-wider uppercase leading-none pt-0.5">
                Cart
              </span>

              {cartCount > 0 && (
                <span className="min-w-[16px] h-4 px-1 rounded-full bg-black text-[#FAF9F6] font-mono text-[9px] font-bold flex items-center justify-center leading-none max-md:absolute max-md:-top-0.5 max-md:-right-0.5">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* COMPACT FLOATING NAVIGATION */}
      {isOpen && (
        <>
          {/* OUTSIDE CLICK AREA */}
          <div
            className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[2px]"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />

          {/* FLOATING MENU PANEL */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Navigation Menu"
            className={`${MENU_POSITION} sm:w-[390px] max-h-[calc(100dvh-76px)] sm:max-h-[calc(100dvh-88px)] overflow-y-auto overscroll-contain rounded-2xl border border-black/15 bg-[#FAF9F6]/[0.98] backdrop-blur-2xl shadow-[0_24px_80px_rgba(0,0,0,0.18)]`}
          >
            {/* PANEL HEADER */}
            <div className="sticky top-0 z-10 flex items-center justify-between px-4 sm:px-5 py-3 sm:py-4 bg-[#FAF9F6] border-b border-black/10">
              <div className="flex items-center gap-3 min-w-0">
                <Image
                  src="/logo2.png"
                  alt="Street 11"
                  width={96}
                  height={48}
                  className="h-8 w-auto object-contain shrink-0"
                />

                <div className="min-w-0">
                  <h2 className="font-bebas text-lg uppercase text-black tracking-wide leading-none">
                    STREET 11
                  </h2>
                  <p className="text-[9px] text-black/60 font-mono uppercase tracking-widest mt-0.5 truncate">
                    Navigation Vault
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-10 h-10 sm:w-8 sm:h-8 shrink-0 flex items-center justify-center rounded-lg border border-black/15 text-black hover:bg-black hover:text-[#FAF9F6] transition-all cursor-pointer"
                aria-label="Close menu"
              >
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
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* NAVIGATION OPTIONS */}
            <div className="p-2.5 sm:p-3">
              <div className="flex items-center justify-between px-2 pb-3">
              </div>

              <nav className="flex flex-col gap-1">
                {NAV_ITEMS.map((item) => {
                  const isActive =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);

                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={() => setIsOpen(false)}
                      className={`group flex items-center justify-between gap-3 p-2.5 sm:p-3 min-h-[52px] rounded-xl border transition-all duration-200 ${
                        isActive
                          ? "bg-[#EFECE4] border-black/30"
                          : "border-transparent hover:bg-[#EFECE4]/70 hover:border-black/10"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                        {/* NUMBER */}

                        {/* LABEL */}
                        <div className="min-w-0">
                          <div className="flex items-center flex-wrap gap-x-2 gap-y-1">
                            <span className="font-bebas text-lg sm:text-xl uppercase tracking-wide text-black leading-tight">
                              {item.label}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* ARROW */}
                      <div
                        className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center border transition-all ${
                          isActive
                            ? "bg-black text-[#FAF9F6] border-black"
                            : "border-black/20 text-black group-hover:bg-black group-hover:text-[#FAF9F6] group-hover:border-black sm:group-hover:translate-x-1"
                        }`}
                      >
                        <svg
                          className="w-3.5 h-3.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
                          />
                        </svg>
                      </div>
                    </Link>
                  );
                })}

                {/* 07 ACCOUNT OPTION */}
                <button
                  type="button"
                  onClick={() => setIsAccountOpen(true)}
                  className="group w-full text-left flex items-center justify-between gap-3 p-2.5 sm:p-3 min-h-[52px] rounded-xl border border-transparent hover:bg-[#EFECE4]/70 hover:border-black/10 transition-all duration-200 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0"> 
                   <div className="min-w-0">
                      <div className="flex items-center flex-wrap gap-x-2 gap-y-1">
                        <span className="font-bebas text-lg sm:text-xl uppercase tracking-wide text-black leading-tight">
                          Account
                        </span>
                        <span className="text-[8px] font-mono uppercase px-1.5 py-0.5 rounded bg-black/5 text-black border border-black/20 font-bold whitespace-nowrap">
                          {user ? "SIGNED IN" : "Signed out"}
                        </span>
                      </div>
                      <p className="text-[10px] text-black/60 mt-0.5 leading-relaxed truncate">
                        {user?.email || ""}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center border border-black/20 text-black group-hover:bg-black group-hover:text-[#FAF9F6] group-hover:border-black sm:group-hover:translate-x-1 transition-all">
                    <UserIcon className="w-3.5 h-3.5" />
                  </div>
                </button>
              </nav>
            </div>
          </div>
        </>
      )}

      {/* RESPONSIVE ACCOUNT PANEL */}
      {isAccountOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[2px]"
            onClick={() => setIsAccountOpen(false)}
            aria-hidden="true"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label="Account Menu"
            className={`${ACCOUNT_POSITION} sm:w-[370px] max-h-[calc(100dvh-76px)] sm:max-h-[calc(100dvh-88px)] overflow-y-auto overscroll-contain rounded-2xl border border-black/20 bg-[#F7F5F0] text-black shadow-[0_24px_80px_rgba(0,0,0,0.18)]`}
          >
            {/* ACCOUNT HEADER */}
            <div className="sticky top-0 z-10 flex items-center justify-between px-4 sm:px-5 py-3 sm:py-4 bg-[#FAF9F6] border-b border-black/10">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 shrink-0 bg-black rounded-lg flex items-center justify-center text-[#F7F5F0] -skew-x-6">
                  <UserIcon className="w-5 h-5" />
                </div>

                <div className="min-w-0">
                  <h2 className="font-bebas text-xl uppercase text-black tracking-wider leading-none">
                    Account
                  </h2>
                  <p className="text-[9px] text-black/60 font-mono uppercase tracking-widest mt-0.5 truncate">
                    Street 11 Player Vault
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsAccountOpen(false)}
                className="w-10 h-10 sm:w-8 sm:h-8 shrink-0 flex items-center justify-center rounded-lg border border-black/15 text-black hover:bg-black hover:text-[#F7F5F0] transition-all cursor-pointer"
                aria-label="Close account panel"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>

            {/* ACCOUNT BODY */}
            <div className="p-4 sm:p-5 bg-[#F7F5F0] pb-[max(1rem,env(safe-area-inset-bottom))]">
              {loading ? (
                <div className="py-6 text-center">
                  <p className="font-bebas text-xl tracking-wider uppercase text-black/70">
                    Checking Session...
                  </p>
                </div>
              ) : user ? (
                <div className="space-y-4">
                  <div className="p-3.5 sm:p-4 rounded-xl bg-[#EFECE4] border border-black/15">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[10px] font-mono uppercase tracking-widest text-black/60 font-bold">
                        Signed In Email
                      </span>
                      <span className="shrink-0 text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-black text-[#F7F5F0] tracking-wider">
                        Active
                      </span>
                    </div>

                    <p className="font-bebas text-lg sm:text-2xl tracking-wide text-black break-all leading-snug">
                      {user.email || "No email associated"}
                    </p>
                  </div>

                  {authError && (
                    <p
                      role="alert"
                      className="text-xs font-mono text-black bg-[#EFECE4] border border-black/30 rounded-lg px-3 py-2 break-words"
                    >
                      {authError}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => void logout()}
                    disabled={isLoggingOut}
                    className="w-full min-h-12 py-3 px-4 rounded-xl bg-black text-[#F7F5F0] hover:bg-black/85 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2.5 cursor-pointer shadow-xs"
                  >
                    <LogoutIcon className="w-5 h-5 shrink-0" />
                    <span className="font-bebas text-lg sm:text-xl tracking-wider uppercase leading-none pt-0.5">
                      {isLoggingOut ? "Logging Out..." : "Logout"}
                    </span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="font-bebas text-lg tracking-wide text-black/80 leading-snug">
                    Sign in to access your Street 11 account
                  </p>

                  {authError && (
                    <p
                      role="alert"
                      className="text-xs font-mono text-black bg-[#EFECE4] border border-black/30 rounded-lg px-3 py-2 break-words"
                    >
                      {authError}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    disabled={isSigningIn}
                    className="w-full min-h-12 py-3 px-4 rounded-xl border-2 border-black bg-[#FAF9F6] text-black hover:bg-black hover:text-[#F7F5F0] disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-3 cursor-pointer shadow-xs"
                  >
                    <GoogleIcon className="w-5 h-5 shrink-0" />
                    <span className="font-bebas text-lg sm:text-xl tracking-wider uppercase leading-none pt-0.5">
                      {isSigningIn ? "Signing In..." : "Sign in with Google"}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}