import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";

export const metadata: Metadata = {
  title: "About Us | Street 11 Store",
  description:
    "Learn about Street 11 Store — India's football custom vault for matchday kits, custom embroidery & sublimation jerseys, retro drops, and pan-India delivery.",
};

const STORE_DETAILS = {
  name: "Street 11 Store",
  tagline: "The Football Custom Vault",
  whatsappDigits: "919746642994",
  phoneDisplay: "+91 9746642994",
  email: "street11storemlp@gmail.com",
  address: "Street11 Store, KTMNA, Kavungal, Up Hill PO, MPM - 676505",
};

const PILLARS = [
  {
    number: "01",
    label: "Matchday Kits",
    title: "Curated Football Drops",
    description:
      "From iconic player celebration editions and retro classics to five-sleeve, full-sleeve, and half-sleeve silhouettes built for pitch and street.",
  },
  {
    number: "02",
    label: "Custom Vault",
    title: "Embroidery & Sublimation",
    description:
      "Precision archival embroidery and crisp breathable sublimation printing crafted to hold detail wash after wash without fading or peeling.",
  },
  {
    number: "03",
    label: "Pan-India Dispatch",
    title: "6 Working Days Delivery",
    description:
      "Every order is quality-checked before dispatch and delivered across India within 6 working days, with live tracking updates sent via WhatsApp.",
  },
  {
    number: "04",
    label: "Verified Checkout",
    title: "Transparent Policies",
    description:
      "Secure INR payments powered by Razorpay, clear size guidance, and a dedicated 24-hour unboxing-verified replacement policy for damaged or wrong items.",
  },
];

export default function AboutUsPage() {
  return (
    <main className="min-h-screen bg-[#F7F5F0] text-black">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden px-4 sm:px-6 lg:px-8 pt-16 sm:pt-24 pb-16 sm:pb-20">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#EFECE4] border border-black/15 text-xs font-mono uppercase tracking-widest mb-7 text-black">
            <span className="w-2 h-2 rounded-full bg-black animate-pulse" />
            STREET 11 STORE // OUR STORY
          </div>

          <h1 className="font-bebas text-6xl sm:text-7xl md:text-8xl lg:text-9xl uppercase tracking-wide leading-none text-black">
            About
            <span className="block text-black/50">Us.</span>
          </h1>

          <p className="max-w-2xl mx-auto mt-6 text-sm sm:text-base md:text-lg text-black/70 leading-relaxed font-sans">
            Street 11 Store is an independent football apparel and custom kit
            destination built for players, supporters, and collectors across
            India.
          </p>

          <div className="flex items-center justify-center gap-3 mt-8">
            <span className="w-8 h-px bg-black/30" />
            <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.3em] text-black/55">
              {STORE_DETAILS.tagline}
            </span>
            <span className="w-8 h-px bg-black/30" />
          </div>
        </div>
      </section>

      {/* BRAND MANIFESTO & STATS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* MAIN STORY CARD */}
          <div className="lg:col-span-7 rounded-2xl bg-[#EFECE4] border border-black/15 p-6 sm:p-10 md:p-12 relative overflow-hidden group">
            <div className="absolute -right-12 -top-12 w-52 h-52 rounded-full border border-black/5 group-hover:scale-125 transition-transform duration-700 pointer-events-none" />

            <div className="relative z-10">
              <Image
                src="/logo2.png"
                alt="Street 11 Store"
                width={140}
                height={70}
                className="h-11 sm:h-12 w-auto object-contain mb-8"
              />

              <span className="text-xs font-mono uppercase tracking-[0.2em] text-black/55">
                Who We Are
              </span>

              <h2 className="font-bebas text-4xl sm:text-5xl md:text-6xl uppercase mt-3 leading-tight text-black">
                Built For Matchday.
                <br />
                Crafted For The Street.
              </h2>

              <p className="text-sm sm:text-base text-black/75 leading-relaxed max-w-xl mt-5 font-sans">
                Born in Kerala with a love for global football culture, Street 11
                Store curates official-grade matchday jerseys, iconic retro
                silhouettes, custom embroidered pieces, and full-sublimation kits
                designed to stand out on and off the pitch.
              </p>

              <p className="text-sm sm:text-base text-black/70 leading-relaxed max-w-xl mt-4 font-sans">
                Whether you are gearing up for a five-a-side tournament,
                collecting a classic crest, or ordering a custom-finished kit,
                we focus on reliable fabric quality, clean finishing, and direct
                WhatsApp support from checkout to doorstep delivery.
              </p>

              <div className="flex flex-wrap items-center gap-3 mt-8">
                <Link
                  href="/shop"
                  className="inline-flex items-center justify-center gap-3 px-7 py-4 bg-black text-[#F7F5F0] rounded-lg font-mono text-xs sm:text-sm uppercase tracking-widest hover:bg-black/80 transition-all duration-300 hover:-translate-y-0.5"
                >
                  Explore The Vault
                  <span className="text-base">↗</span>
                </Link>

                <Link
                  href="/contact-us"
                  className="inline-flex items-center justify-center gap-3 px-7 py-4 bg-white border border-black/20 text-black rounded-lg font-mono text-xs sm:text-sm uppercase tracking-widest hover:border-black transition-all duration-300"
                >
                  Contact Support
                </Link>
              </div>

              <div className="mt-10 pt-6 border-t border-black/15 flex flex-wrap items-center justify-between gap-3">
                <span className="text-[10px] font-mono uppercase tracking-widest text-black/55">
                  STREET 11 STORE // KERALA, INDIA
                </span>
                <span className="text-xs font-mono font-bold text-black">
                  PAN-INDIA SHIPPING
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT SIDE HIGHLIGHTS */}
          <div className="lg:col-span-5 grid grid-cols-1 gap-6">
            <div className="rounded-2xl bg-white border border-black/10 p-6 sm:p-8 hover:border-black/40 transition-all duration-300 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-6">
                <span className="px-3 py-1 rounded-full bg-[#EFECE4] text-[10px] font-mono uppercase tracking-widest text-black">
                  Craftsmanship
                </span>
                <span className="text-[10px] font-mono uppercase tracking-widest text-black/45">
                  01 / SPECIALTY
                </span>
              </div>

              <div>
                <h3 className="font-bebas text-3xl sm:text-4xl uppercase text-black">
                  Five, Full &amp; Half Sleeves
                </h3>
                <p className="text-xs sm:text-sm text-black/65 mt-3 leading-relaxed font-sans">
                  Every drop is stocked across signature sleeve cuts and sizes
                  (S to 2XL) with breathable matchday fabrics, sharp collar
                  detailing, and custom embroidery or sublimation options.
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-black/10 p-6 sm:p-8 hover:border-black/40 transition-all duration-300 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-6">
                <span className="px-3 py-1 rounded-full bg-[#EFECE4] text-[10px] font-mono uppercase tracking-widest text-black">
                  Customer Promise
                </span>
                <span className="text-[10px] font-mono uppercase tracking-widest text-black/45">
                  02 / DISPATCH
                </span>
              </div>

              <div>
                <h3 className="font-bebas text-3xl sm:text-4xl uppercase text-black">
                  Direct WhatsApp Updates
                </h3>
                <p className="text-xs sm:text-sm text-black/65 mt-3 leading-relaxed font-sans">
                  No automated runaround. Once your order is packed, we share
                  live shipment tracking directly on WhatsApp and assist quickly
                  with any order questions.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CORE PILLARS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
        <div className="mb-8 sm:mb-10">
          <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.2em] text-black/50">
            WHAT WE STAND FOR
          </span>
          <h2 className="font-bebas text-4xl sm:text-5xl md:text-6xl uppercase tracking-wide mt-2 text-black">
            The Street 11 Standard
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {PILLARS.map((pillar) => (
            <article
              key={pillar.number}
              className="rounded-2xl bg-white border border-black/10 p-6 sm:p-8 hover:border-black/40 transition-all duration-300"
            >
              <div className="flex items-center justify-between mb-6">
                <span className="font-bebas text-4xl text-black leading-none">
                  {pillar.number}
                </span>
                <span className="text-[10px] font-mono uppercase tracking-widest text-black/45">
                  {pillar.label}
                </span>
              </div>

              <h3 className="font-bebas text-3xl uppercase tracking-wide text-black">
                {pillar.title}
              </h3>

              <p className="text-xs sm:text-sm text-black/65 mt-3 leading-relaxed font-sans">
                {pillar.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* REGISTERED BUSINESS INFORMATION (MIRRORS CONTACT US) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
        <div className="bg-white border border-black/10 rounded-2xl p-6 sm:p-10 md:p-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-7">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-black/55 mb-5">
                <span className="w-2 h-2 bg-black rounded-full" />
                Verified Merchant Details
              </div>

              <h2 className="font-bebas text-4xl sm:text-5xl md:text-6xl uppercase leading-none text-black">
                Registered
                <span className="text-black/45"> Business.</span>
              </h2>

              <p className="text-sm sm:text-base text-black/70 leading-relaxed mt-6 max-w-xl font-sans">
                Street 11 Store operates transparently from Malappuram, Kerala,
                India. All transactions are processed securely in Indian Rupees
                (INR) with dedicated customer care and documented store
                policies.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/terms"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-black/20 text-xs font-mono uppercase tracking-widest text-black hover:bg-black hover:text-[#F7F5F0] transition-all duration-300"
                >
                  Terms &amp; Conditions
                  <span>↗</span>
                </Link>
                <Link
                  href="/privacy-policy"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-black/20 text-xs font-mono uppercase tracking-widest text-black hover:bg-black hover:text-[#F7F5F0] transition-all duration-300"
                >
                  Privacy Policy
                  <span>↗</span>
                </Link>
                <Link
                  href="/returns"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-black/20 text-xs font-mono uppercase tracking-widest text-black hover:bg-black hover:text-[#F7F5F0] transition-all duration-300"
                >
                  Return Policy
                  <span>↗</span>
                </Link>
              </div>
            </div>

            <div className="md:col-span-5">
              <div className="bg-[#EFECE4] rounded-xl p-6 sm:p-8">
                <div className="font-bebas text-3xl mb-6 text-black">
                  STREET 11 STORE
                </div>

                <div className="space-y-5">
                  <div>
                    <p className="text-[10px] font-mono uppercase tracking-widest text-black/50 mb-1">
                      Registered Address
                    </p>
                    <p className="text-xs sm:text-sm font-medium leading-relaxed text-black">
                      {STORE_DETAILS.address}
                    </p>
                  </div>

                  <div className="border-t border-black/10 pt-4">
                    <p className="text-[10px] font-mono uppercase tracking-widest text-black/50 mb-1">
                      Phone / WhatsApp
                    </p>
                    <a
                      href={`tel:${STORE_DETAILS.phoneDisplay.replace(/\s+/g, "")}`}
                      className="text-sm font-semibold text-black hover:underline"
                    >
                      {STORE_DETAILS.phoneDisplay}
                    </a>
                  </div>

                  <div className="border-t border-black/10 pt-4">
                    <p className="text-[10px] font-mono uppercase tracking-widest text-black/50 mb-1">
                      Official Email
                    </p>
                    <a
                      href={`mailto:${STORE_DETAILS.email}`}
                      className="text-xs sm:text-sm font-semibold break-all text-black hover:underline"
                    >
                      {STORE_DETAILS.email}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="rounded-2xl bg-[#EFECE4] border border-black/15 p-8 sm:p-12 text-center">
          <span className="text-xs font-mono uppercase tracking-[0.2em] text-black/55">
            STREET 11 // CUSTOMER CARE
          </span>

          <h2 className="font-bebas text-4xl sm:text-5xl md:text-6xl uppercase mt-4 text-black">
            Questions About Our Kits?
          </h2>

          <p className="text-xs sm:text-sm text-black/65 mt-4 max-w-lg mx-auto leading-relaxed font-sans">
            Reach out to our team on WhatsApp or visit our Contact page for
            bulk team orders, sizing help, or order assistance.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 mt-7">
            <a
              href={`https://wa.me/${STORE_DETAILS.whatsappDigits}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-3 px-8 py-4 bg-black text-[#F7F5F0] rounded-lg text-xs sm:text-sm font-mono uppercase tracking-widest hover:bg-black/80 hover:-translate-y-0.5 transition-all duration-300"
            >
              Chat On WhatsApp
              <span>↗</span>
            </a>

            <Link
              href="/contact-us"
              className="inline-flex items-center gap-3 px-8 py-4 bg-white border border-black/20 text-black rounded-lg text-xs sm:text-sm font-mono uppercase tracking-widest hover:border-black transition-all duration-300"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
