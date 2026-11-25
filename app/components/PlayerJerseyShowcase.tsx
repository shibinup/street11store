"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const AUTOPLAY_MS = 2200;

const players = [
  {
    name: "LAMINE YAMAL",
    club: "FC BARCELONA",
    number: "10",
    country: "SPAIN",
    image: "/yamal.png",
    tag: "THE FUTURE",
  },
  {
    name: "ERLING HAALAND",
    club: "MANCHESTER CITY",
    number: "9",
    country: "NORWAY",
    image: "/haland.png",
    tag: "THE GOAL MACHINE",
  },
  {
    name: "KYLIAN MBAPPE",
    club: "REAL MADRID",
    number: "10",
    country: "FRANCE",
    image: "/mbappe.png",
    tag: "THE SPEED",
  },
  {
    name: "VINICIUS JR",
    club: "REAL MADRID",
    number: "7",
    country: "BRAZIL",
    image: "/vini.png",
    tag: "THE FLARE",
  },
];

const TOTAL = players.length;

export default function PlayerJerseyShowcase() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [spacing, setSpacing] = useState(340);
  const [failedImages, setFailedImages] = useState<string[]>([]);

  const shouldReduceMotion = useReducedMotion();

  // Responsive carousel spacing
  useEffect(() => {
    const updateSpacing = () => {
      const width = window.innerWidth;

      if (width < 480) {
        setSpacing(145);
      } else if (width < 768) {
        setSpacing(190);
      } else if (width < 1024) {
        setSpacing(260);
      } else {
        setSpacing(340);
      }
    };

    updateSpacing();
    window.addEventListener("resize", updateSpacing);

    return () => {
      window.removeEventListener("resize", updateSpacing);
    };
  }, []);

  // Automatic infinite carousel
  useEffect(() => {
    if (paused || shouldReduceMotion) return;

    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % TOTAL);
    }, AUTOPLAY_MS);

    return () => window.clearInterval(timer);
  }, [paused, shouldReduceMotion]);

  const player = players[active];

  const handleImageError = (image: string) => {
    setFailedImages((previous) =>
      previous.includes(image) ? previous : [...previous, image]
    );
  };

  return (
    <section
      id="jersey-showcase"
      className="relative overflow-hidden bg-[#F7F5F0] text-black py-14 sm:py-20"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <style jsx global>{`
        @keyframes ambientPulse {
          0%,
          100% {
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

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8">
        {/* HEADING */}
        <div className="text-center mb-10 sm:mb-14">
          <div className="inline-flex items-center gap-3 text-black text-[10px] sm:text-xs font-mono tracking-[.35em] uppercase mb-4">
            <span className="w-8 h-px bg-black" />
            STREET 11 EXCLUSIVE
            <span className="w-8 h-px bg-black" />
          </div>

          <h1 className="font-bebas text-5xl sm:text-7xl lg:text-8xl tracking-wide uppercase text-black leading-[0.95]">
            THE ICONIC
            <span className="block text-black">JERSEY COLLECTION</span>
          </h1>

          <p className="text-black/70 text-xs sm:text-sm tracking-widest uppercase mt-4 font-mono">
            Four legends. Four stories. One beautiful game.
          </p>
        </div>

        {/* EDITORIAL STUDIO SHOWCASE */}
        <div className="relative rounded-[28px] sm:rounded-[36px] overflow-hidden border border-black/15 bg-gradient-to-b from-[#EFECE4] via-[#F7F5F0] to-[#EAE6DC] shadow-editorial">
          {/* AMBIENT STUDIO HALO */}
          <div className="absolute left-1/2 -translate-x-1/2 top-[-100px] w-[420px] h-[420px] rounded-full bg-black blur-[140px] ambient-pulse pointer-events-none" />

          {/* PLAYER STAGE */}
          <div className="relative h-[370px] sm:h-[480px] lg:h-[540px] overflow-hidden">
            {/* BACKGROUND RINGS */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-[250px] h-[250px] sm:w-[400px] sm:h-[400px] rounded-full border border-black/10" />
              <div className="absolute w-[190px] h-[190px] sm:w-[310px] sm:h-[310px] rounded-full border border-black/10" />
            </div>

            {/* GIANT JERSEY NUMBER WATERMARK */}
            <motion.div
              key={player.number + player.name}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 0.055, scale: 1 }}
              transition={{ duration: 0.7 }}
              className="absolute inset-0 flex items-center justify-center font-bebas text-[220px] sm:text-[340px] lg:text-[420px] text-black leading-none pointer-events-none select-none"
            >
              {player.number}
            </motion.div>

            {/* AUTOMATIC INFINITE JERSEY CAROUSEL */}
            {players.map((p, index) => {
              const rawOffset = index - active;
              const offset =
                ((rawOffset + TOTAL / 2 + TOTAL) % TOTAL) - TOTAL / 2;
              const distance = Math.abs(offset);
              const isActive = index === active;
              const imageFailed = failedImages.includes(p.image);

              return (
                <motion.div
                  key={p.name}
                  initial={false}
                  animate={{
                    x: offset * spacing,
                    scale: isActive ? 1.12 : distance === 1 ? 0.72 : 0.45,
                    opacity: isActive ? 1 : distance === 1 ? 0.35 : 0,
                    filter: isActive
                      ? "blur(0px) brightness(1)"
                      : "blur(2px) opacity(0.65)",
                  }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 1.0,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="absolute inset-0 flex items-center justify-center pointer-events-none"
                  style={{
                    zIndex: isActive ? 10 : 5 - distance,
                  }}
                >
                  {/* STUDIO GROUND SHADOW */}
                  <motion.div
                    animate={{
                      opacity: isActive ? 0.16 : 0,
                      scale: isActive ? 1 : 0.8,
                    }}
                    transition={{ duration: 0.8 }}
                    className="absolute bottom-10 w-44 sm:w-64 h-8 rounded-full bg-black blur-xl"
                  />

                  {/* JERSEY IMAGE */}
                  {!imageFailed ? (
                    <motion.img
                      src={p.image}
                      alt={`${p.name} ${p.club} jersey`}
                      draggable={false}
                      loading={Math.abs(offset) <= 1 ? "eager" : "lazy"}
                      onError={() => handleImageError(p.image)}
                      animate={
                        isActive && !shouldReduceMotion
                          ? {
                              scale: [1, 1.045, 1],
                              y: [0, -8, 0],
                            }
                          : {
                              scale: 1,
                              y: 0,
                            }
                      }
                      transition={
                        isActive && !shouldReduceMotion
                          ? {
                              duration: 4,
                              repeat: Infinity,
                              ease: "easeInOut",
                            }
                          : {
                              duration: 0.5,
                            }
                      }
                      className="relative w-[190px] sm:w-[260px] lg:w-[300px] h-[300px] sm:h-[410px] lg:h-[460px] object-contain drop-shadow-[0_24px_24px_rgba(0,0,0,0.22)]"
                    />
                  ) : (
                    <div className="relative flex flex-col items-center justify-center text-center">
                      <span className="text-xs text-black/60 tracking-widest font-mono">
                        IMAGE NOT FOUND
                      </span>
                    </div>
                  )}
                </motion.div>
              );
            })}

            {/* SOFT EDITORIAL EDGE FADES */}
            <div className="absolute inset-y-0 left-0 w-10 sm:w-36 bg-gradient-to-r from-[#EFECE4] to-transparent z-20 pointer-events-none" />
            <div className="absolute inset-y-0 right-0 w-10 sm:w-36 bg-gradient-to-l from-[#EFECE4] to-transparent z-20 pointer-events-none" />

            {/* COLLECTION LABEL */}
            <div className="absolute top-5 right-6 text-[9px] font-mono text-black/50 tracking-[.3em] hidden sm:block">
              STREET 11 / PLAYER EDITION
            </div>

            <div className="absolute top-5 left-6 text-[9px] font-mono text-black/60 tracking-[.25em] uppercase hidden sm:block">
              #{player.number} • {player.country}
            </div>
          </div>

          {/* PLAYER INFORMATION & CONTROLS */}
          <div className="relative z-20 border-t border-black/10 bg-[#FAF9F6]/80 backdrop-blur-md px-5 sm:px-10 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-center sm:text-left">
              <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-black/60 block">
                {player.club} • {player.tag}
              </span>
              <h2 className="font-bebas text-3xl sm:text-4xl text-black tracking-wide leading-none mt-1">
                {player.name}
              </h2>
            </div>

            {/* PLAYER SELECTOR PILLS */}
            <div className="flex items-center gap-2">
              {players.map((p, idx) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => setActive(idx)}
                  aria-label={`Show ${p.name}`}
                  className={`h-2.5 rounded-full transition-all cursor-pointer ${
                    idx === active
                      ? "w-8 bg-black"
                      : "w-2.5 bg-black/25 hover:bg-black/50"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* FOOTER CAPTION */}
        <p className="text-center text-[10px] text-black/60 font-mono tracking-[.3em] uppercase mt-6">
          THE GAME NEVER STOPS • STREET 11
        </p>
      </div>
    </section>
  );
}
