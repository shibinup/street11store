"use client";

import React, { useState } from "react";
import {
  CheckIcon,
  RefreshIcon,
  ShieldIcon,
  TruckIcon,
  ArrowIcon,
} from "@/app/components/icons";

export default function ReturnsPage() {
  // Wizard state
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [orderId, setOrderId] = useState("ST11-9482");
  const [phone, setPhone] = useState("+91 98765 43210");
  const [requestType, setRequestType] = useState<"exchange" | "refund">(
    "exchange"
  );
  const [selectedReason, setSelectedReason] = useState("Size too small / tight");
  const [desiredSize, setDesiredSize] = useState("XL");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rmaNumber, setRmaNumber] = useState("");

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId) return;
    setStep(2);
  };

  const handleSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setRmaNumber(`RMA-ST11-${Math.floor(10000 + Math.random() * 90000)}`);
      setStep(3);
    }, 600);
  };

  const resetForm = () => {
    setStep(1);
    setRmaNumber("");
    setNotes("");
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-black">
      {/* =========================================================
          HERO SECTION
      ========================================================= */}
      <section className="relative pt-12 pb-14 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EFECE4] border border-black/15 text-black text-xs font-mono uppercase tracking-widest">
            <span className="w-2 h-2 rounded-full bg-black animate-pulse" />
            7-Day Baller Guarantee // Zero Fuss
          </div>

          <h1 className="font-bebas text-4xl sm:text-6xl md:text-7xl uppercase tracking-wide text-black leading-none">
            Return &amp; Size Exchange
          </h1>

          <p className="text-xs sm:text-sm text-black/75 font-sans">
            Wrong fit? Prefer an oversized terrace look or need a tighter match
            cut? Submit your self-service exchange request below in under 60
            seconds.
          </p>
        </div>

        {/* 3 Core Guarantees */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl mx-auto mt-10">
          {[
            {
              icon: <TruckIcon className="w-5 h-5 text-black" />,
              title: "Free Reverse Pickup",
              desc: "Our courier collects the kit directly from your doorstep with zero pickup charges.",
            },
            {
              icon: <RefreshIcon className="w-5 h-5 text-black" />,
              title: "Instant Size Swap",
              desc: "Need S, M, L, XL or 2XL? We dispatch the replacement kit as soon as pickup is verified.",
            },
            {
              icon: <ShieldIcon className="w-5 h-5 text-black" />,
              title: "100% Transparent",
              desc: "Full store credit or original source refund with no hidden deductions.",
            },
          ].map((item, idx) => (
            <div
              key={idx}
              className="p-5 rounded-xl border border-black/10 bg-white space-y-2.5 shadow-xs"
            >
              <div className="w-9 h-9 rounded-lg bg-[#EFECE4] border border-black/15 flex items-center justify-center">
                {item.icon}
              </div>
              <h3 className="font-bebas text-xl uppercase tracking-wide text-black">
                {item.title}
              </h3>
              <p className="text-xs text-black/70 font-sans leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* =========================================================
          INTERACTIVE RETURN & EXCHANGE WIZARD
      ========================================================= */}
      <section className="py-6 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto">
        <div className="rounded-2xl border border-black/15 bg-white p-6 sm:p-10 shadow-editorial">
          {/* STEP 1: ORDER LOOKUP */}
          {step === 1 && (
            <form onSubmit={handleLookup} className="space-y-6">
              <div className="border-b border-black/10 pb-4">
                <span className="text-xs font-mono uppercase tracking-widest text-black/65 block mb-1">
                  Step 1 of 2
                </span>
                <h3 className="font-bebas text-3xl uppercase tracking-wide text-black">
                  Find Your Order
                </h3>
                <p className="text-xs text-black/70 mt-1">
                  Enter the Order ID from your dispatch SMS/Email to initiate a
                  swap or return.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-mono uppercase text-black/75 mb-1.5 font-bold">
                    Order ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value)}
                    placeholder="e.g. ST11-9482"
                    className="w-full bg-[#FAF9F6] border border-black/20 rounded-lg px-3.5 py-2.5 text-sm font-mono text-black placeholder:text-black/40 focus:outline-none focus:border-black uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-black/75 mb-1.5 font-bold">
                    Registered Mobile / Email *
                  </label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full bg-[#FAF9F6] border border-black/20 rounded-lg px-3.5 py-2.5 text-sm font-mono text-black placeholder:text-black/40 focus:outline-none focus:border-black"
                  />
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs font-mono text-black/55">
                  Demo order ID pre-filled for testing
                </span>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#FAF9F6] border-2 border-black hover:bg-black text-black hover:text-[#FAF9F6] font-black uppercase text-xs tracking-wider rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Continue</span>
                  <ArrowIcon />
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: REASON & PREFERENCES */}
          {step === 2 && (
            <form onSubmit={handleSubmitRequest} className="space-y-6">
              <div className="flex items-center justify-between border-b border-black/10 pb-4">
                <div>
                  <span className="text-xs font-mono uppercase tracking-widest text-black/65 block mb-1">
                    Step 2 of 2 // Order #{orderId}
                  </span>
                  <h3 className="font-bebas text-3xl uppercase tracking-wide text-black">
                    Select Swap or Return
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-mono text-black/60 hover:text-black underline cursor-pointer"
                >
                  Change Order
                </button>
              </div>

              {/* REQUEST TYPE TOGGLE */}
              <div>
                <label className="block text-xs font-mono uppercase text-black/75 mb-2 font-bold">
                  What would you like to do?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRequestType("exchange")}
                    className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                      requestType === "exchange"
                        ? "border-black bg-[#EFECE4] text-black shadow-xs"
                        : "border-black/15 bg-[#FAF9F6] text-black/70 hover:text-black hover:border-black/40"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold uppercase text-black">
                        Size Exchange
                      </span>
                      <span className="text-[10px] font-mono uppercase bg-white text-black border border-black/20 px-1.5 py-0.5 rounded font-bold">
                        FASTEST
                      </span>
                    </div>
                    <p className="text-xs text-black/70 mt-1 font-sans">
                      Swap for another size with free doorstep collection.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRequestType("refund")}
                    className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                      requestType === "refund"
                        ? "border-black bg-[#EFECE4] text-black shadow-xs"
                        : "border-black/15 bg-[#FAF9F6] text-black/70 hover:text-black hover:border-black/40"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold uppercase text-black">
                        Store Credit / Refund
                      </span>
                    </div>
                    <p className="text-xs text-black/70 mt-1 font-sans">
                      Return kit for 100% store credit or bank account refund.
                    </p>
                  </button>
                </div>
              </div>

              {/* REASON SELECT */}
              <div>
                <label className="block text-xs font-mono uppercase text-black/75 mb-1.5 font-bold">
                  Reason for Request *
                </label>
                <select
                  value={selectedReason}
                  onChange={(e) => setSelectedReason(e.target.value)}
                  className="w-full bg-[#FAF9F6] border border-black/20 rounded-lg px-3.5 py-2.5 text-sm font-sans text-black focus:outline-none focus:border-black cursor-pointer"
                >
                  <option value="Size too small / tight">
                    Size too small / tight (Need larger size)
                  </option>
                  <option value="Size too large / loose">
                    Size too large / loose (Need smaller size)
                  </option>
                  <option value="Received wrong item">
                    Received different jersey / sleeve style
                  </option>
                  <option value="Print or embroidery defect">
                    Defective stitching or sublimation print
                  </option>
                  <option value="Color not as expected">
                    Color or aesthetic not as expected
                  </option>
                </select>
              </div>

              {/* NEW SIZE SELECTION (FOR EXCHANGES) */}
              {requestType === "exchange" && (
                <div>
                  <label className="block text-xs font-mono uppercase text-black/75 mb-2 font-bold">
                    Select Replacement Size *
                  </label>
                  <div className="grid grid-cols-5 gap-2">
                    {["S", "M", "L", "XL", "2XL"].map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setDesiredSize(sz)}
                        className={`py-2.5 rounded-lg border font-mono font-bold text-sm uppercase transition-all cursor-pointer ${
                          desiredSize === sz
                            ? "bg-black text-[#FAF9F6] border-black shadow-xs"
                            : "bg-[#FAF9F6] text-black border-black/20 hover:border-black"
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* ADDITIONAL NOTES */}
              <div>
                <label className="block text-xs font-mono uppercase text-black/75 mb-1.5 font-bold">
                  Additional Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Please pick up after 2 PM or any special instructions for the courier..."
                  className="w-full bg-[#FAF9F6] border border-black/20 rounded-lg px-3.5 py-2.5 text-xs font-sans text-black placeholder:text-black/40 focus:outline-none focus:border-black"
                />
              </div>

              {/* SUBMIT BUTTON */}
              <div className="pt-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-mono text-black/65 hover:text-black cursor-pointer"
                >
                  ← Back
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 bg-[#FAF9F6] border-2 border-black hover:bg-black text-black hover:text-[#FAF9F6] font-black uppercase text-xs tracking-wider rounded-lg transition-all flex items-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
                      <span>Generating Ticket...</span>
                    </>
                  ) : (
                    <>
                      <span>
                        Submit {requestType === "exchange" ? "Exchange" : "Return"}
                      </span>
                      <ArrowIcon />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: SUCCESS & CONFIRMATION */}
          {step === 3 && (
            <div className="space-y-6 text-center">
              <div className="w-16 h-16 rounded-full bg-[#EFECE4] text-black flex items-center justify-center mx-auto border-2 border-black">
                <CheckIcon className="w-8 h-8" />
              </div>

              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-[#EFECE4] border border-black/15 text-black font-mono text-xs uppercase tracking-wider mb-2">
                  Request Confirmed
                </div>
                <h3 className="font-bebas text-3xl sm:text-4xl uppercase tracking-wide text-black">
                  {requestType === "exchange"
                    ? "Size Exchange Registered!"
                    : "Return Request Authorized!"}
                </h3>
                <p className="text-xs sm:text-sm text-black/75 font-mono mt-1">
                  Ticket Reference:{" "}
                  <span className="text-black font-bold">{rmaNumber}</span>
                </p>
              </div>

              {/* Instruction Box */}
              <div className="bg-[#EFECE4] p-5 rounded-xl border border-black/15 text-left space-y-3">
                <h4 className="text-xs font-mono uppercase tracking-widest text-black font-bold">
                  Next Steps:
                </h4>
                <ul className="space-y-2 text-xs text-black/80 font-sans">
                  <li className="flex items-start gap-2">
                    <span className="text-black font-bold">1.</span>
                    <span>
                      Our courier will arrive at your address within 24-48 hours
                      for reverse pickup.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-black font-bold">2.</span>
                    <span>
                      Please keep the jersey unworn with original tags attached
                      in its Street 11 vault polybag.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-black font-bold">3.</span>
                    <span>
                      {requestType === "exchange"
                        ? `Replacement size (${desiredSize}) will be dispatched immediately once pickup is verified.`
                        : "Refund will be credited to your original payment method within 3-5 business days."}
                    </span>
                  </li>
                </ul>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <a
                  href={`https://wa.me/919876543210?text=Hi%20Street%2011,%20here%20is%20my%20exchange%20ticket%20${rmaNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto px-6 py-2.5 bg-[#FAF9F6] border-2 border-black text-black hover:bg-black hover:text-[#FAF9F6] font-black uppercase text-xs rounded-lg tracking-wider transition-all font-mono"
                >
                  Notify On WhatsApp
                </a>

                <button
                  type="button"
                  onClick={resetForm}
                  className="w-full sm:w-auto px-6 py-2.5 bg-[#EFECE4] text-black hover:bg-black/10 font-mono text-xs rounded-lg border border-black/15 transition-all cursor-pointer"
                >
                  Submit Another Request
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* =========================================================
          POLICY MATRIX & ELIGIBILITY
      ========================================================= */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto border-t border-black/15">
        <h3 className="font-bebas text-3xl sm:text-4xl uppercase tracking-wide text-black mb-6 text-center">
          Return Eligibility Checklist
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-xl border border-black/15 bg-white space-y-3 shadow-xs">
            <h4 className="text-sm font-bold uppercase text-black flex items-center gap-2">
              <CheckIcon className="w-4 h-4 text-emerald-700" />
              Eligible for Return / Exchange
            </h4>
            <ul className="space-y-2 text-xs text-black/75 font-sans">
              <li>• Unworn, unwashed jerseys with original tags attached</li>
              <li>• Within 7 days of package delivery date</li>
              <li>• Incorrect sizing or fit adjustments</li>
              <li>• Manufacturing defects in stitching or sublimation</li>
              <li>• Vault accessories in original sealed condition</li>
            </ul>
          </div>

          <div className="p-6 rounded-xl border border-black/15 bg-white space-y-3 shadow-xs">
            <h4 className="text-sm font-bold uppercase text-black flex items-center gap-2">
              <svg
                className="w-4 h-4 text-red-600"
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
              Non-Eligible Items
            </h4>
            <ul className="space-y-2 text-xs text-black/75 font-sans">
              <li>• Kits washed, worn outdoors or with detached tags</li>
              <li>• Requests submitted beyond the 7-day window</li>
              <li>• Physical tear caused by field play or sharp objects</li>
              <li>• Free promotional gifts or mystery box drops</li>
            </ul>
          </div>
        </div>
      </section>

      {/* =========================================================
          FAQS ACCORDION
      ========================================================= */}
      <section className="py-12 pb-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto border-t border-black/15">
        <h3 className="font-bebas text-3xl sm:text-4xl uppercase tracking-wide text-black mb-6 text-center">
          Returns &amp; Exchanges FAQ
        </h3>

        <div className="space-y-3">
          {[
            {
              q: "Are custom player name/number jerseys exchangeable for size?",
              a: "Yes! If you ordered a custom player kit (e.g. CR7 #7 or your personal surname) and the size doesn't fit, we will remake your custom kit in the requested size with zero penalty.",
            },
            {
              q: "Do I have to pay for the reverse pickup courier?",
              a: "No! All size exchanges include 100% complimentary reverse pickup from your home address anywhere in India.",
            },
            {
              q: "How fast do I receive my replacement jersey?",
              a: "Once our courier picks up the kit, the replacement is dispatched within 24-48 hours via express air delivery.",
            },
            {
              q: "Can I exchange for a different jersey design instead of size?",
              a: "Yes, you can request an exchange for another kit of equal value by noting it in the request or messaging our WhatsApp desk.",
            },
          ].map((item, idx) => (
            <div
              key={idx}
              className="p-5 rounded-xl border border-black/10 bg-white space-y-1.5 shadow-xs"
            >
              <h4 className="text-xs sm:text-sm font-bold uppercase text-black">
                {item.q}
              </h4>
              <p className="text-xs text-black/70 font-sans leading-relaxed">
                {item.a}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
