"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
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
    tag: "NEW DROPS",
  },
  {
    id: 3,
    label: "Cart",
    href: "/cart",
    subtitle: "Review Your Selected Jerseys & Checkout",
  },
  {
    id: 4,
    label: "contact Us",
    href: "/contact-us",
    subtitle: "Our Heritage, Bespoke Craft & Baller Manifesto",
  },
  {
    id: 5,
    label: "Tracking and update",
    href: "/tracking",
    subtitle: "Live Courier Milestones & Custom Print Status",
    tag: "LIVE STATUS",
  },
  {
    id: 6,
    label: "Return and exchange",
    href: "/returns",
    subtitle: "7-Day Hassle-Free Sizing Swaps & Replacements",
  },
];

/**
 * Shared floating-panel positioning.
 * - Mobile: full width with 12px gutters, sits just under the 64px header.
 * - sm+: fixed width, right aligned, sits under the 80px header.
 * - lg+: right edge aligns with the 7xl container.
 */
const PANEL_POSITION =
  "fixed z-50 top-[72px] sm:top-[92px] inset-x-3 sm:inset-x-auto sm:right-6 lg:right-[max(calc((100vw-1280px)/2),24px)]";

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
              <span className="shrink-0">• STREET 11 FOOTBALL VAULT</span>
              <span className="shrink-0">OFFICIAL MATCHDAY KITS</span>
              <span className="shrink-0">CUSTOM EMBROIDERY &amp; SUBLIMATION</span>
              <span className="shrink-0">SHIPPING ALL OVER INDIA</span>
              <span className="shrink-0">7-DAY EASY SIZING EXCHANGE</span>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* STICKY HEADER */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-[#FAF9F6]/90 border-b border-black/10">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-4">
          {/* LOGO */}
          <Link
            href="/"
            className="flex items-center gap-2 sm:gap-3 group min-w-0 shrink"
          >
            <div className="w-9 h-9 sm:w-11 sm:h-11 shrink-0 bg-black rounded-lg flex items-center justify-center font-bebas text-[#FAF9F6] text-xl sm:text-2xl tracking-wider shadow-sm transform -skew-x-6 group-hover:scale-105 transition-all">
              11
            </div>

            <div className="min-w-0">
              <div className="font-bebas text-xl sm:text-2xl lg:text-3xl tracking-wide uppercase text-black flex items-center gap-1.5 sm:gap-2 leading-none whitespace-nowrap">
                STREET 11
                <span className="hidden min-[380px]:inline text-[9px] sm:text-[10px] bg-black/5 text-black px-1.5 py-0.5 rounded border border-black/20 font-mono tracking-normal">
                  PRO
                </span>
              </div>

              <p className="hidden sm:block text-[10px] text-black/65 tracking-widest uppercase font-mono mt-0.5 truncate">
                The Football Custom Vault
              </p>
            </div>
          </Link>

          {/* DESKTOP INLINE NAVIGATION */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-4 xl:gap-6"
          >
            {[
              { label: "Home", href: "/" },
              { label: "Shop", href: "/shop" },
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
                  className={`font-bebas text-base xl:text-lg tracking-wider uppercase whitespace-nowrap transition-all relative py-1 ${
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

          {/* HEADER ACTIONS */}
          <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-3 shrink-0">
            {/* ACCOUNT */}
            <button
              type="button"
              onClick={() => setIsAccountOpen(!isAccountOpen)}
              className={`h-10 min-w-10 sm:h-11 px-2.5 sm:px-3.5 rounded-lg border transition-all flex items-center justify-center gap-2 group relative shadow-xs cursor-pointer ${
                isAccountOpen
                  ? "bg-black text-[#F7F5F0] border-black"
                  : "bg-[#F7F5F0] text-black border-black/20 hover:border-black hover:bg-[#EFECE4]"
              }`}
              aria-expanded={isAccountOpen}
              aria-label="Account"
            >
              <UserIcon className="w-5 h-5 shrink-0 transition-transform group-hover:scale-105" />

              <span className="hidden md:inline font-bebas text-base lg:text-lg tracking-wider uppercase leading-none pt-0.5">
                Account
              </span>

              {user && (
                <span
                  className={`w-2 h-2 rounded-full shrink-0 max-md:absolute max-md:top-1 max-md:right-1 ${
                    isAccountOpen ? "bg-[#F7F5F0]" : "bg-black"
                  }`}
                  title="Signed in"
                />
              )}
            </button>

            {/* HAMBURGER */}
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="group h-10 min-w-10 sm:h-11 flex items-center justify-center gap-2.5 px-2.5 sm:px-3.5 rounded-lg border border-black bg-[#FAF9F6] hover:bg-black text-black hover:text-[#FAF9F6] transition-all duration-300 shadow-xs cursor-pointer"
              aria-expanded={isOpen}
              aria-label="Toggle navigation menu"
            >
              <div className="flex flex-col justify-center items-center gap-1.5 w-5 sm:w-6 h-5">
                <span className="w-5 sm:w-6 h-[2px] bg-current rounded-full" />
                <span className="w-3.5 sm:w-4 h-[2px] bg-current rounded-full group-hover:w-5 sm:group-hover:w-6 transition-all" />
                <span className="w-5 sm:w-6 h-[2px] bg-current rounded-full" />
              </div>

              <span className="text-xs font-mono font-black uppercase tracking-widest hidden md:inline">
                Menu
              </span>
            </button>

            {/* CART */}
            <Link
              href="/cart"
              className="h-10 min-w-10 sm:h-11 px-2.5 sm:px-3 rounded-lg border border-black/15 bg-[#FAF9F6] text-black hover:border-black hover:bg-[#EFECE4] transition-all flex items-center justify-center gap-1.5 sm:gap-2 group relative shadow-xs"
              aria-label={`View shopping cart (${cartCount} items)`}
            >
              <CartIcon className="w-5 h-5 shrink-0 text-black group-hover:scale-110 transition-transform" />

              <span className="hidden md:inline text-xs font-mono font-bold uppercase tracking-wider text-black">
                Cart
              </span>

              {cartCount > 0 ? (
                <span className="min-w-[18px] sm:min-w-[20px] h-[18px] sm:h-5 px-1 sm:px-1.5 rounded-full bg-black text-[#FAF9F6] font-mono text-[10px] font-bold flex items-center justify-center leading-none max-md:absolute max-md:-top-1.5 max-md:-right-1.5">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              ) : (
                <span className="hidden md:block w-2 h-2 rounded-full bg-black/30" />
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
            className={`${PANEL_POSITION} sm:w-[390px] max-h-[calc(100dvh-88px)] sm:max-h-[calc(100dvh-112px)] overflow-y-auto overscroll-contain rounded-2xl border border-black/15 bg-[#FAF9F6]/[0.98] backdrop-blur-2xl shadow-[0_24px_80px_rgba(0,0,0,0.18)]`}
          >
            {/* PANEL HEADER */}
            <div className="sticky top-0 z-10 flex items-center justify-between px-4 sm:px-5 py-3 sm:py-4 bg-[#FAF9F6] border-b border-black/10">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 shrink-0 bg-black rounded-lg flex items-center justify-center font-bebas text-[#FAF9F6] text-xl -skew-x-6">
                  11
                </div>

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
                <span className="text-[10px] font-mono uppercase tracking-widest text-black font-bold">
                  Select Destination
                </span>
                <span className="text-[10px] font-mono text-black/50">
                  07 OPTIONS
                </span>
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
                        <span
                          className={`shrink-0 text-xs font-mono font-bold ${
                            isActive
                              ? "text-black"
                              : "text-black/45 group-hover:text-black"
                          }`}
                        >
                          {String(item.id).padStart(2, "0")}
                        </span>

                        {/* LABEL */}
                        <div className="min-w-0">
                          <div className="flex items-center flex-wrap gap-x-2 gap-y-1">
                            <span className="font-bebas text-lg sm:text-xl uppercase tracking-wide text-black leading-tight">
                              {item.label}
                            </span>

                            {item.tag && (
                              <span className="text-[8px] font-mono uppercase px-1.5 py-0.5 rounded bg-black/5 text-black border border-black/20 font-bold whitespace-nowrap">
                                {item.tag}
                              </span>
                            )}
                          </div>

                          <p className="text-[10px] text-black/60 mt-0.5 leading-relaxed line-clamp-2">
                            {item.subtitle}
                          </p>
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
                    <span className="shrink-0 text-xs font-mono font-bold text-black/45 group-hover:text-black">
                      07
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center flex-wrap gap-x-2 gap-y-1">
                        <span className="font-bebas text-lg sm:text-xl uppercase tracking-wide text-black leading-tight">
                          Account
                        </span>
                        <span className="text-[8px] font-mono uppercase px-1.5 py-0.5 rounded bg-black/5 text-black border border-black/20 font-bold whitespace-nowrap">
                          {user ? "SIGNED IN" : "GOOGLE AUTH"}
                        </span>
                      </div>
                      <p className="text-[10px] text-black/60 mt-0.5 leading-relaxed truncate">
                        {user?.email || "Sign in with Google or manage your session"}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center border border-black/20 text-black group-hover:bg-black group-hover:text-[#FAF9F6] group-hover:border-black sm:group-hover:translate-x-1 transition-all">
                    <UserIcon className="w-3.5 h-3.5" />
                  </div>
                </button>
              </nav>
            </div>

            {/* PANEL FOOTER */}
            <div className="px-4 sm:px-5 py-3 border-t border-black/10 flex items-center justify-between gap-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <span className="text-[9px] font-mono text-black/60 uppercase">
                EST. 2024
              </span>
              <span className="text-[9px] font-mono text-black/60 uppercase">
                ALL INDIA DISPATCH
              </span>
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
            className={`${PANEL_POSITION} sm:w-[370px] max-h-[calc(100dvh-88px)] sm:max-h-[calc(100dvh-112px)] overflow-y-auto overscroll-contain rounded-2xl border border-black/20 bg-[#F7F5F0] text-black shadow-[0_24px_80px_rgba(0,0,0,0.18)]`}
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