"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  SearchIcon,
  TruckIcon,
  CheckIcon,
  ArrowIcon,
} from "@/app/components/icons";

interface Milestone {
  time: string;
  date: string;
  location: string;
  title: string;
  description: string;
  completed: boolean;
}

interface OrderTrackingData {
  orderId: string;
  placedOn: string;
  estimatedDelivery: string;
  status: "In Production" | "In Transit" | "Delivered";
  statusColor: string;
  currentStep: number;
  item: {
    name: string;
    size: string;
    customName?: string;
    customNumber?: string;
    price: number;
    image: string;
  };
  courier: {
    name: string;
    awb: string;
    mode: string;
  };
  shippingAddress: string;
  milestones: Milestone[];
}

const SAMPLE_ORDERS: Record<string, OrderTrackingData> = {
  "ST11-9482": {
    orderId: "ST11-9482",
    placedOn: "21 Nov 2026, 14:30",
    estimatedDelivery: "25 Nov 2026 (Tomorrow)",
    status: "In Transit",
    statusColor: "text-black bg-[#EFECE4] border-black/30",
    currentStep: 4,
    item: {
      name: "Street 11 CR7 SIUUU Championship Edition Jersey",
      size: "L",
      customName: "RONALDO",
      customNumber: "7",
      price: 1899,
      image:
        "https://images.unsplash.com/photo-1517466787929-bc90951d0974?q=80&w=800&auto=format&fit=crop",
    },
    courier: {
      name: "BlueDart Express Air",
      awb: "BD-9824018249",
      mode: "Express Air Priority",
    },
    shippingAddress:
      "Flat 402, Skyline Residency, Indiranagar, Bangalore, 560038",
    milestones: [
      {
        time: "16:45 PM",
        date: "Today",
        location: "Bengaluru Sort Facility Hub",
        title: "Arrived at Regional Delivery Hub",
        description:
          "Package received at delivery facility. Scheduled for final destination delivery tomorrow morning.",
        completed: true,
      },
      {
        time: "08:15 AM",
        date: "Today",
        location: "Central Vault Warehouse",
        title: "Dispatched with BlueDart Air",
        description: "Bagged and handed over to air courier transit partner.",
        completed: true,
      },
      {
        time: "19:00 PM",
        date: "Yesterday",
        location: "Street 11 Workshop",
        title: "Quality Check & Vault Packaging",
        description:
          "Sublimation inspected, seams reinforced, authentic hologram seal applied.",
        completed: true,
      },
      {
        time: "14:30 PM",
        date: "21 Nov 2026",
        location: "Online Portal",
        title: "Order Confirmed & Custom Print Queued",
        description:
          "Custom lettering #7 RONALDO sent to thermal dye sublimation press.",
        completed: true,
      },
    ],
  },
  "ST11-7310": {
    orderId: "ST11-7310",
    placedOn: "23 Nov 2026, 10:15",
    estimatedDelivery: "27 Nov 2026",
    status: "In Production",
    statusColor: "text-black bg-[#EFECE4] border-black/30",
    currentStep: 2,
    item: {
      name: "Street 11 LM10 World Champion Edition Kit",
      size: "M",
      customName: "MESSI",
      customNumber: "10",
      price: 2199,
      image:
        "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?q=80&w=800&auto=format&fit=crop",
    },
    courier: {
      name: "Delhivery Surface",
      awb: "DEL-4412093810",
      mode: "Standard Dispatch",
    },
    shippingAddress: "B-12 Green Glen Layout, Bellandur, Bangalore 560103",
    milestones: [
      {
        time: "11:30 AM",
        date: "Today",
        location: "Embroidery Division",
        title: "Precision Stitching Crest & 3 Stars",
        description:
          "Metallic thread embroidery currently being applied to front chest panel.",
        completed: true,
      },
      {
        time: "10:15 AM",
        date: "Today",
        location: "Online Portal",
        title: "Payment Received & Order Confirmed",
        description:
          "Order passed fraud checks and sent directly to kit tailor floor.",
        completed: true,
      },
    ],
  },
  "ST11-5021": {
    orderId: "ST11-5021",
    placedOn: "18 Nov 2026, 12:00",
    estimatedDelivery: "22 Nov 2026",
    status: "Delivered",
    statusColor: "text-emerald-800 bg-emerald-50 border-emerald-300",
    currentStep: 5,
    item: {
      name: "JB5 Belligol Blackout Training Top",
      size: "XL",
      price: 1499,
      image:
        "https://images.unsplash.com/photo-1522778119026-d647f0596c20?q=80&w=800&auto=format&fit=crop",
    },
    courier: {
      name: "BlueDart Express",
      awb: "BD-7719283100",
      mode: "Express Delivery",
    },
    shippingAddress: "Flat 101, Palm Meadows, Whitefield, Bangalore 560066",
    milestones: [
      {
        time: "13:20 PM",
        date: "22 Nov 2026",
        location: "Customer Doorstep",
        title: "Delivered Successfully",
        description: "Handed directly to recipient. OTP verified.",
        completed: true,
      },
      {
        time: "09:00 AM",
        date: "22 Nov 2026",
        location: "Whitefield Hub",
        title: "Out For Delivery",
        description: "Courier executive out for final mile delivery.",
        completed: true,
      },
    ],
  },
};

export default function TrackingPage() {
  const [orderQuery, setOrderQuery] = useState("ST11-9482");
  const [contactQuery, setContactQuery] = useState("");
  const [currentOrder, setCurrentOrder] = useState<OrderTrackingData | null>(
    SAMPLE_ORDERS["ST11-9482"]
  );
  const [isSearching, setIsSearching] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearching(true);
    setTimeout(() => {
      const clean = orderQuery.trim().toUpperCase();
      if (SAMPLE_ORDERS[clean]) {
        setCurrentOrder(SAMPLE_ORDERS[clean]);
      } else {
        setCurrentOrder({
          ...SAMPLE_ORDERS["ST11-9482"],
          orderId: clean || "ST11-DEMO",
        });
      }
      setIsSearching(false);
    }, 400);
  };

  const handleSelectDemo = (id: string) => {
    setOrderQuery(id);
    setCurrentOrder(SAMPLE_ORDERS[id]);
  };

  const copyAwb = () => {
    if (!currentOrder) return;
    navigator.clipboard.writeText(currentOrder.courier.awb);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const STEPS = [
    { num: 1, label: "Order Confirmed" },
    { num: 2, label: "Custom Production" },
    { num: 3, label: "Quality Inspection" },
    { num: 4, label: "In Transit" },
    { num: 5, label: "Delivered" },
  ];

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-black">
      {/* =========================================================
          HERO HEADER
      ========================================================= */}
      <section className="relative pt-12 pb-14 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EFECE4] border border-black/15 text-black text-xs font-mono uppercase tracking-widest">
            <span className="w-2 h-2 rounded-full bg-black animate-pulse" />
            Live Logistics Hub // Pan-India
          </div>

          <h1 className="font-bebas text-4xl sm:text-6xl md:text-7xl uppercase tracking-wide text-black leading-none">
            Tracking &amp; Live Updates
          </h1>

          <p className="text-xs sm:text-sm text-black/75 font-sans">
            Enter your Street 11 Order ID to track real-time tailoring, custom
            thermal sublimation, and express courier milestones.
          </p>
        </div>

        {/* =========================================================
            SEARCH FORM CARD
        ========================================================= */}
        <div className="max-w-3xl mx-auto mt-8">
          <form
            onSubmit={handleSearch}
            className="p-6 rounded-2xl border border-black/15 bg-white shadow-editorial"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-mono uppercase text-black/75 mb-1.5 font-bold">
                  Order ID (e.g. ST11-9482) *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={orderQuery}
                    onChange={(e) => setOrderQuery(e.target.value)}
                    placeholder="ST11-XXXX"
                    className="w-full bg-[#FAF9F6] border border-black/20 rounded-lg px-3.5 py-2.5 text-sm font-mono text-black placeholder:text-black/40 focus:outline-none focus:border-black uppercase transition-all"
                  />
                  <div className="absolute right-3 top-3 text-black/45">
                    <SearchIcon className="w-4 h-4" />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-black/75 mb-1.5 font-bold">
                  Phone / Email (Optional)
                </label>
                <input
                  type="text"
                  value={contactQuery}
                  onChange={(e) => setContactQuery(e.target.value)}
                  placeholder="+91 or email@domain.com"
                  className="w-full bg-[#FAF9F6] border border-black/20 rounded-lg px-3.5 py-2.5 text-sm font-mono text-black placeholder:text-black/40 focus:outline-none focus:border-black transition-all"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-mono text-black/55 uppercase">
                  Quick Demo:
                </span>
                {Object.keys(SAMPLE_ORDERS).map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectDemo(id)}
                    className={`text-[11px] font-mono px-2.5 py-1 rounded border transition-all cursor-pointer ${
                      orderQuery.toUpperCase() === id
                        ? "bg-[#EFECE4] text-black border-black font-bold"
                        : "border-black/15 bg-[#FAF9F6] text-black/65 hover:text-black"
                    }`}
                  >
                    #{id} ({SAMPLE_ORDERS[id].status})
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={isSearching}
                className="w-full sm:w-auto px-6 py-2.5 bg-[#FAF9F6] border-2 border-black hover:bg-black text-black hover:text-[#FAF9F6] font-black uppercase text-xs tracking-wider rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSearching ? (
                  <>
                    <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
                    <span>Searching...</span>
                  </>
                ) : (
                  <>
                    <span>Track Order</span>
                    <ArrowIcon />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* =========================================================
          ORDER DETAILS & LIVE TIMELINE
      ========================================================= */}
      {currentOrder && (
        <section className="py-8 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-8">
          {/* Summary Card */}
          <div className="rounded-2xl border border-black/15 bg-white p-6 sm:p-8 shadow-editorial space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-black/10">
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="font-bebas text-3xl tracking-wide text-black">
                    Order #{currentOrder.orderId}
                  </span>
                  <span
                    className={`text-xs font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded border ${currentOrder.statusColor}`}
                  >
                    {currentOrder.status}
                  </span>
                </div>
                <p className="text-xs text-black/65 font-mono mt-1">
                  Placed: {currentOrder.placedOn}
                </p>
              </div>

              <div className="text-left sm:text-right">
                <span className="text-[11px] font-mono text-black/55 uppercase tracking-wider block">
                  Est. Delivery
                </span>
                <span className="text-base sm:text-lg font-bold text-black font-mono">
                  {currentOrder.estimatedDelivery}
                </span>
              </div>
            </div>

            {/* Item Preview */}
            <div className="flex items-center gap-4 bg-[#FAF9F6] p-4 rounded-xl border border-black/10">
              <div className="w-16 h-16 rounded-lg overflow-hidden relative shrink-0 bg-[#EFECE4] border border-black/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentOrder.item.image}
                  alt={currentOrder.item.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-bebas text-xl tracking-wide text-black truncate">
                  {currentOrder.item.name}
                </h4>
                <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-black/70 font-mono">
                  <span>Size: {currentOrder.item.size}</span>
                  {currentOrder.item.customName && (
                    <>
                      <span>•</span>
                      <span className="text-black font-bold">
                        Print: {currentOrder.item.customNumber}{" "}
                        {currentOrder.item.customName}
                      </span>
                    </>
                  )}
                  <span>•</span>
                  <span className="text-black font-bold">
                    ₹{currentOrder.item.price}
                  </span>
                </div>
              </div>
            </div>

            {/* Courier & AWB Details */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="p-3.5 rounded-lg bg-[#FAF9F6] border border-black/10">
                <span className="text-[10px] font-mono text-black/55 uppercase block">
                  Courier Partner
                </span>
                <span className="text-xs font-bold text-black font-mono mt-0.5 block">
                  {currentOrder.courier.name}
                </span>
              </div>

              <div className="p-3.5 rounded-lg bg-[#FAF9F6] border border-black/10">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-black/55 uppercase block">
                    AWB Tracking No.
                  </span>
                  <button
                    onClick={copyAwb}
                    className="text-[10px] font-mono text-black font-bold hover:underline cursor-pointer"
                  >
                    {copied ? "Copied!" : "Copy"}
                  </button>
                </div>
                <span className="text-xs font-bold text-black font-mono mt-0.5 block truncate">
                  {currentOrder.courier.awb}
                </span>
              </div>

              <div className="p-3.5 rounded-lg bg-[#FAF9F6] border border-black/10">
                <span className="text-[10px] font-mono text-black/55 uppercase block">
                  Delivery Destination
                </span>
                <span className="text-xs text-black/80 font-mono mt-0.5 block truncate">
                  {currentOrder.shippingAddress}
                </span>
              </div>
            </div>

            {/* =========================================================
                5-STEP PROGRESS BAR
            ========================================================= */}
            <div className="pt-6 border-t border-black/10">
              <h4 className="text-xs font-mono uppercase tracking-widest text-black font-bold mb-6 flex items-center gap-2">
                <TruckIcon className="w-4 h-4" />
                Dispatch Stage Progress
              </h4>

              <div className="relative">
                {/* Horizontal Bar (Desktop) */}
                <div className="hidden sm:block absolute top-4 left-6 right-6 h-0.5 bg-black/15 -z-0">
                  <div
                    className="h-full bg-black transition-all duration-500"
                    style={{
                      width: `${
                        ((currentOrder.currentStep - 1) / (STEPS.length - 1)) *
                        100
                      }%`,
                    }}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 relative z-10">
                  {STEPS.map((st) => {
                    const isDone = st.num <= currentOrder.currentStep;
                    const isCurrent = st.num === currentOrder.currentStep;

                    return (
                      <div
                        key={st.num}
                        className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2"
                      >
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center font-mono text-xs font-bold transition-all ${
                            isDone
                              ? "bg-black text-[#FAF9F6] shadow-sm"
                              : "bg-white border border-black/20 text-black/50"
                          } ${isCurrent ? "ring-4 ring-black/15" : ""}`}
                        >
                          {isDone ? <CheckIcon className="w-4 h-4" /> : st.num}
                        </div>
                        <div>
                          <span
                            className={`text-xs font-bold uppercase tracking-tight block ${
                              isDone ? "text-black" : "text-black/45"
                            }`}
                          >
                            {st.label}
                          </span>
                          {isCurrent && (
                            <span className="text-[10px] text-black font-mono font-bold animate-pulse block">
                              Active Stage
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* =========================================================
                MILESTONES FEED
            ========================================================= */}
            <div className="pt-8 border-t border-black/10">
              <h4 className="text-xs font-mono uppercase tracking-widest text-black/65 mb-6">
                Milestone Activity Log
              </h4>

              <div className="space-y-6 relative pl-6 border-l-2 border-black/25">
                {currentOrder.milestones.map((m, idx) => (
                  <div key={idx} className="relative group">
                    {/* Timeline bullet */}
                    <div className="absolute -left-[31px] top-1 w-3.5 h-3.5 rounded-full bg-black border-2 border-white" />

                    <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-1">
                      <h5 className="font-bebas text-lg uppercase tracking-wide text-black">
                        {m.title}
                      </h5>
                      <span className="text-[11px] font-mono text-black/60">
                        {m.date} • {m.time}
                      </span>
                    </div>

                    <div className="text-xs text-black/80 font-mono font-bold mb-1">
                      📍 {m.location}
                    </div>

                    <p className="text-xs text-black/70 font-sans leading-relaxed">
                      {m.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Help / WhatsApp Dispatch Desk */}
            <div className="pt-6 border-t border-black/10 flex flex-col sm:flex-row items-center justify-between gap-4 bg-[#EFECE4] p-4 rounded-xl">
              <div className="text-center sm:text-left">
                <span className="text-xs font-bold text-black block">
                  Need Help With Your Dispatch?
                </span>
                <span className="text-[11px] text-black/70 font-sans">
                  Change address, delay delivery, or ask questions on WhatsApp.
                </span>
              </div>

              <div className="flex items-center gap-3 flex-wrap justify-center">
                <a
                  href={`https://wa.me/919876543210?text=Hi%20Street%2011,%20inquiring%20about%20my%20order%20%23${currentOrder.orderId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-white border-2 border-black text-black hover:bg-black hover:text-[#FAF9F6] font-black uppercase text-xs rounded tracking-wider transition-all font-mono"
                >
                  WhatsApp Dispatch Desk
                </a>

                <Link
                  href="/returns"
                  className="px-4 py-2 bg-white text-black hover:bg-black/5 font-mono text-xs rounded border border-black/20 transition-all"
                >
                  Size Exchange
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =========================================================
          TRACKING FAQS
      ========================================================= */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto border-t border-black/15">
        <h3 className="font-bebas text-3xl sm:text-4xl uppercase tracking-wide text-black mb-6 text-center">
          Frequently Asked Questions
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              q: "How long does custom sublimation take?",
              a: "Custom player name and number jerseys require 24-48 hours for thermal gaseous dye infusion and quality inspection prior to air courier handover.",
            },
            {
              q: "Which courier partners do you use?",
              a: "We ship all vault orders through BlueDart Express Air and Delhivery Priority with end-to-end SMS tracking.",
            },
            {
              q: "Can I change my delivery address?",
              a: "Yes! If your package has not left the central hub (Stage 1 or 2), message our WhatsApp Dispatch Desk with your Order ID to update the address.",
            },
            {
              q: "What if the jersey doesn't fit when delivered?",
              a: "No stress. We have a 7-day hassle-free size exchange policy. Visit our Return & Exchange page for instant reverse pickup.",
            },
          ].map((faq, idx) => (
            <div
              key={idx}
              className="p-5 rounded-xl border border-black/10 bg-white space-y-2 shadow-xs"
            >
              <h4 className="text-xs sm:text-sm font-bold uppercase text-black">
                {faq.q}
              </h4>
              <p className="text-xs text-black/70 font-sans leading-relaxed">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
