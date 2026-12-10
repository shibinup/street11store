
"use client";

import { motion, useReducedMotion } from "framer-motion";

const IMAGE_SRC = "/intro.jpg";

export default function PlayerJerseyShowcase() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section
      id="jersey-showcase"
      className="relative overflow-hidden bg-[#F7F5F0] text-black py-14 sm:py-20"
    >
      <style jsx global>{`
        @keyframes ambientPulse {
          0%, 100% {
            transform: scale(0.92);
            opacity: 0.08;
          }

          50% {
            transform: scale(1.1);
            opacity: 0.14;
          }
        }

        .ambient-pulse {
          animation: ambientPulse 5s ease-in-out infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .ambient-pulse {
            animation: none;
          }
        }
      `}</style>

      {/* ARCHITECTURAL GRID BACKGROUND */}
      <div
        className="absolute inset-0 opacity-[0.045] pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(rgba(0,0,0,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,.6) 1px, transparent 1px)",
          backgroundSize: "55px 55px",
        }}
      />

      <div className="relative z-10  mx-auto px-4 sm:px-8">
        {/* EDITORIAL STUDIO SHOWCASE */}
        <div className="relative  overflow-hidden">

          {/* AMBIENT STUDIO HALO */}
          <div className="absolute left-1/2 -translate-x-1/2 top-[-100px] w-[420px] h-[420px] rounded-full bg-black blur-[140px] ambient-pulse pointer-events-none" />

          {/* IMAGE STAGE */}
          <div className="relative h-[370px] sm:h-[480px] lg:h-[540px] overflow-hidden">

            {/* BACKGROUND RINGS */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-[250px] h-[250px] sm:w-[400px] sm:h-[400px] rounded-full border border-black/10" />
              <div className="absolute w-[190px] h-[190px] sm:w-[310px] sm:h-[310px] rounded-full border border-black/10" />
            </div>

            {/* SHOWCASE IMAGE */}
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.8,
                ease: "easeOut",
              }}
              className="absolute inset-0 flex items-center justify-center"
            >
              <img
                src={IMAGE_SRC}
                alt="Street 11 football jersey showcase"
                loading="eager"
                className="relative z-10 h-full w-full object-contain pointer-events-none select-none"
              />
            </motion.div>

          </div>
        </div>
      </div>
    </section>
  );
}
