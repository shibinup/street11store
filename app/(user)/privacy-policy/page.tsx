import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy | Street 11 Store",
  description:
    "Read how Street 11 Store collects, uses, and protects your personal and payment information when you shop with us.",
};

const PRIVACY_SECTIONS = [
  {
    number: "01",
    title: "Overview & Commitment",
    paragraphs: [
      "Street 11 Store ('we', 'our', 'us'), located at Street11 Store, KTMNA, Kavungal, Up Hill PO, MPM - 676505, Kerala, India, is committed to safeguarding your personal information. This Privacy Policy explains how we collect, use, disclose, and protect your data when you visit our website or place an order.",
    ],
  },
  {
    number: "02",
    title: "Information We Collect",
    paragraphs: [
      "Account Information: When you sign in using Google Authentication (via Firebase), we receive basic profile details such as your name, email address, and unique account identifier.",
      "Order & Delivery Information: When you place an order, we collect your full name, phone/WhatsApp number, shipping address, city, state, PIN code, and selected product customization/size details.",
      "Session & Cart Data: We use browser storage (localStorage / sessionStorage) to keep your shopping cart and checkout state intact while you browse.",
    ],
  },
  {
    number: "03",
    title: "How We Use Your Information",
    paragraphs: [
      "We use the collected information strictly to process and verify orders, produce custom embroidered or sublimated kits, arrange courier shipments across India, send order and tracking updates via WhatsApp or email, and provide responsive customer support.",
      "We also use transaction records to prevent fraud, verify Razorpay payments, and comply with applicable tax and accounting obligations.",
    ],
  },
  {
    number: "04",
    title: "Payment Security & Razorpay",
    paragraphs: [
      "All online payments on Street 11 Store are processed securely through Razorpay. We do NOT collect, store, or have access to your debit/credit card numbers, CVV, UPI PIN, or netbanking credentials on our servers.",
      "Razorpay handles payment data in accordance with PCI-DSS security standards and applicable Reserve Bank of India (RBI) guidelines. We only receive payment verification references (such as Order ID and Payment ID) to confirm your order status.",
    ],
  },
  {
    number: "05",
    title: "Sharing Of Information",
    paragraphs: [
      "We never sell, rent, or trade your personal data to third-party marketers. Your information is shared only with trusted service providers strictly necessary to operate our store — including Razorpay for payment processing, Firebase/Google for authentication and database hosting, and logistics/courier partners to deliver your order.",
      "We may also disclose information if required by applicable law, court order, or government regulation.",
    ],
  },
  {
    number: "06",
    title: "Data Retention & Security Measures",
    paragraphs: [
      "We retain your order and contact records only for as long as necessary to fulfill deliveries, handle return/replacement claims, and meet statutory compliance requirements.",
      "Our website uses HTTPS encryption and server-side verification checks to protect customer and order data against unauthorized access or alteration.",
    ],
  },
  {
    number: "07",
    title: "Your Rights & Data Deletion",
    paragraphs: [
      "You have the right to request access to, correction of, or deletion of your personal contact details stored with us (subject to mandatory order/tax record retention).",
      "To submit a privacy or data deletion request, please email street11storemlp@gmail.com or reach out on WhatsApp at +91 9746642994.",
    ],
  },
  {
    number: "08",
    title: "Updates To This Policy",
    paragraphs: [
      "We may revise this Privacy Policy periodically to reflect operational, legal, or regulatory updates. The latest version will always be published on this page.",
    ],
  },
  {
    number: "09",
    title: "Grievance & Contact Officer",
    paragraphs: [
      "If you have any questions, concerns, or grievances regarding your privacy or data handling, please contact: Street11 Store, KTMNA, Kavungal, Up Hill PO, MPM - 676505 • Email: street11storemlp@gmail.com • Phone / WhatsApp: +91 9746642994.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-[#F7F5F0] text-black">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden px-4 sm:px-6 lg:px-8 pt-14 sm:pt-20 pb-12 sm:pb-16">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-3xl mx-auto text-center space-y-5">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#EFECE4] border border-black/15">
              <span className="w-2 h-2 rounded-full bg-black animate-pulse" />
              <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.2em] text-black">
                Street 11 Store // Data Protection
              </span>
            </div>

            <h1 className="font-bebas text-5xl sm:text-7xl md:text-8xl uppercase tracking-wide leading-[0.95] text-black">
              Privacy <span className="text-black/45">Policy.</span>
            </h1>

            <p className="max-w-2xl mx-auto text-sm sm:text-base text-black/70 font-sans leading-relaxed px-2">
              How Street 11 Store collects, uses, and protects your personal
              details and payment transactions.
            </p>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-black/10 rounded-full text-[10px] sm:text-xs font-mono uppercase tracking-wider text-black">
                PCI-DSS Gateway: Razorpay
              </span>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-black/10 rounded-full text-[10px] sm:text-xs font-mono uppercase tracking-wider text-black">
                Zero Card Storage
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* PRIVACY CONTENT */}
      <section className="px-4 sm:px-6 lg:px-8 pb-16">
        <div className="max-w-5xl mx-auto space-y-5">
          {PRIVACY_SECTIONS.map((section) => (
            <article
              key={section.number}
              className="bg-white border border-black/10 rounded-2xl p-6 sm:p-8 hover:border-black/30 transition-colors"
            >
              <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-6">
                <span className="font-bebas text-4xl sm:text-5xl text-black leading-none shrink-0">
                  {section.number}
                </span>

                <div className="flex-1 space-y-3">
                  <h2 className="font-bebas text-2xl sm:text-3xl uppercase tracking-wide text-black">
                    {section.title}
                  </h2>

                  <div className="w-8 h-0.5 bg-black" />

                  <div className="space-y-3 pt-1">
                    {section.paragraphs.map((text, idx) => (
                      <p
                        key={idx}
                        className="text-xs sm:text-sm text-black/75 font-sans leading-relaxed"
                      >
                        {text}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* BOTTOM SUMMARY */}
      <section className="px-4 sm:px-6 lg:px-8 pb-20">
        <div className="max-w-5xl mx-auto">
          <div className="rounded-2xl bg-[#EFECE4] border border-black/15 p-6 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-black/55">
                PRIVACY &amp; GRIEVANCE SUPPORT
              </span>
              <h2 className="font-bebas text-3xl sm:text-4xl uppercase text-black">
                Questions About Your Data?
              </h2>
              <p className="text-xs sm:text-sm text-black/70 font-sans">
                Write to{" "}
                <a
                  href="mailto:street11storemlp@gmail.com"
                  className="underline font-semibold text-black"
                >
                  street11storemlp@gmail.com
                </a>{" "}
                or call/WhatsApp{" "}
                <a
                  href="tel:+919746642994"
                  className="underline font-semibold text-black"
                >
                  +91 9746642994
                </a>
                .
              </p>
            </div>

            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                href="/terms"
                className="px-5 py-3 rounded-lg bg-white border border-black/20 text-black font-mono text-xs uppercase tracking-widest hover:border-black transition-all"
              >
                Terms &amp; Conditions
              </Link>
              <Link
                href="/about-us"
                className="px-5 py-3 rounded-lg bg-white border border-black/20 text-black font-mono text-xs uppercase tracking-widest hover:border-black transition-all"
              >
                About Us
              </Link>
              <Link
                href="/contact-us"
                className="px-5 py-3 rounded-lg bg-black text-[#F7F5F0] font-mono text-xs uppercase tracking-widest hover:bg-black/80 transition-all"
              >
                Contact Us ↗
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
