"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type Variants,
} from "framer-motion";
import { ArrowIcon } from "@/app/components/icon";
import { JerseyKit } from "@/app/components/jerseykit";
import { KITS, KIT_INTERVAL_MS } from "@/app/components/kits";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;
const TILT_SPRING = { stiffness: 140, damping: 18, mass: 0.6 };

const HEADLINE = [
  [{ text: "Wear" }, { text: "your" }, { text: "game.", tone: "gold" }],
  [{ text: "Own" }, { text: "your" }, { text: "number.", tone: "gradient" }],
] as const;

const TONE_CLASS = {
  gold: "text-yellow-400",
  gradient: "text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 to-amber-500",
} as const;

const copyContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
};

const wordReveal: Variants = {
  hidden: { y: "110%", opacity: 0 },
  show: { y: 0, opacity: 1, transition: { duration: 0.7, ease: EASE_OUT } },
};

const fadeUp: Variants = {
  hidden: { y: 18, opacity: 0 },
  show: (delay: number = 0) => ({
    y: 0,
    opacity: 1,
    transition: { duration: 0.6, ease: EASE_OUT, delay },
  }),
};

/** Kit enters/leaves with a 3D flip whose direction follows navigation. */
const kitVariants: Variants = {
  enter: (dir: number) => ({ opacity: 0, rotateY: dir * -65, scale: 0.8, y: 30, filter: "blur(10px)" }),
  center: {
    opacity: 1,
    rotateY: 0,
    scale: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { type: "spring", stiffness: 120, damping: 16 },
  },
  exit: (dir: number) => ({
    opacity: 0,
    rotateY: dir * 65,
    scale: 0.85,
    filter: "blur(8px)",
    transition: { duration: 0.35, ease: [0.4, 0, 1, 1] },
  }),
};

const mod = (n: number, m: number) => ((n % m) + m) % m;

interface HeroProps {
  collectionHref: string;
}

export function Hero({ collectionHref }: HeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef, { amount: 0.3 });
  const reduceMotion = useReducedMotion();

  const [[index, direction], setPage] = useState<[number, number]>([0, 1]);
  const [hovering, setHovering] = useState(false);
  const kit = KITS[index];
  const playing = inView && !hovering && !reduceMotion;

  const paginate = useCallback((step: number) => {
    setPage(([current]) => [mod(current + step, KITS.length), step > 0 ? 1 : -1]);
  }, []);

  const select = useCallback((next: number) => {
    setPage(([current]) => (next === current ? [current, 1] : [next, next > current ? 1 : -1]));
  }, []);

  // Auto-advance. Restarts after every manual change and pauses when off-screen or hovered.
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => paginate(1), KIT_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [index, playing, paginate]);

  // Pointer-driven 3D tilt and parallax (normalised -0.5 … 0.5).
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const rotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-16, 16]), TILT_SPRING);
  const rotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [12, -12]), TILT_SPRING);
  const auraX = useSpring(useTransform(pointerX, [-0.5, 0.5], [36, -36]), TILT_SPRING);
  const auraY = useSpring(useTransform(pointerY, [-0.5, 0.5], [24, -24]), TILT_SPRING);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    pointerX.set((e.clientX - rect.left) / rect.width - 0.5);
    pointerY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
    setHovering(false);
  };

  return (
    <MotionConfig reducedMotion="user">
      <section ref={sectionRef} className="relative isolate overflow-hidden border-b border-yellow-500/10">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_0%,rgba(250,204,21,0.13),transparent_55%),linear-gradient(180deg,#090909,#050505)]" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24 grid lg:grid-cols-[1.05fr_.95fr] gap-12 items-center">
          {/* COPY */}
          <motion.div className="max-w-2xl" variants={copyContainer} initial="hidden" animate="show">
            <motion.span
              variants={fadeUp}
              className="inline-flex items-center gap-2 rounded-full border border-yellow-400/30 bg-yellow-400/10 px-3 py-1.5 text-[10px] sm:text-xs font-mono font-bold uppercase tracking-[.2em] text-yellow-300"
            >
              <span className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse" />
              Built for the beautiful game
            </motion.span>

            <h1
              aria-label="Wear your game. Own your number."
              className="mt-6 text-4xl sm:text-6xl lg:text-7xl font-black uppercase leading-[.95] tracking-tight"
            >
              {HEADLINE.map((line, i) => (
                <span key={i} aria-hidden="true" className="block">
                  {line.map((word) => (
                    <span key={word.text} className="mr-[.25em] inline-block overflow-hidden py-[.06em] -my-[.06em] align-bottom">
                      <motion.span
                        variants={wordReveal}
                        className={`inline-block ${"tone" in word ? TONE_CLASS[word.tone] : ""}`}
                      >
                        {word.text}
                      </motion.span>
                    </span>
                  ))}
                </span>
              ))}
            </h1>

            <motion.p variants={fadeUp} custom={0.15} className="mt-6 max-w-xl text-sm sm:text-base leading-7 text-zinc-400">
              Discover matchday energy, standout football culture and custom-ready kits. Your next favourite jersey
              starts here.
            </motion.p>

            <motion.div variants={fadeUp} custom={0.25} className="mt-8 flex flex-col sm:flex-row gap-3">
              <motion.div whileHover={{ y: -3 }} whileTap={{ scale: 0.97 }} className="flex">
                <Link
                  href={collectionHref}
                  className="inline-flex flex-1 justify-center items-center gap-3 rounded-xl bg-yellow-400 px-6 py-4 text-sm font-black uppercase tracking-wider text-black hover:bg-yellow-300 transition-colors shadow-[0_12px_35px_rgba(250,204,21,.18)]"
                >
                  Explore collection <ArrowIcon />
                </Link>
              </motion.div>
              <motion.div whileHover={{ y: -3 }} whileTap={{ scale: 0.97 }} className="flex">
                <a
                  href="#jersey-showcase"
                  className="inline-flex flex-1 justify-center items-center rounded-xl border border-zinc-700 bg-white/5 px-6 py-4 text-sm font-bold uppercase tracking-wider text-white hover:border-yellow-400/60 hover:text-yellow-300 transition-colors"
                >
                  View player jerseys
                </a>
              </motion.div>
            </motion.div>

            <motion.div
              variants={fadeUp}
              custom={0.35}
              className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-[10px] sm:text-xs font-mono uppercase tracking-widest text-zinc-500"
            >
              <span>01 / Matchday ready</span>
              <span>02 / Custom details</span>
              <span>03 / Street 11 quality</span>
            </motion.div>
          </motion.div>

          {/* KIT STAGE */}
          <motion.div
            className="relative"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.2 }}
          >
            <div
              className="relative flex min-h-[340px] sm:min-h-[460px] items-center justify-center [perspective:1100px]"
              onPointerMove={handlePointerMove}
              onPointerEnter={(e) => e.pointerType === "mouse" && setHovering(true)}
              onPointerLeave={handlePointerLeave}
            >
              {/* Ambient glow follows the active kit */}
              <motion.div style={{ x: auraX, y: auraY }} className="absolute">
                <motion.div
                  className="h-64 w-64 sm:h-96 sm:w-96 rounded-full blur-3xl"
                  animate={{ backgroundColor: kit.glow, scale: [0.94, 1.08, 0.94] }}
                  transition={{
                    backgroundColor: { duration: 0.8 },
                    scale: { duration: 5, ease: "easeInOut", repeat: Infinity },
                  }}
                />
              </motion.div>

              <div className="absolute inset-x-8 top-1/2 h-px -translate-y-1/2 bg-gradient-to-r from-transparent via-yellow-400/40 to-transparent" />

              {/* Tilt layer */}
              <motion.div style={{ rotateX, rotateY, transformStyle: "preserve-3d" }} className="relative w-56 sm:w-80">
                <AnimatePresence mode="wait" custom={direction} initial={false}>
                  <motion.div
                    key={kit.id}
                    custom={direction}
                    variants={kitVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                  >
                    {/* Idle float */}
                    <motion.div
                      animate={{ y: [0, -12, 0], rotate: [-1.5, 1.5, -1.5] }}
                      transition={{ duration: 6, ease: "easeInOut", repeat: Infinity }}
                    >
                      <JerseyKit kit={kit} className="w-full h-auto drop-shadow-[0_28px_35px_rgba(0,0,0,.7)]" />
                    </motion.div>
                  </motion.div>
                </AnimatePresence>

                {/* Floor shadow breathes opposite to the float */}
                <motion.div
                  aria-hidden="true"
                  className="mx-auto mt-2 h-3 w-3/5 rounded-[50%] bg-black blur-md"
                  animate={{ scaleX: [1, 0.82, 1], opacity: [0.7, 0.4, 0.7] }}
                  transition={{ duration: 6, ease: "easeInOut", repeat: Infinity }}
                />
              </motion.div>

              {/* Kit info card */}
              <div className="absolute bottom-2 right-0 sm:right-2 min-w-[190px] rounded-xl border border-yellow-400/20 bg-black/70 backdrop-blur-xl px-4 py-3">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={kit.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.25 }}
                  >
                    <p className="text-[9px] font-mono tracking-widest text-zinc-500 uppercase">{kit.edition}</p>
                    <p className="mt-1 text-sm font-black uppercase text-yellow-300">{kit.name}</p>
                    <p className="mt-0.5 text-[11px] text-zinc-400">{kit.tagline}</p>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Controls */}
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => paginate(-1)}
                aria-label="Previous kit"
                className="rounded-full border border-zinc-800 bg-zinc-900/60 p-2.5 text-zinc-400 transition-colors hover:border-yellow-400/50 hover:text-yellow-400"
              >
                <ArrowIcon className="h-4 w-4 rotate-180" />
              </button>

              <div role="tablist" aria-label="Choose a kit" className="flex items-center gap-1 rounded-full border border-zinc-800 bg-zinc-900/60 p-1">
                {KITS.map((k, i) => {
                  const active = i === index;
                  return (
                    <button
                      key={k.id}
                      role="tab"
                      type="button"
                      aria-selected={active}
                      onClick={() => select(i)}
                      className="relative overflow-hidden rounded-full px-3.5 py-2 text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-widest"
                    >
                      {active && (
                        <motion.span
                          layoutId="kit-pill"
                          className="absolute inset-0 rounded-full bg-yellow-400"
                          transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        />
                      )}
                      {active && (
                        <motion.span
                          key={`progress-${index}`}
                          aria-hidden="true"
                          className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-black/40"
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: playing ? 1 : 0 }}
                          transition={{ duration: playing ? KIT_INTERVAL_MS / 1000 : 0.3, ease: "linear" }}
                        />
                      )}
                      <span className={`relative ${active ? "text-black" : "text-zinc-400 hover:text-white"}`}>
                        {String(i + 1).padStart(2, "0")} {k.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => paginate(1)}
                aria-label="Next kit"
                className="rounded-full border border-zinc-800 bg-zinc-900/60 p-2.5 text-zinc-400 transition-colors hover:border-yellow-400/50 hover:text-yellow-400"
              >
                <ArrowIcon className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        </div>
      </section>
    </MotionConfig>
  );
}