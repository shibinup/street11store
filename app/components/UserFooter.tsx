"use client";

import React from "react";
import Link from "next/link";

export default function UserFooter() {
  return (
    <footer className="border-t border-black/15 bg-[#EFECE4] text-black pt-14 sm:pt-16 pb-10 sm:pb-12 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10 mb-12">
          {/* BRAND */}
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-3">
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

            <p className="text-[11px] text-black/65 leading-relaxed font-mono">
              Street11 Store, KTMNA, Kavungal, Up Hill PO, MPM - 676505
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
                <Link
                  href="/"
                  className="hover:text-black hover:underline transition-colors"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/shop"
                  className="hover:text-black hover:underline transition-colors"
                >
                  Shop Collection
                </Link>
              </li>
              <li>
                <Link
                  href="/cart"
                  className="hover:text-black hover:underline transition-colors"
                >
                  Cart
                </Link>
              </li>
              <li>
                <Link
                  href="/about-us"
                  className="hover:text-black hover:underline transition-colors"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/contact-us"
                  className="hover:text-black hover:underline transition-colors"
                >
                  Contact Us
                </Link>
              </li>
              <li>
                <Link
                  href="/tracking"
                  className="hover:text-black hover:underline transition-colors"
                >
                  Tracking &amp; Updates
                </Link>
              </li>
            </ul>
          </div>

          {/* POLICIES & SUPPORT */}
          <div>
            <h5 className="font-bebas text-lg uppercase tracking-wider text-black mb-4">
              Policies &amp; Support
            </h5>
            <ul className="space-y-2.5 text-xs text-black/75 font-medium font-sans">
              <li>
                <Link
                  href="/terms"
                  className="hover:text-black hover:underline transition-colors flex items-center gap-1.5"
                >
                  <span className="w-1 h-1 rounded-full bg-black" />
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy-policy"
                  className="hover:text-black hover:underline transition-colors flex items-center gap-1.5"
                >
                  <span className="w-1 h-1 rounded-full bg-black" />
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/returns"
                  className="hover:text-black hover:underline transition-colors flex items-center gap-1.5"
                >
                  <span className="w-1 h-1 rounded-full bg-black" />
                  Return &amp; Exchange Policy
                </Link>
              </li>
              <li>
                <a
                  href="mailto:street11storemlp@gmail.com"
                  className="hover:text-black hover:underline transition-colors block break-all"
                >
                  street11storemlp@gmail.com
                </a>
              </li>
              <li>
                <a
                  href="https://wa.me/919746642994"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-black font-bold hover:underline font-mono text-[11px] block mt-1"
                >
                  WhatsApp: +91 9746642994
                </a>
              </li>
            </ul>
          </div>

          {/* NEWSLETTER / VIP DROP */}
          <div>
            <h5 className="font-bebas text-lg uppercase tracking-wider text-black mb-4">
              VIP Locker Room
            </h5>
            <p className="text-xs text-black/75 mb-3 font-sans leading-relaxed">
              Get notified for limited retro drops, flash sales, and new player
              celebration kits.
            </p>
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="Enter your email"
                aria-label="Email address for VIP updates"
                className="bg-white border border-black/20 text-xs px-3 py-2.5 rounded-lg text-black placeholder:text-black/45 focus:outline-none focus:border-black flex-1 min-w-0 font-mono"
              />
              <button
                type="button"
                className="bg-black text-[#FAF9F6] px-4 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 transition-all font-mono cursor-pointer shrink-0"
              >
                Join
              </button>
            </div>
          </div>
        </div>

        {/* BOTTOM COPYRIGHT & LEGAL LINKS */}
        <div className="pt-8 border-t border-black/15 flex flex-col md:flex-row items-center justify-between gap-4 text-[11px] text-black/70 font-mono">
          <p className="text-center md:text-left">
            © 2026 STREET 11 STORE. THE FOOTBALL CUSTOM VAULT.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <Link
              href="/about-us"
              className="hover:text-black transition-colors"
            >
              About Us
            </Link>
            <span aria-hidden="true">•</span>
            <Link
              href="/contact-us"
              className="hover:text-black transition-colors"
            >
              Contact Us
            </Link>
            <span aria-hidden="true">•</span>
            <Link href="/terms" className="hover:text-black transition-colors">
              Terms &amp; Conditions
            </Link>
            <span aria-hidden="true">•</span>
            <Link
              href="/privacy-policy"
              className="hover:text-black transition-colors"
            >
              Privacy Policy
            </Link>
            <span aria-hidden="true">•</span>
            <Link
              href="/returns"
              className="hover:text-black transition-colors"
            >
              Return Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
