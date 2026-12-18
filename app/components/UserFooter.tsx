"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Assistant } from "next/font/google";

const assistant = Assistant({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export default function UserFooter() {
  return (
    <footer
      className={`${assistant.className} border-t border-black/15 bg-[#EFECE4] text-black pt-14 sm:pt-16 pb-10 sm:pb-12 mt-auto`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10 mb-12">
          {/* BRAND */}
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-3">
              <Image
                src="/logo2.png"
                alt="Street 11 Store"
                width={120}
                height={48}
                className="h-9 sm:h-10 w-auto object-contain shrink-0"
              />
              <span className="text-2xl font-extrabold uppercase tracking-wide text-black">
                STREET 11 STORE
              </span>
            </Link>

            <p className="text-sm text-black/75 leading-relaxed">
              The premier football vault for bespoke matchday kits, player
              celebration drops, custom sublimation and archival embroidery.
            </p>

            <p className="text-xs text-black/65 leading-relaxed">
              Street11 Store, KTMNA, Kavungal, Up Hill PO, Malappuram (MPM),
              Kerala - 676505, India
            </p>

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-black/15 text-black text-[11px] font-semibold uppercase tracking-widest">
              <span className="w-1.5 h-1.5 rounded-full bg-black animate-pulse" />
              Pan-India Express Dispatch
            </div>
          </div>

          {/* SHOP & QUICK LINKS */}
          <div>
            <h5 className="text-xl font-bold uppercase tracking-wider text-black mb-4">
              Store &amp; Orders
            </h5>
            <ul className="space-y-2.5 text-sm text-black/75 font-medium">
              <li>
                <Link
                  href="/"
                  className="hover:text-black hover:underline transition-colors flex items-center gap-1.5"
                >
                  <span className="w-1 h-1 rounded-full bg-black" />
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/shop"
                  className="hover:text-black hover:underline transition-colors flex items-center gap-1.5"
                >
                  <span className="w-1 h-1 rounded-full bg-black" />
                  Shop Collection
                </Link>
              </li>
              <li>
                <Link
                  href="/cart"
                  className="hover:text-black hover:underline transition-colors flex items-center gap-1.5"
                >
                  <span className="w-1 h-1 rounded-full bg-black" />
                  Cart
                </Link>
              </li>
              <li>
                <Link
                  href="/about-us"
                  className="hover:text-black hover:underline transition-colors flex items-center gap-1.5"
                >
                  <span className="w-1 h-1 rounded-full bg-black" />
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/contact-us"
                  className="hover:text-black hover:underline transition-colors flex items-center gap-1.5"
                >
                  <span className="w-1 h-1 rounded-full bg-black" />
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* POLICIES */}
          <div>
            <h5 className="text-xl font-bold uppercase tracking-wider text-black mb-4">
              Policies
            </h5>
            <ul className="space-y-2.5 text-sm text-black/75 font-medium">
              <li>
                <Link
                  href="/tracking"
                  className="hover:text-black hover:underline transition-colors flex items-center gap-1.5"
                >
                  <span className="w-1 h-1 rounded-full bg-black" />
                  Shipping &amp; Delivery Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/returns"
                  className="hover:text-black hover:underline transition-colors flex items-center gap-1.5"
                >
                  <span className="w-1 h-1 rounded-full bg-black" />
                  Refund, Return &amp; Cancellation
                </Link>
              </li>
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
            </ul>
          </div>

          {/* CUSTOMER SUPPORT */}
          <div>
            <h5 className="text-xl font-bold uppercase tracking-wider text-black mb-4">
              Customer Support
            </h5>
            <ul className="space-y-2.5 text-sm text-black/75 font-medium">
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
                  href="tel:+919746642994"
                  className="hover:text-black hover:underline transition-colors text-xs block"
                >
                  Phone: +91 9746642994
                </a>
              </li>
              <li>
                <a
                  href="https://wa.me/919746642994"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-black font-bold hover:underline text-xs block"
                >
                  WhatsApp: +91 9746642994
                </a>
              </li>
              <li className="text-xs text-black/65 pt-1">
                Mon – Sat • 10:00 AM – 6:00 PM IST
              </li>
            </ul>
          </div>
        </div>

        {/* BOTTOM COPYRIGHT & LEGAL LINKS */}
        <div className="pt-8 border-t border-black/15 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-black/70">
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
            <Link
              href="/tracking"
              className="hover:text-black transition-colors"
            >
              Shipping Policy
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
              Refund &amp; Return Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}