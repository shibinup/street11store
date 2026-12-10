import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms and Conditions | Street 11 Store",
  description:
    "Read the Terms and Conditions governing purchases, custom football kits, payments, shipping, and returns at Street 11 Store.",
};

const TERMS_SECTIONS = [
  {
    number: "01",
    title: "Introduction & Acceptance",
    paragraphs: [
      "Welcome to Street 11 Store ('we', 'our', 'us'), operated from Street11 Store, KTMNA, Kavungal, Up Hill PO, MPM - 676505, Kerala, India. By accessing, browsing, or placing an order on our website, you agree to be bound by these Terms and Conditions and all applicable policies referenced herein.",
      "If you do not agree with any part of these terms, please refrain from using our storefront or placing an order.",
    ],
  },
  {
    number: "02",
    title: "Products, Sizing & Custom Orders",
    paragraphs: [
      "We offer football matchday kits, retro jerseys, custom embroidery and sublimation apparel, and football accessories. All product images are for representation; minor variations in color tone or finish may occur due to screen calibration or custom batch production.",
      "Customers are responsible for checking the provided size chart (S to 2XL) before placing an order. As stated in our Return Policy, we do not accept returns or exchanges for size-related issues or incorrect size selection.",
    ],
  },
  {
    number: "03",
    title: "Pricing & Payment Terms",
    paragraphs: [
      "All prices listed on Street 11 Store are in Indian Rupees (INR / ₹) and are inclusive of applicable product pricing, with shipping charges calculated transparently at checkout based on total kit quantity.",
      "Online payments are securely processed via Razorpay using supported payment methods including UPI, Credit/Debit Cards, Netbanking, and Wallets. An order is confirmed only after successful payment authorization and verification.",
    ],
  },
  {
    number: "04",
    title: "Shipping & Delivery Timeline",
    paragraphs: [
      "We deliver across India. Standard delivery takes up to 6 working days from the date of order placement. Sundays and public holidays are excluded from working-day counts and order processing.",
      "Once your order is dispatched, tracking details are shared directly via WhatsApp. Unforeseen weather events, courier network disruptions, or peak-season volumes may occasionally cause minor delays beyond our control.",
    ],
  },
  {
    number: "05",
    title: "Returns, Replacements & Cancellations",
    paragraphs: [
      "Returns or replacements are accepted strictly within 24 hours of delivery ONLY for damaged products, wrong products delivered, missing items, or verified manufacturing defects.",
      "A continuous, unedited unboxing video showing the sealed package, seal cutting, and full product inspection is mandatory for every claim. Custom orders cannot be cancelled once production or dispatch has commenced. Please review our full Return & Exchange Policy for complete details.",
    ],
  },
  {
    number: "06",
    title: "User Accounts & Accurate Information",
    paragraphs: [
      "You may sign in with Google to manage your cart and orders. You agree to provide accurate, complete, and up-to-date delivery details including full name, active WhatsApp/phone number, shipping address, and PIN code.",
      "Street 11 Store is not responsible for failed or delayed deliveries resulting from incorrect address or contact details entered during checkout.",
    ],
  },
  {
    number: "07",
    title: "Intellectual Property",
    paragraphs: [
      "All branding, logos, custom designs, product photography, text, and layout elements on this website are the property of Street 11 Store or used with appropriate authorization. Unauthorized reproduction, scraping, or commercial misuse is prohibited.",
    ],
  },
  {
    number: "08",
    title: "Limitation of Liability",
    paragraphs: [
      "To the fullest extent permitted under Indian law, Street 11 Store's total liability for any claim arising from an order or use of this website shall not exceed the total amount paid by you for the specific order giving rise to the claim.",
    ],
  },
  {
    number: "09",
    title: "Governing Law & Dispute Resolution",
    paragraphs: [
      "These Terms and Conditions are governed by and construed in accordance with the laws of India. Any disputes arising out of or relating to your use of Street 11 Store shall be subject to the exclusive jurisdiction of the competent courts in Malappuram, Kerala, India.",
    ],
  },
  {
    number: "10",
    title: "Changes & Contact Information",
    paragraphs: [
      "We reserve the right to update these Terms and Conditions at any time without prior notice. Continued use of the website constitutes acceptance of the revised terms.",
      "For any questions regarding these Terms, please contact Street11 Store, KTMNA, Kavungal, Up Hill PO, MPM - 676505, email street11storemlp@gmail.com, or WhatsApp/call +91 9746642994.",
    ],
  },
];

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#F7F5F0] text-black">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden px-4 sm:px-6 lg:px-8 pt-14 sm:pt-20 pb-12 sm:pb-16">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-3xl mx-auto text-center space-y-5">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#EFECE4] border border-black/15">
              <span className="w-2 h-2 rounded-full bg-black animate-pulse" />
              <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.2em] text-black">
                Street 11 Store // Legal Terms
              </span>
            </div>

            <h1 className="font-bebas text-5xl sm:text-7xl md:text-8xl uppercase tracking-wide leading-[0.95] text-black">
              Terms <span className="text-black/45">&amp;</span> Conditions
            </h1>

            <p className="max-w-2xl mx-auto text-sm sm:text-base text-black/70 font-sans leading-relaxed px-2">
              Please read these Terms and Conditions carefully before browsing
              or placing an order with Street 11 Store.
            </p>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-black/10 rounded-full text-[10px] sm:text-xs font-mono uppercase tracking-wider text-black">
                Effective: 2026
              </span>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-black/10 rounded-full text-[10px] sm:text-xs font-mono uppercase tracking-wider text-black">
                Jurisdiction: Kerala, India
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* TERMS CONTENT */}
      <section className="px-4 sm:px-6 lg:px-8 pb-16">
        <div className="max-w-5xl mx-auto space-y-5">
          {TERMS_SECTIONS.map((section) => (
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

      {/* POLICY LINKS & CONTACT SUMMARY */}
      <section className="px-4 sm:px-6 lg:px-8 pb-20">
        <div className="max-w-5xl mx-auto">
          <div className="rounded-2xl bg-[#EFECE4] border border-black/15 p-6 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-black/55">
                RELATED POLICIES &amp; SUPPORT
              </span>
              <h2 className="font-bebas text-3xl sm:text-4xl uppercase text-black">
                Need Clarification On Any Term?
              </h2>
              <p className="text-xs sm:text-sm text-black/70 font-sans">
                Street11 Store, KTMNA, Kavungal, Up Hill PO, MPM - 676505 •{" "}
                <a
                  href="mailto:street11storemlp@gmail.com"
                  className="underline font-semibold text-black"
                >
                  street11storemlp@gmail.com
                </a>
              </p>
            </div>

            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                href="/privacy-policy"
                className="px-5 py-3 rounded-lg bg-white border border-black/20 text-black font-mono text-xs uppercase tracking-widest hover:border-black transition-all"
              >
                Privacy Policy
              </Link>
              <Link
                href="/returns"
                className="px-5 py-3 rounded-lg bg-white border border-black/20 text-black font-mono text-xs uppercase tracking-widest hover:border-black transition-all"
              >
                Return Policy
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
