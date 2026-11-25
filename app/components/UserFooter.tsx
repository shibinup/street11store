"use client";

import React from "react";
import Link from "next/link";

export default function UserFooter() {
  return (
    <footer className="border-t border-black/15 bg-[#EFECE4] text-black pt-16 pb-12 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          {/* BRAND */}
          <div className="space-y-4 md:col-span-1">
            <Link href="/" className="flex items-center gap-3">
              <div className="w-10 h-10 bg-black rounded-lg flex items-center justify-center font-bebas text-[#FAF9F6] text-2xl shadow-sm transform -skew-x-6">
                11
              </div>
              <span className="font-bebas text-2xl uppercase tracking-wide text-black">
                STREET 11 STORE
              </span>
            </Link>

            <p className="text-xs text-black/75 leading-relaxed font-sans">
              The premier football vault for bespoke matchday kits, player
              celebration drops, custom sublimation and archival embroidery.
            </p>

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-black/15 text-black text-[10px] font-mono uppercase tracking-widest">
              <span className="w-1.5 h-1.5 rounded-full bg-black animate-pulse" />
              Pan-India Express Dispatch
            </div>
          </div>

          {/* QUICK NAVIGATION */}
          <div>
            <h5 className="font-bebas text-lg uppercase tracking-wider text-black mb-4">
              Navigation
            </h5>
            <ul className="space-y-2.5 text-xs text-black/75 font-medium font-sans">
              <li>
                <Link href="/" className="hover:text-black hover:underline transition-colors">
                  1. Home
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-black hover:underline transition-colors">
                  2. Shop
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-black hover:underline transition-colors">
                  3. Cart
                </Link>
              </li>
              <li>
                <Link href="/about-us" className="hover:text-black hover:underline transition-colors">
                  4. About Us
                </Link>
              </li>
              <li>
                <Link href="/tracking" className="hover:text-black hover:underline transition-colors">
                  5. Tracking and update
                </Link>
              </li>
              <li>
                <Link href="/returns" className="hover:text-black hover:underline transition-colors">
                  6. Return and exchange
                </Link>
              </li>
            </ul>
          </div>

          {/* CUSTOMER SUPPORT */}
          <div>
            <h5 className="font-bebas text-lg uppercase tracking-wider text-black mb-4">
              Customer Support
            </h5>
            <ul className="space-y-2.5 text-xs text-black/75 font-medium font-sans">
              <li>
                <Link
                  href="/tracking"
                  className="hover:text-black hover:underline transition-colors flex items-center gap-1.5"
                >
                  <span className="w-1 h-1 rounded-full bg-black" />
                  Live Order Tracker
                </Link>
              </li>
              <li>
                <Link
                  href="/returns"
                  className="hover:text-black hover:underline transition-colors flex items-center gap-1.5"
                >
                  <span className="w-1 h-1 rounded-full bg-black" />
                  7-Day Return / Sizing Exchange
                </Link>
              </li>
              <li>
                <span className="text-black/65">Size Chart Guide (S - 2XL)</span>
              </li>
              <li>
                <span className="text-black/65">Sublimation &amp; Fabric Care</span>
              </li>
              <li>
                <a
                  href="https://wa.me/919876543210"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-black font-bold hover:underline font-mono text-[11px] block mt-1"
                >
                  WhatsApp: +91 98765 43210
                </a>
              </li>
            </ul>
          </div>

          {/* NEWSLETTER / VIP DROP */}
          <div>
            <h5 className="font-bebas text-lg uppercase tracking-wider text-black mb-4">
              VIP Locker Room
            </h5>
            <p className="text-xs text-black/75 mb-3">
              Get notified for limited retro drops, flash sales, and new player
              celebration kits.
            </p>
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="Enter your email"
                className="bg-white border border-black/20 text-xs px-3 py-2.5 rounded-lg text-black placeholder:text-black/45 focus:outline-none focus:border-black flex-1 font-mono"
              />
              <button
                type="button"
                className="bg-black text-[#FAF9F6] px-4 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 transition-all font-mono cursor-pointer"
              >
                Join
              </button>
            </div>
          </div>
        </div>

        {/* BOTTOM COPYRIGHT */}
        <div className="pt-8 border-t border-black/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-black/65 font-mono">
          <p>© 2026 STREET 11 STORE. THE FOOTBALL CUSTOM VAULT.</p>
          <div className="flex items-center gap-4">
            <Link href="/returns" className="hover:text-black transition-colors">
              Return Policy
            </Link>
            <span>•</span>
            <Link href="/about-us" className="hover:text-black transition-colors">
              About
            </Link>
            <span>•</span>
            <Link href="/tracking" className="hover:text-black transition-colors">
              Tracking
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
