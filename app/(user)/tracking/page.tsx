
import type { Metadata } from "next";
import Link from "next/link";
import {
  TruckIcon,
  CheckIcon,
  ArrowIcon,
} from "@/app/components/icons";

export const metadata: Metadata = {
  title: "Shipping, Delivery & Tracking | Street 11 Store",
  description:
    "Shipping rates, 6 working days pan-India delivery timeline, order processing schedule, and WhatsApp shipment tracking updates for Street 11 Store.",
};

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

      {/* SHIPPING RATES & COVERAGE */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <div className="bg-white border border-black/10 rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-black/10">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-black/50">
                SHIPPING &amp; DELIVERY POLICY
              </span>
              <h2 className="font-bebas text-3xl sm:text-4xl uppercase tracking-wide mt-1">
                Pan-India Shipping Rates
              </h2>
            </div>
            <span className="text-xs font-mono uppercase tracking-wider px-3 py-1.5 rounded-full bg-[#EFECE4] border border-black/15">
              Dispatch: 1–2 Working Days
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
            {[
              { tier: "1 – 7 Kits", fee: "₹70", note: "Standard Pan-India courier" },
              { tier: "8 – 12 Kits", fee: "₹110", note: "Medium team bundle parcel" },
              { tier: "13+ Kits", fee: "₹180", note: "Bulk squad shipment" },
            ].map((rate) => (
              <div
                key={rate.tier}
                className="rounded-xl bg-[#F7F5F0] border border-black/10 p-4 sm:p-5"
              >
                <p className="text-[10px] font-mono uppercase tracking-widest text-black/55">
                  {rate.tier}
                </p>
                <p className="font-price text-3xl text-black mt-1 leading-none">
                  {rate.fee}
                </p>
                <p className="text-xs text-black/65 mt-2 font-sans">{rate.note}</p>
              </div>
            ))}
          </div>

          <p className="text-xs sm:text-sm text-black/65 leading-relaxed mt-5 font-sans">
            Shipping fees are calculated automatically at checkout in INR. Orders
            within India are delivered within <strong>6 working days</strong>{" "}
            from order placement (excluding Sundays and public holidays). For
            international deliveries outside India, shipping charges and transit
            timelines are confirmed directly via WhatsApp DM before payment.
          </p>
        </div>
      </section>

      {/* IMPORTANT NOTE */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">

        <div className="rounded-xl border border-black/15 bg-[#EFECE4] p-5 sm:p-8">

          <div className="flex flex-col md:flex-row gap-6 md:items-center justify-between">
            <div className="flex flex-col sm:flex-row gap-4 sm:items-center">
              <div className="w-10 h-10 rounded-full border border-black/20 flex items-center justify-center shrink-0">
                <CheckIcon />
              </div>

              <div>
                <h3 className="font-bebas text-xl sm:text-2xl uppercase tracking-wide">
                  Stay Updated With Street 11
                </h3>

                <p className="text-xs sm:text-sm text-black/65 leading-relaxed mt-1">
                  Keep an eye on your WhatsApp after dispatch. Your tracking
                  details will be shared with you on WhatsApp (+91 9746642994)
                  so you can follow your shipment until delivery. For urgent
                  queries, email{" "}
                  <a
                    href="mailto:street11storemlp@gmail.com"
                    className="underline font-semibold text-black"
                  >
                    street11storemlp@gmail.com
                  </a>
                  .
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 shrink-0">
              <a
                href="https://wa.me/919746642994"
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-3 rounded-lg bg-black text-white font-mono text-xs uppercase tracking-widest hover:bg-black/80 transition-all"
              >
                WhatsApp Support ↗
              </a>
              <Link
                href="/contact-us"
                className="px-5 py-3 rounded-lg bg-white border border-black/20 text-black font-mono text-xs uppercase tracking-widest hover:border-black transition-all"
              >
                Contact Us
              </Link>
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
