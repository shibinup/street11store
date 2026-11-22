
"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const AUTOPLAY_MS = 1200;

const players = [
  {
    name: "LAMINE YAMAL",
    club: "FC BARCELONA",
    number: "10",
    country: "SPAIN",
    color: "#000000",
    image: "/yamal.png",
    tag: "THE FUTURE",
  },
  {
    name: "ERLING HAALAND",
    club: "MANCHESTER CITY",
    number: "9",
    country: "NORWAY",
    color: "#000000",
    image: "/haland.png",
    tag: "THE GOAL MACHINE",
  },
  {
    name: "KYLIAN MBAPPE",
    club: "REAL MADRID",
    number: "10",
    country: "FRANCE",
    color: "#000000",
    image: "/mbappe.png",
    tag: "THE SPEED",
  },
  {
    name: "VINICIUS JR",
    club: "REAL MADRID",
    number: "7",
    country: "BRAZIL",
    color: "#000000",
    image: "/vini.png",
    tag: "BELLIGOL",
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

  // Handle missing images
  const handleImageError = (image: string) => {
    setFailedImages((previous) =>
      previous.includes(image)
        ? previous
        : [...previous, image]
    );
  };

  return (
    <section
      id="jersey-showcase"
      className="relative overflow-hidden bg-[#050505] text-white py-16 sm:py-24"
     
      onMouseLeave={() => setPaused(false)}
    >
      <style jsx global>{`
        @keyframes ambientGlow {
          0%, 100% {
            transform: scale(.9);
            opacity: .25;
          }

          50% {
            transform: scale(1.15);
            opacity: .55;
          }
        }

        .ambient-glow {
          animation: ambientGlow 5s ease-in-out infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .ambient-glow {
            animation: none;
          }
        }
      `}</style>

      {/* BACKGROUND */}

      <div
        className="absolute inset-0 pointer-events-none transition-all duration-1000"
        style={{
          background: `radial-gradient(ellipse at center, ${player.color}35, transparent 65%)`,
        }}
      />

      <div
        className="absolute inset-0 opacity-[0.035] pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.5) 1px, transparent 1px)",
          backgroundSize: "55px 55px",
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8">

        {/* HEADING */}

        <div className="text-center mb-12 sm:mb-16">

          <div className="inline-flex items-center gap-3 text-yellow-400 text-[10px] sm:text-xs font-mono tracking-[.35em] uppercase mb-5">
            <span className="w-8 h-px bg-yellow-400" />
            STREET 11 EXCLUSIVE
            <span className="w-8 h-px bg-yellow-400" />
          </div>

          <h2 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tighter uppercase">
            THE ICONIC

            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-yellow-400 to-amber-600">
              JERSEY COLLECTION
            </span>
          </h2>

          <p className="text-zinc-500 text-xs sm:text-sm tracking-widest uppercase mt-5">
            Four legends. Four stories. One beautiful game.
          </p>

        </div>

        {/* CINEMATIC SHOWCASE */}

        <div className="relative rounded-[28px] sm:rounded-[40px] overflow-hidden border border-white/10 bg-[#0b0b0b]">

          {/* DYNAMIC BACKGROUND */}

          <div
            className="absolute inset-0 transition-all duration-1000"
            style={{
              background: "#000000",
            }}
          />

          {/* AMBIENT LIGHT */}

          <div
            className="absolute left-1/2 -translate-x-1/2 top-[-120px] w-[460px] h-[460px] rounded-full blur-[130px] ambient-glow"
            style={{
              backgroundColor: "#000000",
            }}
          />

          {/* PLAYER STAGE */}

          <div className="relative h-[390px] sm:h-[510px] lg:h-[570px] overflow-hidden">

            {/* BACKGROUND RINGS */}

            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">

              <div className="w-[260px] h-[260px] sm:w-[420px] sm:h-[420px] rounded-full border border-white/10" />

              <div className="absolute w-[200px] h-[200px] sm:w-[330px] sm:h-[330px] rounded-full border border-white/10" />

            </div>

            {/* GIANT JERSEY NUMBER */}

            <motion.div
              key={player.number + player.name}
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 0.055, scale: 1 }}
              transition={{ duration: 0.8 }}
              className="absolute inset-0 flex items-center justify-center text-[220px] sm:text-[350px] lg:text-[450px] font-black leading-none pointer-events-none select-none"
            >
              
            </motion.div>

            {/* AUTOMATIC INFINITE JERSEY CAROUSEL */}

            {players.map((p, index) => {

              // Calculate shortest circular distance
              const rawOffset = index - active;

              const offset =
                ((rawOffset + TOTAL / 2 + TOTAL) % TOTAL) -
                TOTAL / 2;

              const distance = Math.abs(offset);

              const isActive = index === active;

              const imageFailed = failedImages.includes(p.image);

              return (
                <motion.div
                  key={p.name}
                  initial={false}
                  animate={{
                    x: offset * spacing,

                    scale: isActive
                      ? 1.15
                      : distance === 1
                      ? 0.7
                      : 0.45,

                    opacity: isActive
                      ? 1
                      : distance === 1
                      ? 0.4
                      : 0,

                    filter: isActive
                      ? "blur(0px) brightness(1)"
                      : "blur(2px) brightness(.6)",
                  }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 1.2,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="absolute inset-0 flex items-center justify-center pointer-events-none"
                  style={{
                    zIndex: isActive ? 10 : 5 - distance,
                  }}
                >

                  {/* JERSEY SPOTLIGHT */}

                  <motion.div
                    animate={{
                      opacity: isActive ? 0.5 : 0,
                      scale: isActive ? 1.1 : 0.8,
                    }}
                    transition={{ duration: 1 }}
                    className="absolute w-56 h-72 sm:w-80 sm:h-96 rounded-full blur-[75px]"
                    style={{
                      backgroundColor: p.color,
                    }}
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
                              scale: [1, 1.055, 1],
                              y: [0, -9, 0],
                              rotate: [0, 1, 0],
                            }
                          : {
                              scale: 1,
                              y: 0,
                              rotate: 0,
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
                              duration: 0.6,
                            }
                      }
                      className="relative w-[190px] sm:w-[260px] lg:w-[310px] h-[310px] sm:h-[430px] lg:h-[480px] object-contain drop-shadow-[0_35px_35px_rgba(0,0,0,.7)]"
                    />
                  ) : (
                    <div className="relative flex flex-col items-center justify-center text-center">
                    
                      <span className="text-xs text-zinc-500 tracking-widest">
                        IMAGE NOT FOUND
                      </span>
                    </div>
                  )}

                </motion.div>
              );
            })}

            {/* CINEMATIC EDGE FADES */}

            <div className="absolute inset-y-0 left-0 w-12 sm:w-40 bg-gradient-to-r from-[#0b0b0b] to-transparent z-20 pointer-events-none" />

            <div className="absolute inset-y-0 right-0 w-12 sm:w-40 bg-gradient-to-l from-[#0b0b0b] to-transparent z-20 pointer-events-none" />

            {/* COLLECTION LABEL */}

            <div className="absolute top-5 right-6 text-[9px] font-mono text-white/30 tracking-[.3em] hidden sm:block">
              STREET 11 / PLAYER EDITION
            </div>

          </div>

          {/* PLAYER INFORMATION */}

          <div className="relative z-20 text-center px-5 sm:px-10 pb-10 pt-2">

            {/* PLAYER INDICATORS */}

            <div className="flex items-center justify-center gap-3 mt-9">

       

            </div>

        

          </div>

        </div>

        {/* FOOTER */}

        <p className="text-center text-[9px] text-zinc-600 font-mono tracking-[.3em] uppercase mt-8">
          THE GAME NEVER STOPS • STREET 11
        </p>

      </div>

    </section>
  );
}
