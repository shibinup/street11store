"use client";

import React from "react";
import Link from "next/link";

export default function UserFooter() {
  return (
    <footer className="border-t border-yellow-500/20 bg-black pt-16 pb-12 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          {/* BRAND */}
          <div className="space-y-4 md:col-span-1">
            <Link href="/" className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-lg flex items-center justify-center font-black text-black text-xl shadow-[0_0_15px_rgba(250,204,21,0.4)] transform -skew-x-6">
                11
              </div>
              <span className="text-xl font-black uppercase tracking-tight text-white">
                STREET <span className="text-yellow-400">11</span> STORE
              </span>
            </Link>

            <p className="text-xs text-zinc-400 leading-relaxed font-sans">
              The premier football vault for bespoke matchday kits, player
              celebration drops, custom sublimation and archival embroidery.
            </p>

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-yellow-400/10 border border-yellow-400/20 text-yellow-400 text-[10px] font-mono uppercase tracking-widest">
              <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse" />
              Pan-India Express Dispatch
            </div>
          </div>

          {/* QUICK NAVIGATION */}
          <div>
            <h5 className="text-xs font-mono uppercase tracking-widest text-yellow-400 mb-4">
              Navigation
            </h5>
            <ul className="space-y-2.5 text-xs text-zinc-400 font-medium font-sans">
              <li>
                <Link href="/" className="hover:text-yellow-400 transition-colors">
                  1. Home
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-yellow-400 transition-colors">
                  2. Shop
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-yellow-400 transition-colors">
                  3. Cart
                </Link>
              </li>
              <li>
                <Link href="/about-us" className="hover:text-yellow-400 transition-colors">
                  4. About Us
                </Link>
              </li>
              <li>
                <Link href="/tracking" className="hover:text-yellow-400 transition-colors">
                  5. Tracking and update
                </Link>
              </li>
              <li>
                <Link href="/returns" className="hover:text-yellow-400 transition-colors">
                  6. Return and exchange
                </Link>
              </li>
            </ul>
          </div>

          {/* CUSTOMER SUPPORT */}
          <div>
            <h5 className="text-xs font-mono uppercase tracking-widest text-yellow-400 mb-4">
              Customer Support
            </h5>
            <ul className="space-y-2.5 text-xs text-zinc-400 font-medium font-sans">
              <li>
                <Link href="/tracking" className="hover:text-yellow-400 transition-colors flex items-center gap-1.5">
                  <span className="w-1 h-1 rounded-full bg-yellow-400" />
                  Live Order Tracker
                </Link>
              </li>
              <li>
                <Link href="/returns" className="hover:text-yellow-400 transition-colors flex items-center gap-1.5">
                  <span className="w-1 h-1 rounded-full bg-yellow-400" />
                  7-Day Return / Sizing Exchange
                </Link>
              </li>
              <li>
                <span className="text-zinc-500">Size Chart Guide (S - 2XL)</span>
              </li>
              <li>
                <span className="text-zinc-500">Sublimation & Fabric Care</span>
              </li>
              <li>
                <a
                  href="https://wa.me/919876543210"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-yellow-400 hover:text-yellow-300 font-mono text-[11px] block mt-1"
                >
                  WhatsApp: +91 98765 43210
                </a>
              </li>
            </ul>
          </div>

          {/* NEWSLETTER / VIP DROP */}
          <div>
            <h5 className="text-xs font-mono uppercase tracking-widest text-yellow-400 mb-4">
              VIP Locker Room
            </h5>
            <p className="text-xs text-zinc-400 mb-3">
              Get notified for limited retro drops, flash sales, and new player
              celebration kits.
            </p>
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="Enter your email"
                className="bg-zinc-900 border border-zinc-800 text-xs px-3 py-2 rounded text-white focus:outline-none focus:border-yellow-400 flex-1 font-mono"
              />
              <button
                type="button"
                className="bg-yellow-400 text-black px-3 py-2 rounded text-xs font-black uppercase tracking-wider hover:bg-yellow-300 transition-all font-mono"
              >
                Join
              </button>
            </div>
          </div>
        </div>

        {/* BOTTOM COPYRIGHT */}
        <div className="pt-8 border-t border-zinc-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-zinc-500 font-mono">
          <p>© 2026 STREET 11 STORE. THE FOOTBALL CUSTOM VAULT.</p>
          <div className="flex items-center gap-4">
            <Link href="/returns" className="hover:text-zinc-400">
              Return Policy
            </Link>
            <span>•</span>
            <Link href="/about-us" className="hover:text-zinc-400">
              About
            </Link>
            <span>•</span>
            <Link href="/tracking" className="hover:text-zinc-400">
              Tracking
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
