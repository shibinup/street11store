
"use client";

import React from "react";
import {
  TruckIcon,
  CheckIcon,
  ArrowIcon,
} from "@/app/components/icons";

const DELIVERY_INFORMATION = [
  {
    number: "01",
    title: "Delivery Timeframe",
    description:
      "All orders are delivered within 6 working days from the date of order placement. Please note that Sundays and public holidays are not counted as working days.",
    icon: TruckIcon,
  },
  {
    number: "02",
    title: "Order Processing",
    description:
      "Orders are processed on working days only. If your order is placed on a Sunday or public holiday, processing will begin on the next working day.",
    icon: CheckIcon,
  },
  {
    number: "03",
    title: "Delays",
    description:
      "While we strive to deliver within the stated timeframe, unforeseen circumstances such as extreme weather, courier delays, or high-demand periods may occasionally affect delivery times. We appreciate your patience in such cases.",
    icon: TruckIcon,
  },
  {
    number: "04",
    title: "Tracking Your Order",
    description:
      "Once your order is dispatched, you will receive a confirmation with tracking details on your WhatsApp so you can monitor your shipment.",
    icon: ArrowIcon,
  },
];

export default function TrackingPage() {
  return (
    <main className="min-h-screen bg-[#F7F5F0] text-black">

      {/* HERO SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-20 pb-12">

        <div className="max-w-3xl mx-auto text-center">

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#EFECE4] border border-black/15 mb-6">
            <span className="w-2 h-2 rounded-full bg-black animate-pulse" />
            <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.2em] font-bold">
              STREET 11 // DELIVERY INFORMATION
            </span>
          </div>

          <h1 className="font-bebas text-5xl sm:text-6xl md:text-7xl uppercase tracking-wide leading-none">
            Tracking <span className="text-black/45">&</span> Updates
          </h1>

          <p className="mt-5 text-sm sm:text-base text-black/65 leading-relaxed max-w-xl mx-auto">
            Everything you need to know about our delivery timelines,
            order processing, and shipment tracking.
          </p>

          <div className="w-16 h-1 bg-black mx-auto mt-8" />

        </div>
      </section>

      {/* DELIVERY TIME HIGHLIGHT */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">

        <div className="relative overflow-hidden rounded-2xl bg-black text-[#F7F5F0] p-6 sm:p-10">

          <div className="absolute -right-10 -top-12 opacity-[0.07]">
            <TruckIcon />
          </div>

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">

            <div>
              <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.2em] text-white/55">
                OUR DELIVERY PROMISE
              </span>

              <h2 className="font-bebas text-3xl sm:text-5xl uppercase tracking-wide mt-2">
                Delivered With Care.
              </h2>

              <p className="text-xs sm:text-sm text-white/65 mt-2 max-w-md leading-relaxed">
                We work hard to get your favourite football gear
                delivered safely and on time.
              </p>
            </div>

            <div className="shrink-0 sm:text-center border-t sm:border-t-0 sm:border-l border-white/20 pt-5 sm:pt-0 sm:pl-10">
              <span className="font-bebas text-6xl sm:text-7xl leading-none">
                06
              </span>
              <p className="text-[10px] font-mono uppercase tracking-widest text-white/60 mt-2">
                Working Days
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* DELIVERY INFORMATION */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">

        <div className="mb-8">
          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-black/50">
            HOW IT WORKS
          </span>

          <h2 className="font-bebas text-3xl sm:text-4xl uppercase tracking-wide mt-2">
            Delivery Information
          </h2>

          <p className="text-xs sm:text-sm text-black/60 mt-2">
            Please read our delivery guidelines before placing your order.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">

          {DELIVERY_INFORMATION.map((item) => {
            const Icon = item.icon;

            return (
              <article
                key={item.number}
                className="group bg-white border border-black/10 rounded-xl p-5 sm:p-7 transition-all duration-300 hover:border-black/40 hover:shadow-md"
              >

                <div className="flex items-start justify-between gap-4">

                  <div className="w-11 h-11 rounded-lg bg-[#EFECE4] border border-black/10 flex items-center justify-center shrink-0 transition-all duration-300 group-hover:bg-black group-hover:text-white">
                    <Icon />
                  </div>

                  <span className="font-bebas text-3xl text-black group-hover:text-black transition-colors">
                    {item.number}
                  </span>

                </div>

                <h3 className="font-bebas text-2xl sm:text-3xl uppercase tracking-wide mt-6">
                  {item.title}
                </h3>

                <div className="w-8 h-0.5 bg-black mt-3 mb-4" />

                <p className="text-xs sm:text-sm text-black/65 leading-7 font-sans">
                  {item.description}
                </p>

              </article>
            );
          })}

        </div>
      </section>

      {/* IMPORTANT NOTE */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">

        <div className="rounded-xl border border-black/15 bg-[#EFECE4] p-5 sm:p-8">

          <div className="flex flex-col sm:flex-row gap-4 sm:items-center">

            <div className="w-10 h-10 rounded-full border border-black/20 flex items-center justify-center shrink-0">
              <CheckIcon />
            </div>

            <div>
              <h3 className="font-bebas text-xl sm:text-2xl uppercase tracking-wide">
                Stay Updated With Street 11
              </h3>

              <p className="text-xs sm:text-sm text-black/65 leading-relaxed mt-1">
                Keep an eye on your WhatsApp after dispatch.
                Your tracking details will be shared with you
                so you can follow your shipment until delivery.
              </p>
            </div>

          </div>
        </div>

      </section>

      {/* FOOTER MESSAGE */}
      <section className="border-t border-black/15 py-10 px-4 text-center">

        <p className="font-bebas text-2xl sm:text-3xl uppercase tracking-widest">
          STREET 11
        </p>

        <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-black/45 mt-2">
          THE FOOTBALL CUSTOM VAULT
        </p>

      </section>

    </main>
  );
}
