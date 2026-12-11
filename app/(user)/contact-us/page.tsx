
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Contact Us | Street 11 Store",
  description:
    "Contact Street 11 Store customer support via WhatsApp, phone, or email, and view our registered business address in Malappuram, Kerala, India.",
};

const CONTACT = {
  whatsapp: "919746642994",
  phone: "+919746642994",
  phoneDisplay: "+91 9746642994",
  email: "street11storemlp@gmail.com",
  address:
    "Street11 Store, KTMNA, Kavungal, Up Hill PO, MPM - 676505, Malappuram, Kerala, India",
  supportHours: "Monday – Saturday, 10:00 AM – 6:00 PM IST (Closed Sundays & Public Holidays)",
};

export default function ContactUsPage() {
  return (
    <main className="min-h-screen bg-[#F7F5F0] text-black">

      {/* HERO SECTION */}
      <section className="relative overflow-hidden px-4 sm:px-6 lg:px-8 pt-16 sm:pt-24 pb-16 sm:pb-20">

        <div className="max-w-7xl mx-auto text-center">

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#EFECE4] border border-black/15 text-xs font-mono uppercase tracking-widest mb-7">
            <span className="w-2 h-2 rounded-full bg-black animate-pulse" />
            STREET 11 STORE // SUPPORT
          </div>

          <h1 className="font-bebas text-6xl sm:text-7xl md:text-8xl lg:text-9xl uppercase tracking-wide leading-none">
            Contact
            <span className="block text-black/50">
              Us.
            </span>
          </h1>

          <p className="max-w-xl mx-auto mt-6 text-sm sm:text-base md:text-lg text-black/65 leading-relaxed font-sans">
            Have a question about your order, our products, or anything
            else? We are always happy to help. Get in touch with
            Street 11 Store.
          </p>

          <div className="flex items-center justify-center gap-3 mt-8">
            <span className="w-8 h-px bg-black/30" />
            <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.3em] text-black/50">
              We Are Here To Help
            </span>
            <span className="w-8 h-px bg-black/30" />
          </div>

        </div>
      </section>

      {/* CONTACT CONTENT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* WHATSAPP FEATURE */}
          <div className="lg:col-span-7 rounded-2xl bg-[#EFECE4] border border-black/15 p-6 sm:p-10 md:p-12 relative overflow-hidden group">

            <div className="absolute -right-12 -top-12 w-52 h-52 rounded-full border border-black/5 group-hover:scale-125 transition-transform duration-700" />

            <div className="relative z-10">

              <div className="w-14 h-14 rounded-xl bg-black text-white flex items-center justify-center mb-8">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  className="w-7 h-7"
                >
                  <path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.4A8.4 8.4 0 1 1 21 11.5Z" />
                  <path d="M8.5 9.5c.5 2.2 2 3.8 4.5 4.8l1.5-1.2 2 1c-.3 1.4-1.3 2-2.6 2-3.7-.5-7-3.8-7.4-7.4 0-1.3.6-2.3 2-2.6l1 2-1 1.4Z" />
                </svg>
              </div>

              <span className="text-xs font-mono uppercase tracking-[0.2em] text-black/55">
                Quick Support
              </span>

              <h2 className="font-bebas text-4xl sm:text-5xl md:text-6xl uppercase mt-3 leading-tight">
                Contact Us On
                <br />
                WhatsApp.
              </h2>

              <p className="text-sm sm:text-base text-black/65 leading-relaxed max-w-lg mt-5">
                For faster replies, please reach out to us on WhatsApp
                (9746642994). We can&apos;t take calls all the time, but
                we&apos;ll get back to you ASAP!
              </p>

              <a
                href={`https://wa.me/${CONTACT.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-3 mt-8 px-7 py-4 bg-black text-white rounded-lg font-mono text-xs sm:text-sm uppercase tracking-widest hover:bg-black/80 transition-all duration-300 hover:-translate-y-1"
              >
                Chat On WhatsApp
                <span className="text-lg">↗</span>
              </a>

              <div className="mt-10 pt-6 border-t border-black/15 flex flex-wrap items-center justify-between gap-3">
                <span className="text-[10px] font-mono uppercase tracking-widest text-black/50">
                  STREET 11 CUSTOMER SUPPORT
                </span>
                <span className="text-xs font-mono font-bold">
                  9746642994
                </span>
              </div>

            </div>
          </div>

          {/* EMAIL AND PHONE */}
          <div className="lg:col-span-5 grid grid-cols-1 gap-6">

            {/* EMAIL */}
            <div className="rounded-2xl bg-white border border-black/10 p-6 sm:p-8 hover:border-black/40 transition-all duration-300">

              <div className="flex items-center justify-between mb-7">
                <div className="w-11 h-11 rounded-lg bg-[#EFECE4] flex items-center justify-center">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    className="w-5 h-5"
                  >
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="m3 7 9 6 9-6" />
                  </svg>
                </div>

                <span className="text-[10px] font-mono uppercase tracking-widest text-black/40">
                  01 / EMAIL
                </span>
              </div>

              <h3 className="font-bebas text-3xl sm:text-4xl uppercase">
                Drop Us A Mail
              </h3>

              <p className="text-xs sm:text-sm text-black/55 mt-3 mb-6">
                Have questions or need assistance? Send us an email.
              </p>

              <a
                href={`mailto:${CONTACT.email}`}
                className="text-sm sm:text-base font-semibold break-all underline underline-offset-4 decoration-black/20 hover:decoration-black transition-all"
              >
                {CONTACT.email}
              </a>

            </div>

            {/* PHONE */}
            <div className="rounded-2xl bg-white border border-black/10 p-6 sm:p-8 hover:border-black/40 transition-all duration-300">

              <div className="flex items-center justify-between mb-7">
                <div className="w-11 h-11 rounded-lg bg-[#EFECE4] flex items-center justify-center">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    className="w-5 h-5"
                  >
                    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 10a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2Z" />
                  </svg>
                </div>

                <span className="text-[10px] font-mono uppercase tracking-widest text-black/40">
                  02 / PHONE
                </span>
              </div>

              <h3 className="font-bebas text-3xl sm:text-4xl uppercase">
                Give Us A Call
              </h3>

              <p className="text-xs sm:text-sm text-black/55 mt-3 mb-6">
                Reach out to our customer support team.
              </p>

              <a
                href={`tel:${CONTACT.phone}`}
                className="text-xl sm:text-2xl font-bebas tracking-wide hover:opacity-60 transition-opacity"
              >
                9746642994
                <span className="text-sm ml-2">↗</span>
              </a>

            </div>

          </div>
        </div>

      </section>

      {/* REGISTERED ADDRESS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">

        <div className="bg-white border border-black/10 rounded-2xl p-6 sm:p-10 md:p-12">

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">

            <div className="md:col-span-7">

              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-black/50 mb-5">
                <span className="w-2 h-2 bg-black rounded-full" />
                Our Business Location
              </div>

              <h2 className="font-bebas text-4xl sm:text-5xl md:text-6xl uppercase leading-none">
                Registered
                <span className="text-black/45"> Address.</span>
              </h2>

              <p className="text-sm sm:text-base text-black/65 leading-relaxed mt-6 max-w-xl">
                {CONTACT.address}
              </p>

              <p className="text-xs sm:text-sm font-mono text-black/60 mt-4">
                Support Hours: {CONTACT.supportHours} • Replies within 24 working hours
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href="https://www.google.com/maps/search/?api=1&query=Street11+Store+Kavungal+Up+Hill+PO+676505+Kerala+India"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-3 px-6 py-3 rounded-lg border border-black/20 text-xs font-mono uppercase tracking-widest hover:bg-black hover:text-white transition-all duration-300"
                >
                  View Location
                  <span>↗</span>
                </a>
                <Link
                  href="/tracking"
                  className="inline-flex items-center gap-3 px-6 py-3 rounded-lg border border-black/20 text-xs font-mono uppercase tracking-widest hover:bg-black hover:text-white transition-all duration-300"
                >
                  Shipping &amp; Tracking
                </Link>
                <Link
                  href="/returns"
                  className="inline-flex items-center gap-3 px-6 py-3 rounded-lg border border-black/20 text-xs font-mono uppercase tracking-widest hover:bg-black hover:text-white transition-all duration-300"
                >
                  Refund &amp; Return Policy
                </Link>
              </div>

            </div>

            <div className="md:col-span-5">

              <div className="bg-[#EFECE4] rounded-xl p-6 sm:p-8">

                <div className="font-bebas text-3xl mb-6">
                  STREET 11 STORE
                </div>

                <div className="space-y-5">

                  <div>
                    <p className="text-[10px] font-mono uppercase tracking-widest text-black/45 mb-1">
                      Registered Address
                    </p>
                    <p className="text-xs sm:text-sm font-medium leading-relaxed">
                      {CONTACT.address}
                    </p>
                  </div>

                  <div className="border-t border-black/10 pt-4">
                    <p className="text-[10px] font-mono uppercase tracking-widest text-black/45 mb-1">
                      Phone
                    </p>
                    <a href={`tel:${CONTACT.phone}`} className="text-sm font-semibold">
                      {CONTACT.phoneDisplay}
                    </a>
                  </div>

                  <div className="border-t border-black/10 pt-4">
                    <p className="text-[10px] font-mono uppercase tracking-widest text-black/45 mb-1">
                      Email
                    </p>
                    <a
                      href={`mailto:${CONTACT.email}`}
                      className="text-xs sm:text-sm font-semibold break-all hover:underline"
                    >
                      {CONTACT.email}
                    </a>
                  </div>

                  <div className="border-t border-black/10 pt-4">
                    <p className="text-[10px] font-mono uppercase tracking-widest text-black/45 mb-1">
                      Support Hours
                    </p>
                    <p className="text-xs font-medium leading-relaxed text-black/80">
                      {CONTACT.supportHours}
                    </p>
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

          <span className="text-xs font-mono uppercase tracking-[0.2em] text-black/50">
            STREET 11 // CUSTOMER CARE
          </span>

          <h2 className="font-bebas text-4xl sm:text-5xl md:text-6xl uppercase mt-4">
            We&apos;re Just A Message Away.
          </h2>

          <p className="text-xs sm:text-sm text-black/60 mt-4 max-w-lg mx-auto leading-relaxed">
            Your satisfaction matters to us. Reach out anytime
            and our team will do its best to assist you.
          </p>

          <a
            href={`https://wa.me/${CONTACT.whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-3 mt-7 px-8 py-4 bg-black text-white rounded-lg text-xs sm:text-sm font-mono uppercase tracking-widest hover:bg-black/80 hover:-translate-y-1 transition-all duration-300"
          >
            Get In Touch
            <span>↗</span>
          </a>

        </div>

      </section>

    </main>
  );
}
