"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowIcon, ShieldIcon, CheckIcon } from "@/app/components/icons";

export default function AboutUsPage() {
  const [activeTab, setActiveTab] = useState<"craft" | "materials" | "vault">("craft");

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      {/* =========================================================
          HERO SECTION
      ========================================================= */}
      <section className="relative pt-12 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto overflow-hidden">
        {/* Glow Effects */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-yellow-400/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="relative z-10 text-center max-w-3xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-yellow-400/10 border border-yellow-400/30 text-yellow-400 text-xs font-mono uppercase tracking-widest">
            <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
            Origin & Identity // Est. 2024
          </div>

          <h1 className="text-4xl sm:text-6xl md:text-7xl font-black uppercase tracking-tight text-white leading-none">
            We Are <span className="text-yellow-400">Street 11</span>
            <span className="block text-2xl sm:text-4xl text-zinc-400 mt-2 font-mono font-medium">
              The Football Custom Vault
            </span>
          </h1>

          <p className="text-base sm:text-lg text-zinc-300 leading-relaxed font-sans max-w-2xl mx-auto">
            Born on dusty cage pitches and bred in terrace culture. We build
            player-grade football kits, bespoke sublimation designs, and archival
            embroidery celebrating the greatest moments in football history.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              href="/shop"
              className="px-6 py-3 rounded-lg bg-yellow-400 text-black font-black uppercase text-xs sm:text-sm tracking-wider hover:bg-yellow-300 transition-all shadow-[0_0_20px_rgba(250,204,21,0.35)] flex items-center gap-2"
            >
              <span>Explore The Vault</span>
              <ArrowIcon />
            </Link>
            <Link
              href="/tracking"
              className="px-6 py-3 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:border-yellow-400/50 font-mono text-xs uppercase tracking-wider transition-all"
            >
              Track Orders
            </Link>
          </div>
        </div>
      </section>

      {/* =========================================================
          KEY STATS
      ========================================================= */}
      <section className="border-y border-yellow-500/15 bg-black/40 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
            <div className="space-y-1">
              <div className="text-3xl sm:text-5xl font-black text-yellow-400 font-mono">
                15,000+
              </div>
              <p className="text-xs uppercase font-mono tracking-widest text-zinc-400">
                Kits Handcrafted
              </p>
            </div>
            <div className="space-y-1">
              <div className="text-3xl sm:text-5xl font-black text-white font-mono">
                100%
              </div>
              <p className="text-xs uppercase font-mono tracking-widest text-zinc-400">
                Bespoke Sublimation
              </p>
            </div>
            <div className="space-y-1">
              <div className="text-3xl sm:text-5xl font-black text-yellow-400 font-mono">
                4.9 / 5
              </div>
              <p className="text-xs uppercase font-mono tracking-widest text-zinc-400">
                Baller Rating
              </p>
            </div>
            <div className="space-y-1">
              <div className="text-3xl sm:text-5xl font-black text-white font-mono">
                24-48h
              </div>
              <p className="text-xs uppercase font-mono tracking-widest text-zinc-400">
                Dispatch Window
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          OUR MANIFESTO / STORY
      ========================================================= */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-yellow-400 uppercase tracking-widest">
              <span className="w-1.5 h-1.5 rounded-full bg-yellow-400" />
              The Baller Manifesto
            </div>

            <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-white">
              Why We Refuse To Make Ordinary Jerseys.
            </h2>

            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed font-sans">
              For years, football fans were forced to choose between cheap, itchy
              fakes that peel in one wash, or overpriced match jerseys lacking
              personality. Street 11 was founded in Bangalore by footballers,
              designers, and streetwear heads who believed fans deserved better.
            </p>

            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed font-sans">
              We treat football apparel like high-performance wearable art. Every
              collar, every crest, and every player print is thermally infused or
              artisanally stitched so it stays crisp on the pitch, at the turf
              under floodlights, or styled on the streets.
            </p>

            <div className="space-y-3 pt-2">
              {[
                "True-to-fit athletic tailoring designed for full 90-minute mobility",
                "High-density embroidery crests with metallic gold thread options",
                "Zero-peel permanent sublimation printing for custom names & numbers",
                "Pan-India doorstep delivery with 7-day hassle-free size exchanges",
              ].map((feat, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full bg-yellow-400/20 text-yellow-400 flex items-center justify-center shrink-0">
                    <CheckIcon className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs sm:text-sm text-zinc-300 font-medium">
                    {feat}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Visual Showcase Card */}
          <div className="relative">
            <div className="relative rounded-2xl border border-yellow-500/20 bg-zinc-950/80 p-8 shadow-2xl backdrop-blur-xl overflow-hidden">
              <div className="absolute top-0 right-0 w-48 h-48 bg-yellow-500/10 rounded-full blur-2xl" />

              <div className="flex items-center justify-between pb-6 border-b border-zinc-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-yellow-400 rounded-lg flex items-center justify-center font-black text-black text-xl transform -skew-x-6">
                    11
                  </div>
                  <div>
                    <h3 className="font-black uppercase tracking-tight text-white text-base">
                      Vault Quality Seal
                    </h3>
                    <p className="text-[10px] font-mono text-zinc-500">
                      Standard Issue Specification
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono text-yellow-400 bg-yellow-400/10 px-2.5 py-1 rounded border border-yellow-400/30">
                  MATCH READY
                </span>
              </div>

              {/* Interactive Tabs */}
              <div className="grid grid-cols-3 gap-2 my-6 p-1 bg-zinc-900 rounded-lg">
                {(["craft", "materials", "vault"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`py-2 text-xs font-mono uppercase tracking-wider rounded-md transition-all ${
                      activeTab === tab
                        ? "bg-yellow-400 text-black font-bold shadow-md"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="space-y-4 min-h-[160px]">
                {activeTab === "craft" && (
                  <div className="space-y-3 animate-in fade-in duration-200">
                    <h4 className="text-yellow-400 font-mono text-sm uppercase font-bold">
                      Thermal Ink Fusion (Zero Flake)
                    </h4>
                    <p className="text-xs text-zinc-300 leading-relaxed font-sans">
                      Unlike traditional screen prints that crack after a few
                      washes, our inks are gaseous dye-infused into the yarn at
                      210°C, ensuring permanent vivid colors and seamless breathability.
                    </p>
                  </div>
                )}

                {activeTab === "materials" && (
                  <div className="space-y-3 animate-in fade-in duration-200">
                    <h4 className="text-yellow-400 font-mono text-sm uppercase font-bold">
                      AeroCore™ 100% Micro-Poly
                    </h4>
                    <p className="text-xs text-zinc-300 leading-relaxed font-sans">
                      Engineered with hexagonal micro-pores that wick sweat away
                      from the body 3x faster than standard cotton, keeping you dry
                      whether you are competing or cheering.
                    </p>
                  </div>
                )}

                {activeTab === "vault" && (
                  <div className="space-y-3 animate-in fade-in duration-200">
                    <h4 className="text-yellow-400 font-mono text-sm uppercase font-bold">
                      Iconic Celebration Archives
                    </h4>
                    <p className="text-xs text-zinc-300 leading-relaxed font-sans">
                      From CR7&apos;s SIUUU jump to Messi&apos;s World Cup jersey and
                      Madrid Galacticos gold trims, we curate the iconic memories
                      that defined football culture.
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-6 pt-6 border-t border-zinc-800 flex items-center justify-between text-xs font-mono text-zinc-400">
                <span>HANDMADE IN INDIA</span>
                <span className="text-yellow-400">VERIFIED AUTHENTIC</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          THE 4-STEP CRAFTSMANSHIP PIPELINE
      ========================================================= */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-yellow-500/15">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-yellow-400 uppercase tracking-widest mb-3">
            <span className="w-1.5 h-1.5 rounded-full bg-yellow-400" />
            The Production Pipeline
          </div>
          <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-white">
            From Blueprint To Matchday
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              step: "01",
              title: "Silhouette Architecture",
              desc: "Pattern drafting tailored to dynamic athletic movement with five, half, and full sleeve cuts.",
            },
            {
              step: "02",
              title: "Sublimation Fusion",
              desc: "High-temperature gaseous dye infusion so sponsor badges and squad numbers become one with the fabric.",
            },
            {
              step: "03",
              title: "3D Crest Embroidery",
              desc: "Dense stitch crests and star monograms applied with Japanese precision embroidery rigs.",
            },
            {
              step: "04",
              title: "Quality Seal & Dispatch",
              desc: "Multi-point inspection, anti-static polybagging, and tracked express courier handover.",
            },
          ].map((item) => (
            <div
              key={item.step}
              className="p-6 rounded-xl border border-zinc-800 bg-zinc-950/60 hover:border-yellow-400/40 transition-all group"
            >
              <div className="text-3xl font-mono font-black text-yellow-400/80 group-hover:text-yellow-400 mb-4 transition-colors">
                {item.step}.
              </div>
              <h3 className="text-lg font-black uppercase tracking-tight text-white mb-2">
                {item.title}
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* =========================================================
          TESTIMONIALS
      ========================================================= */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-zinc-900">
        <div className="text-center max-w-xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-tight text-white">
            What Ballers Say
          </h2>
          <p className="text-xs text-zinc-400 font-mono mt-2">
            Real feedback from weekend tournament warriors & collectors
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              quote:
                "The SIUUU CR7 jersey quality is ridiculous. The gold sublimation didn't peel even after 15 washes. Best football purchase I've made this year.",
              name: "Rohan S.",
              role: "Turf Captain, Mumbai",
              stars: "★★★★★",
            },
            {
              quote:
                "Had to exchange from L to XL because I like an oversized fit. Street 11 picked it up from my house and dispatched the new size in 2 days. 10/10 service.",
              name: "Karan Verma",
              role: "Jersey Collector, Bangalore",
              stars: "★★★★★",
            },
            {
              quote:
                "The embroidery on the Madrid Retro 2002 collar kit feels just like an original vault piece. Breathable fabric too.",
              name: "Aditya Nair",
              role: "Football Enthusiast, Kochi",
              stars: "★★★★★",
            },
          ].map((t, idx) => (
            <div
              key={idx}
              className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/40 space-y-4"
            >
              <div className="text-yellow-400 text-sm tracking-widest">
                {t.stars}
              </div>
              <p className="text-xs sm:text-sm text-zinc-300 italic leading-relaxed">
                &ldquo;{t.quote}&rdquo;
              </p>
              <div className="pt-2 border-t border-zinc-800">
                <div className="text-xs font-bold text-white uppercase">
                  {t.name}
                </div>
                <div className="text-[11px] font-mono text-zinc-500">
                  {t.role}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* =========================================================
          CTA BANNER
      ========================================================= */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="relative rounded-2xl border border-yellow-500/30 bg-gradient-to-r from-yellow-500/10 via-zinc-900 to-yellow-500/10 p-8 sm:p-12 text-center overflow-hidden">
          <div className="relative z-10 max-w-2xl mx-auto space-y-5">
            <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-white">
              Ready To Rep Your Colors?
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300 font-sans">
              Join thousands of ballers nationwide. Explore our newest matchday
              drops and limited celebration vault kits today.
            </p>
            <div className="pt-2">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 px-8 py-3.5 rounded-lg bg-yellow-400 text-black font-black uppercase text-sm tracking-wide hover:bg-yellow-300 transition-all shadow-[0_0_25px_rgba(250,204,21,0.4)]"
              >
                <span>Browse Full Collection</span>
                <ArrowIcon />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
