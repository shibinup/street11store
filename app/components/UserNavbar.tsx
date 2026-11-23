
"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CartIcon } from "@/app/components/icons";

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
    label: "About Us",
    href: "/about-us",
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

export default function UserNavbar() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <>
      {/* ANNOUNCEMENT MARQUEE */}
      <div className="w-full bg-yellow-400 text-black py-2 font-black uppercase tracking-wider text-xs sm:text-sm overflow-hidden border-b-2 border-yellow-500 shadow-md">
        <div className="animate-marquee whitespace-nowrap flex items-center gap-8 font-mono">
          {[0, 1].map((n) => (
            <React.Fragment key={n}>
              <span>⚡ STREET 11 FOOTBALL VAULT ⚡</span>
              <span>OFFICIAL MATCHDAY KITS</span>
              <span>CUSTOM EMBROIDERY & SUBLIMATION</span>
              <span>SHIPPING ALL OVER INDIA</span>
              <span>7-DAY EASY SIZING EXCHANGE</span>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* STICKY HEADER */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-black/90 border-b border-yellow-500/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">

          {/* LOGO */}
          <Link href="/" className="flex items-center gap-3 group">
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

          {/* HEADER ACTIONS */}
          <div className="flex items-center gap-3">

            {/* CART */}
            <Link
              href="/cart"
              className="p-2.5 rounded-lg border border-zinc-800 bg-zinc-950/80 text-zinc-300 hover:text-yellow-400 hover:border-yellow-500/40 transition-all flex items-center gap-2 group relative"
              aria-label="View shopping cart"
            >
              <CartIcon className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <span className="hidden sm:inline text-xs font-mono font-bold uppercase tracking-wider">
                Cart
              </span>
              <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
            </Link>

            {/* HAMBURGER */}
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="group flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-yellow-500/30 bg-yellow-400/10 hover:bg-yellow-400 hover:border-yellow-400 text-yellow-400 hover:text-black transition-all duration-300 shadow-[0_0_15px_rgba(250,204,21,0.15)]"
              aria-expanded={isOpen}
              aria-label="Toggle navigation menu"
            >
              <div className="flex flex-col justify-center items-center gap-1.5 w-6 h-5">
                <span className="w-6 h-[2.5px] bg-current rounded-full" />
                <span className="w-4 h-[2.5px] bg-current rounded-full group-hover:w-6 transition-all" />
                <span className="w-6 h-[2.5px] bg-current rounded-full" />
              </div>

              <span className="text-xs font-mono font-black uppercase tracking-widest hidden sm:inline">
                Menu
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* COMPACT FLOATING NAVIGATION */}
      {isOpen && (
        <>
          {/* SMALL OUTSIDE CLICK AREA */}
          <div
            className="fixed inset-0 z-40 bg-black/20"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />

          {/* FLOATING MENU PANEL */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Navigation Menu"
            className="fixed z-50 top-[100px] right-3 sm:right-6 lg:right-[max(calc((100vw-1280px)/2),24px)] w-[calc(100vw-24px)] sm:w-[380px] max-h-[calc(100dvh-120px)] overflow-y-auto rounded-2xl border border-yellow-500/30 bg-[#090909]/[0.98] backdrop-blur-2xl shadow-[0_20px_80px_rgba(0,0,0,0.8)] animate-in fade-in slide-in-from-top-3 duration-200"
          >
            {/* PANEL HEADER */}
            <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-[#090909] border-b border-yellow-500/20">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-lg flex items-center justify-center font-black text-black text-lg -skew-x-6">
                  11
                </div>

                <div>
                  <h2 className="text-sm font-black uppercase text-white tracking-tight">
                    STREET <span className="text-yellow-400">11</span>
                  </h2>
                  <p className="text-[9px] text-zinc-500 font-mono uppercase tracking-widest">
                    Navigation Vault
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-zinc-800 text-zinc-400 hover:bg-yellow-400 hover:text-black hover:border-yellow-400 transition-all"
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
            <div className="p-3">
              <div className="flex items-center justify-between px-2 pb-3">
                <span className="text-[10px] font-mono uppercase tracking-widest text-yellow-400">
                  Select Destination
                </span>
                <span className="text-[10px] font-mono text-zinc-600">
                  06 OPTIONS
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
                      className={`group flex items-center justify-between gap-3 p-3 rounded-xl border transition-all duration-200 ${
                        isActive
                          ? "bg-yellow-400/10 border-yellow-400/30"
                          : "border-transparent hover:bg-zinc-900 hover:border-zinc-800"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">

                        {/* NUMBER */}
                        <span
                          className={`text-xs font-mono font-bold ${
                            isActive
                              ? "text-yellow-400"
                              : "text-zinc-600 group-hover:text-yellow-400"
                          }`}
                        >
                          {String(item.id).padStart(2, "0")}
                        </span>

                        {/* LABEL */}
                        <div className="min-w-0">
                          <div className="flex items-center flex-wrap gap-2">
                            <span
                              className={`text-sm sm:text-base font-black uppercase tracking-tight ${
                                isActive
                                  ? "text-yellow-400"
                                  : "text-white group-hover:text-yellow-400"
                              }`}
                            >
                              {item.label}
                            </span>

                            {item.tag && (
                              <span className="text-[8px] font-mono uppercase px-1.5 py-0.5 rounded bg-yellow-400/10 text-yellow-300 border border-yellow-400/20">
                                {item.tag}
                              </span>
                            )}
                          </div>

                          <p className="text-[10px] text-zinc-500 mt-0.5 leading-relaxed hidden sm:block">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>

                      {/* ARROW */}
                      <div
                        className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center border transition-all ${
                          isActive
                            ? "bg-yellow-400 text-black border-yellow-400"
                            : "border-zinc-800 text-zinc-500 group-hover:border-yellow-400 group-hover:text-yellow-400 group-hover:translate-x-1"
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
              </nav>
            </div>

            {/* PANEL FOOTER */}
            <div className="px-5 py-3 border-t border-zinc-800 flex items-center justify-between gap-2">
              <span className="text-[9px] font-mono text-zinc-600 uppercase">
                EST. 2024
              </span>
              <span className="text-[9px] font-mono text-zinc-600 uppercase">
                ALL INDIA DISPATCH
              </span>
            </div>
          </div>
        </>
      )}
    </>
  );
}
