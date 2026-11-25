"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowIcon, CheckIcon } from "@/app/components/icons";

export default function AboutUsPage() {
  const [activeTab, setActiveTab] = useState<"craft" | "materials" | "vault">(
    "craft"
  );

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-black">
      {/* =========================================================
          HERO SECTION
      ========================================================= */}
      <section className="relative pt-14 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto overflow-hidden">
        <div className="relative z-10 text-center max-w-3xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EFECE4] border border-black/15 text-black text-xs font-mono uppercase tracking-widest">
            <span className="w-2 h-2 rounded-full bg-black animate-pulse" />
            Origin &amp; Identity // Est. 2024
          </div>

          <h1 className="font-bebas text-5xl sm:text-7xl md:text-8xl uppercase tracking-wide text-black leading-none">
            We Are Street 11
            <span className="block text-2xl sm:text-4xl text-black/70 mt-2 font-mono font-medium tracking-normal">
              The Football Custom Vault
            </span>
          </h1>

          <p className="text-base sm:text-lg text-black/75 leading-relaxed font-sans max-w-2xl mx-auto">
            Born on dusty cage pitches and bred in terrace culture. We build
            player-grade football kits, bespoke sublimation designs, and
            archival embroidery celebrating the greatest moments in football
            history.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              href="/shop"
              className="px-6 py-3 rounded-lg bg-[#FAF9F6] border-2 border-black text-black hover:bg-black hover:text-[#FAF9F6] font-black uppercase text-xs sm:text-sm tracking-wider transition-all flex items-center gap-2"
            >
              <span>Explore The Vault</span>
              <ArrowIcon />
            </Link>
            <Link
              href="/tracking"
              className="px-6 py-3 rounded-lg bg-white border border-black/20 text-black hover:border-black font-mono text-xs uppercase tracking-wider transition-all"
            >
              Track Orders
            </Link>
          </div>
        </div>
      </section>

      {/* =========================================================
          KEY STATS
      ========================================================= */}
      <section className="border-y border-black/15 bg-[#EFECE4] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
            <div className="space-y-1">
              <div className="font-bebas text-4xl sm:text-6xl text-black tracking-wide">
                15,000+
              </div>
              <p className="text-xs uppercase font-mono tracking-widest text-black/65">
                Kits Handcrafted
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-bebas text-4xl sm:text-6xl text-black tracking-wide">
                100%
              </div>
              <p className="text-xs uppercase font-mono tracking-widest text-black/65">
                Bespoke Sublimation
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-bebas text-4xl sm:text-6xl text-black tracking-wide">
                4.9 / 5
              </div>
              <p className="text-xs uppercase font-mono tracking-widest text-black/65">
                Baller Rating
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-bebas text-4xl sm:text-6xl text-black tracking-wide">
                24-48H
              </div>
              <p className="text-xs uppercase font-mono tracking-widest text-black/65">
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
            <div className="inline-flex items-center gap-2 text-xs font-mono text-black uppercase tracking-widest">
              <span className="w-1.5 h-1.5 rounded-full bg-black" />
              The Baller Manifesto
            </div>

            <h2 className="font-bebas text-4xl sm:text-6xl uppercase tracking-wide text-black leading-none">
              Why We Refuse To Make Ordinary Jerseys.
            </h2>

            <p className="text-sm sm:text-base text-black/80 leading-relaxed font-sans">
              For years, football fans were forced to choose between cheap,
              itchy fakes that peel in one wash, or overpriced match jerseys
              lacking personality. Street 11 was founded in Bangalore by
              footballers, designers, and streetwear heads who believed fans
              deserved better.
            </p>

            <p className="text-sm sm:text-base text-black/70 leading-relaxed font-sans">
              We treat football apparel like high-performance wearable art.
              Every collar, every crest, and every player print is thermally
              infused or artisanally stitched so it stays crisp on the pitch, at
              the turf under floodlights, or styled on the streets.
            </p>

            <div className="space-y-3 pt-2">
              {[
                "True-to-fit athletic tailoring designed for full 90-minute mobility",
                "High-density embroidery crests with precision thread detailing",
                "Zero-peel permanent sublimation printing for custom names & numbers",
                "Pan-India doorstep delivery with 7-day hassle-free size exchanges",
              ].map((feat, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#EFECE4] border border-black/20 text-black flex items-center justify-center shrink-0">
                    <CheckIcon className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs sm:text-sm text-black font-medium">
                    {feat}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Visual Showcase Card */}
          <div className="relative">
            <div className="relative rounded-2xl border border-black/15 bg-white p-8 shadow-editorial overflow-hidden">
              <div className="flex items-center justify-between pb-6 border-b border-black/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-black rounded-lg flex items-center justify-center font-bebas text-[#FAF9F6] text-2xl transform -skew-x-6">
                    11
                  </div>
                  <div>
                    <h3 className="font-bebas uppercase tracking-wide text-black text-xl">
                      Vault Quality Seal
                    </h3>
                    <p className="text-[10px] font-mono text-black/55">
                      Standard Issue Specification
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono text-black bg-[#EFECE4] px-2.5 py-1 rounded border border-black/20 font-bold">
                  MATCH READY
                </span>
              </div>

              {/* Interactive Tabs */}
              <div className="grid grid-cols-3 gap-2 my-6 p-1 bg-[#EFECE4] rounded-lg border border-black/10">
                {(["craft", "materials", "vault"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`py-2 text-xs font-mono uppercase tracking-wider rounded-md transition-all cursor-pointer ${
                      activeTab === tab
                        ? "bg-white text-black font-bold border border-black shadow-xs"
                        : "text-black/60 hover:text-black border border-transparent"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="space-y-4 min-h-[160px]">
                {activeTab === "craft" && (
                  <div className="space-y-3">
                    <h4 className="text-black font-mono text-sm uppercase font-bold">
                      Thermal Ink Fusion (Zero Flake)
                    </h4>
                    <p className="text-xs text-black/75 leading-relaxed font-sans">
                      Unlike traditional screen prints that crack after a few
                      washes, our inks are gaseous dye-infused into the yarn at
                      210°C, ensuring permanent vivid colors and seamless
                      breathability.
                    </p>
                  </div>
                )}

                {activeTab === "materials" && (
                  <div className="space-y-3">
                    <h4 className="text-black font-mono text-sm uppercase font-bold">
                      AeroCore™ 100% Micro-Poly
                    </h4>
                    <p className="text-xs text-black/75 leading-relaxed font-sans">
                      Engineered with hexagonal micro-pores that wick sweat away
                      from the body 3x faster than standard cotton, keeping you
                      dry whether you are competing or cheering.
                    </p>
                  </div>
                )}

                {activeTab === "vault" && (
                  <div className="space-y-3">
                    <h4 className="text-black font-mono text-sm uppercase font-bold">
                      Iconic Celebration Archives
                    </h4>
                    <p className="text-xs text-black/75 leading-relaxed font-sans">
                      From CR7&apos;s SIUUU jump to Messi&apos;s World Cup
                      jersey and Madrid Galacticos trims, we curate the iconic
                      memories that defined football culture.
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-6 pt-6 border-t border-black/10 flex items-center justify-between text-xs font-mono text-black/65">
                <span>HANDMADE IN INDIA</span>
                <span className="text-black font-bold">VERIFIED AUTHENTIC</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          THE 4-STEP CRAFTSMANSHIP PIPELINE
      ========================================================= */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-black/15">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-black uppercase tracking-widest mb-3">
            <span className="w-1.5 h-1.5 rounded-full bg-black" />
            The Production Pipeline
          </div>
          <h2 className="font-bebas text-4xl sm:text-6xl uppercase tracking-wide text-black leading-none">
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
              className="p-6 rounded-xl border border-black/10 bg-white hover:border-black hover:shadow-editorial transition-all group"
            >
              <div className="font-bebas text-4xl text-black/40 group-hover:text-black mb-3 transition-colors">
                {item.step}.
              </div>
              <h3 className="font-bebas text-2xl uppercase tracking-wide text-black mb-2">
                {item.title}
              </h3>
              <p className="text-xs text-black/70 leading-relaxed font-sans">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* =========================================================
          TESTIMONIALS
      ========================================================= */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-black/15">
        <div className="text-center max-w-xl mx-auto mb-12">
          <h2 className="font-bebas text-4xl sm:text-5xl uppercase tracking-wide text-black">
            What Ballers Say
          </h2>
          <p className="text-xs text-black/65 font-mono mt-2">
            Real feedback from weekend tournament warriors &amp; collectors
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              quote:
                "The SIUUU CR7 jersey quality is ridiculous. The sublimation didn't peel even after 15 washes. Best football purchase I've made this year.",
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
              className="p-6 rounded-xl border border-black/10 bg-white space-y-4 shadow-xs"
            >
              <div className="text-black text-sm tracking-widest">
                {t.stars}
              </div>
              <p className="text-xs sm:text-sm text-black/80 italic leading-relaxed">
                &ldquo;{t.quote}&rdquo;
              </p>
              <div className="pt-2 border-t border-black/10">
                <div className="text-xs font-bold text-black uppercase">
                  {t.name}
                </div>
                <div className="text-[11px] font-mono text-black/60">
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
        <div className="relative rounded-2xl border-2 border-black/15 bg-[#EFECE4] p-8 sm:p-12 text-center overflow-hidden shadow-editorial">
          <div className="relative z-10 max-w-2xl mx-auto space-y-5">
            <h2 className="font-bebas text-4xl sm:text-6xl uppercase tracking-wide text-black leading-none">
              Ready To Rep Your Colors?
            </h2>
            <p className="text-xs sm:text-sm text-black/75 font-sans">
              Join thousands of ballers nationwide. Explore our newest matchday
              drops and limited celebration vault kits today.
            </p>
            <div className="pt-2">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 px-8 py-3.5 rounded-lg bg-white border-2 border-black text-black hover:bg-black hover:text-[#FAF9F6] font-black uppercase text-sm tracking-wide transition-all"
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
