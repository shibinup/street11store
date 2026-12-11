
import type { Metadata } from "next";
import Link from "next/link";
import {
  ShieldIcon,
  RefreshIcon,
  CheckIcon,
} from "@/app/components/icons";

export const metadata: Metadata = {
  title: "Refund, Return & Cancellation Policy | Street 11 Store",
  description:
    "Read Street 11 Store's refund, return, replacement, and order cancellation policy including the 24-hour unboxing video claim process and 5–7 working day refund timeline.",
};

const WHATSAPP_NUMBER = "919746642994";

const claims = [
  {
    number: "01",
    title: "Unboxing video is mandatory",
    description:
      "A complete unboxing video is compulsory to claim any issue related to damaged products, missing items, or defects.",
  },
  {
    number: "02",
    title: "Show the sealed package",
    description:
      "The video must clearly show the original sealed package before opening, including the seal-cutting process.",
  },
  {
    number: "03",
    title: "Show the complete product",
    description:
      "Continue recording without interruption until the product is fully removed and its condition is clearly displayed.",
  },
  {
    number: "04",
    title: "Report within 24 hours",
    description:
      "All replacement and return claims must be reported within 24 hours of receiving the product.",
  },
];

const eligibleItems = [
  "Damaged products received",
  "Wrong product delivered",
  "Missing items in the package",
  "Manufacturing defects",
];

const notEligibleItems = [
  "Size-related issues or incorrect size selection",
  "Claims without a complete unboxing video",
  "Claims submitted after 24 hours of delivery",
  "Issues without valid proof of damage or defect",
];

export default function ReturnsPage() {
  const whatsappMessage = encodeURIComponent(
    "Hello Street 11 Store, I would like to contact you regarding a return/exchange claim."
  );

  return (
    <main className="min-h-screen bg-[#F7F5F0] text-black">

      {/* HERO SECTION */}
      <section className="relative overflow-hidden px-4 sm:px-6 lg:px-8 pt-14 sm:pt-20 pb-12 sm:pb-16">
        <div className="max-w-7xl mx-auto">

          <div className="max-w-3xl mx-auto text-center space-y-5">

            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#EFECE4] border border-black/10">
              <ShieldIcon className="w-4 h-4 text-black" />
              <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.2em]">
                Street 11 Store // Customer Policy
              </span>
            </div>

            <h1 className="font-bebas text-5xl sm:text-6xl md:text-7xl lg:text-8xl uppercase tracking-wide leading-[0.95]">
              Return <span className="text-black/35">&</span> Exchange
            </h1>

            <p className="max-w-2xl mx-auto text-sm sm:text-base text-black/65 font-sans leading-relaxed px-2">
              Your satisfaction matters to us. Please read our return and
              exchange policy carefully before making a purchase.
            </p>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-black/10 rounded-full text-[10px] sm:text-xs font-mono uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-black" />
                24-Hour Claim Window
              </span>

              <span className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-black/10 rounded-full text-[10px] sm:text-xs font-mono uppercase tracking-wider">
                <ShieldIcon className="w-3.5 h-3.5" />
                Video Proof Required
              </span>
            </div>

          </div>
        </div>
      </section>

      {/* MAIN POLICY */}
      <section className="px-4 sm:px-6 lg:px-8 pb-12">
        <div className="max-w-5xl mx-auto">

          <div className="bg-white border border-black/10 rounded-2xl p-6 sm:p-9 md:p-11 shadow-sm">

            <div className="flex items-start gap-4">

              <div className="shrink-0 w-11 h-11 sm:w-14 sm:h-14 rounded-xl bg-[#EFECE4] flex items-center justify-center">
                <RefreshIcon className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>

              <div className="flex-1 space-y-3">

                <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.2em] text-black/45">
                  Our Policy
                </span>

                <h2 className="font-bebas text-2xl sm:text-3xl md:text-4xl uppercase tracking-wide">
                  When can you return or exchange?
                </h2>

                <p className="text-sm sm:text-base text-black/70 font-sans leading-relaxed">
                  We accept returns or exchanges only in cases of{" "}
                  <strong className="text-black">
                    damaged or wrong products.
                  </strong>
                </p>

                <div className="mt-4 p-4 sm:p-5 rounded-xl bg-[#F7F5F0] border border-black/10">

                  <div className="flex items-start gap-3">
                    <span className="text-lg font-bold leading-none">!</span>

                    <div>
                      <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wide mb-1">
                        Important: Size-related issues
                      </h3>

                      <p className="text-xs sm:text-sm text-black/65 font-sans leading-relaxed">
                        We do not offer exchanges for size issues. Please
                        check the size chart carefully before purchasing
                        to ensure you select the correct size.
                      </p>
                    </div>
                  </div>

                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* CLAIM REQUIREMENTS */}
      <section className="px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="max-w-5xl mx-auto">

          <div className="mb-8 sm:mb-10">

            <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.2em] text-black/45">
              Before submitting a claim
            </span>

            <h2 className="font-bebas text-4xl sm:text-5xl md:text-6xl uppercase tracking-wide mt-2">
              Claim Requirements
            </h2>

            <p className="text-xs sm:text-sm text-black/60 font-sans mt-2 max-w-xl leading-relaxed">
              To ensure your claim can be properly reviewed, all the
              following requirements must be fulfilled.
            </p>

          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            {claims.map((claim) => (
              <div
                key={claim.number}
                className="group bg-white border border-black/10 rounded-xl p-5 sm:p-6 hover:border-black/30 transition-colors"
              >
                <div className="flex items-start gap-4">

                  <span className="font-bebas text-3xl sm:text-4xl text-black group-hover:text-black transition-colors">
                    {claim.number}
                  </span>

                  <div className="flex-1 space-y-2">

                    <h3 className="font-bebas text-xl sm:text-2xl uppercase tracking-wide">
                      {claim.title}
                    </h3>

                    <p className="text-xs sm:text-sm font-sans text-black/60 leading-relaxed">
                      {claim.description}
                    </p>

                  </div>
                </div>
              </div>
            ))}

          </div>
        </div>
      </section>

      {/* UNBOXING VIDEO NOTICE */}
      <section className="px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="max-w-5xl mx-auto">

          <div className="relative overflow-hidden bg-black text-[#F7F5F0] rounded-2xl p-6 sm:p-9 md:p-12">

            <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full border border-white/10 pointer-events-none" />
            <div className="absolute -right-3 -top-3 w-32 h-32 rounded-full border border-white/10 pointer-events-none" />

            <div className="relative z-10">

              <div className="flex items-center gap-2 mb-5">

                <ShieldIcon className="w-5 h-5 text-white/80" />

                <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.2em] text-white/55">
                  Mandatory Verification
                </span>

              </div>

              <h2 className="font-bebas text-3xl sm:text-4xl md:text-5xl uppercase tracking-wide leading-tight max-w-2xl">
                No unboxing video.
                <span className="text-white/40"> No claim acceptance.</span>
              </h2>

              <p className="text-xs sm:text-sm text-white/65 font-sans leading-relaxed max-w-2xl mt-4">
                A complete and continuous unboxing video is mandatory
                for all claims involving damage, missing items, or
                product defects. Claims without valid video proof
                will not be accepted.
              </p>

              {/* VIDEO STEPS */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-8">

                {[
                  {
                    number: "01",
                    title: "Show the sealed package",
                    desc: "Record the unopened package and its original seal.",
                  },
                  {
                    number: "02",
                    title: "Record seal cutting",
                    desc: "Keep recording while opening the package.",
                  },
                  {
                    number: "03",
                    title: "Display the product",
                    desc: "Show the entire product and its condition clearly.",
                  },
                ].map((item) => (
                  <div
                    key={item.number}
                    className="border border-white/15 rounded-xl p-4 sm:p-5 bg-white/[0.04]"
                  >
                    <span className="font-bebas text-3xl text-white/30">
                      {item.number}
                    </span>

                    <h3 className="font-bebas text-lg sm:text-xl uppercase tracking-wide mt-2">
                      {item.title}
                    </h3>

                    <p className="text-[11px] sm:text-xs text-white/55 leading-relaxed mt-2 font-sans">
                      {item.desc}
                    </p>
                  </div>
                ))}

              </div>

              <div className="mt-6 pt-5 border-t border-white/15">
                <p className="text-xs sm:text-sm text-white/75 font-sans leading-relaxed">
                  <strong className="text-white">
                    Important:
                  </strong>{" "}
                  The video must be complete and continuous, from
                  showing the sealed package and cutting the seal
                  to fully displaying the product. Do not interrupt
                  or edit the recording.
                </p>
              </div>

            </div>
          </div>
        </div>
      </section>

      {/* ELIGIBILITY */}
      <section className="px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="max-w-5xl mx-auto">

          <div className="text-center mb-9">

            <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.2em] text-black/45">
              Know before you claim
            </span>

            <h2 className="font-bebas text-4xl sm:text-5xl md:text-6xl uppercase tracking-wide mt-2">
              Claim Eligibility
            </h2>

          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

            {/* ELIGIBLE */}
            <div className="bg-white border border-black/10 rounded-xl p-6 sm:p-7">

              <div className="flex items-center gap-3 mb-6">

                <div className="w-9 h-9 rounded-lg bg-[#EFECE4] flex items-center justify-center">
                  <CheckIcon className="w-5 h-5" />
                </div>

                <h3 className="font-bebas text-2xl uppercase tracking-wide">
                  Accepted Claims
                </h3>

              </div>

              <ul className="space-y-4">

                {eligibleItems.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 text-xs sm:text-sm text-black/70 font-sans"
                  >
                    <CheckIcon className="w-4 h-4 shrink-0 mt-0.5 text-black" />
                    <span>{item}</span>
                  </li>
                ))}

              </ul>
            </div>

            {/* NOT ELIGIBLE */}
            <div className="bg-white border border-black/10 rounded-xl p-6 sm:p-7">

              <div className="flex items-center gap-3 mb-6">

                <div className="w-9 h-9 rounded-lg bg-[#EFECE4] flex items-center justify-center">
                  <span className="font-bold text-lg">!</span>
                </div>

                <h3 className="font-bebas text-2xl uppercase tracking-wide">
                  Not Accepted
                </h3>

              </div>

              <ul className="space-y-4">

                {notEligibleItems.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 text-xs sm:text-sm text-black/70 font-sans"
                  >
                    <span className="w-4 h-4 shrink-0 mt-0.5 flex items-center justify-center font-bold">
                      ×
                    </span>
                    <span>{item}</span>
                  </li>
                ))}

              </ul>
            </div>

          </div>
        </div>
      </section>

      {/* 24 HOUR DEADLINE */}
      <section className="px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="max-w-5xl mx-auto">

          <div className="bg-[#EFECE4] border border-black/10 rounded-2xl p-6 sm:p-9 text-center">

            <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.2em] text-black/50">
              Strict Claim Deadline
            </span>

            <h2 className="font-bebas text-6xl sm:text-7xl md:text-8xl uppercase leading-none mt-3">
              24 HOURS
            </h2>

            <p className="text-xs sm:text-sm font-sans text-black/65 max-w-xl mx-auto mt-4 leading-relaxed">
              Replacements and returns are accepted only when
              the claim is reported within 24 hours of receiving
              the product. Please inspect your package immediately
              upon delivery.
            </p>

          </div>
        </div>
      </section>

      {/* REFUND & CANCELLATION POLICY */}
      <section className="px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-5">
          <article className="bg-white border border-black/10 rounded-2xl p-6 sm:p-8 space-y-3">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-black/50">
              05 / REFUNDS
            </span>
            <h2 className="font-bebas text-3xl sm:text-4xl uppercase tracking-wide text-black">
              Refund Processing &amp; Timeline
            </h2>
            <div className="w-8 h-0.5 bg-black" />
            <p className="text-xs sm:text-sm text-black/70 font-sans leading-relaxed">
              When a verified claim (damaged, wrong, missing item, or
              manufacturing defect supported by a continuous unboxing video) or
              an approved pre-dispatch cancellation qualifies for a refund
              instead of replacement, the refund is initiated within{" "}
              <strong className="text-black">2 working days</strong> of claim
              approval and credited to your{" "}
              <strong className="text-black">
                original Razorpay payment method
              </strong>{" "}
              (UPI, Card, Netbanking, or Wallet) within{" "}
              <strong className="text-black">5–7 working days</strong>, subject
              to your bank or payment provider&apos;s settlement cycle.
            </p>
          </article>

          <article className="bg-white border border-black/10 rounded-2xl p-6 sm:p-8 space-y-3">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-black/50">
              06 / CANCELLATIONS
            </span>
            <h2 className="font-bebas text-3xl sm:text-4xl uppercase tracking-wide text-black">
              Order Cancellation Policy
            </h2>
            <div className="w-8 h-0.5 bg-black" />
            <p className="text-xs sm:text-sm text-black/70 font-sans leading-relaxed">
              You may request an order cancellation only{" "}
              <strong className="text-black">
                before production, customization, or dispatch begins
              </strong>{" "}
              by contacting us immediately on WhatsApp (+91 9746642994) or
              emailing{" "}
              <a
                href="mailto:street11storemlp@gmail.com"
                className="underline font-semibold text-black"
              >
                street11storemlp@gmail.com
              </a>{" "}
              with your Order ID. Once a custom embroidered/sublimated kit
              enters production or a parcel is handed over to our courier
              partner, the order cannot be cancelled.
            </p>
          </article>
        </div>
      </section>

      {/* WHATSAPP CONTACT */}
      <section className="px-4 sm:px-6 lg:px-8 pt-10 pb-20">
        <div className="max-w-5xl mx-auto">

          <div className="bg-white border border-black/10 rounded-2xl p-7 sm:p-10 md:p-12 text-center">

            <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.2em] text-black/45">
              Need Assistance?
            </span>

            <h2 className="font-bebas text-4xl sm:text-5xl md:text-6xl uppercase tracking-wide mt-3">
              We&apos;re Here To Help.
            </h2>

            <p className="text-xs sm:text-sm text-black/60 font-sans max-w-lg mx-auto mt-3 leading-relaxed">
              For damaged or incorrect products, contact our team
              through WhatsApp within 24 hours of receiving your order.
              Make sure you have your unboxing video ready.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 mt-7">
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}?text=${whatsappMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-3 w-full sm:w-auto px-7 sm:px-9 py-4 bg-black text-white rounded-lg hover:bg-black/80 transition-all duration-300 group"
              >

                <svg
                  className="w-5 h-5"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M20.52 3.48A11.78 11.78 0 0 0 12.13 0C5.53 0 .16 5.36.16 11.96c0 2.11.55 4.17 1.59 5.99L.06 24l6.2-1.63a11.97 11.97 0 0 0 5.87 1.49h.01c6.6 0 11.96-5.36 11.96-11.96a11.88 11.88 0 0 0-3.58-8.42ZM12.14 21.83a9.91 9.91 0 0 1-5.05-1.38l-.36-.21-3.68.97.98-3.59-.24-.37a9.83 9.83 0 0 1-1.51-5.29c0-5.47 4.45-9.92 9.93-9.92a9.86 9.86 0 0 1 7.02 2.91 9.86 9.86 0 0 1 2.9 7.02c0 5.48-4.45 9.93-9.93 9.93Zm5.45-7.43c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.47-.88-.78-1.48-1.74-1.66-2.04-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.49 0 1.47 1.07 2.89 1.22 3.09.15.2 2.1 3.2 5.09 4.49.71.31 1.26.5 1.69.64.71.23 1.36.2 1.87.12.57-.08 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.13-.27-.2-.57-.35Z" />
                </svg>

                <span className="text-xs sm:text-sm font-bold uppercase tracking-widest">
                  Contact Us On WhatsApp
                </span>

                <span className="font-mono text-xs text-white/60">
                  ↗
                </span>

              </a>

              <Link
                href="/contact-us"
                className="inline-flex items-center justify-center w-full sm:w-auto px-7 py-4 bg-[#F7F5F0] border border-black/20 text-black rounded-lg text-xs sm:text-sm font-mono uppercase tracking-widest hover:border-black transition-all"
              >
                Contact Support
              </Link>
            </div>

            <p className="font-mono text-sm sm:text-base font-bold tracking-widest mt-5">
              9746642994
            </p>

          </div>
        </div>
      </section>

    </main>
  );
}
