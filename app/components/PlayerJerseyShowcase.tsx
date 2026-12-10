"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";

const IMAGE_SRC = "/hero.jpg";

export default function PlayerJerseyShowcase() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section
      id="jersey-showcase"
      aria-label="Street 11 jersey showcase"
      className="relative w-full overflow-hidden bg-[#F7F5F0] text-black border-b border-black/15"
    >
      <motion.div
        initial={{ opacity: 0, scale: 1.02 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{
          duration: shouldReduceMotion ? 0 : 0.7,
          ease: "easeOut",
        }}
        className="relative w-full h-[220px] sm:h-[320px] md:h-[400px] lg:h-[480px] xl:h-[520px] bg-[#EFECE4]"
      >
        <Image
          src={IMAGE_SRC}
          alt="Street 11 football jersey showcase"
          fill
          priority
          sizes="100vw"
          className="object-contain object-center pointer-events-none select-none"
        />
      </motion.div>
    </section>
  );
}