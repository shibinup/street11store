"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const AUTOPLAY_MS = 4500;

const players = [
  {
    name: "LAMINE YAMAL",
    nickname: "THE NEXT GENERATION",
    club: "FC BARCELONA",
    number: "10",
    country: "SPAIN",
    season: "2026 / 27",
    color: "#7c1639",
    image:
      "https://store.fcbarcelona.com/cdn/shop/files/fc-barcelona-home-amshirt-25-26-custom-ucl-lamine-yamal-10_2.webp?v=1782842955&width=1200",
    description:
      "A new era of football. Creativity, confidence and pure talent.",
    tag: "THE FUTURE",
    link: "https://store.fcbarcelona.com/en-in/products/fcbarcelona-home-kit-players-edition-lamine-yamal-2627-pp",
  },
  {
    name: "LIONEL MESSI",
    nickname: "THE GREATEST OF ALL TIME",
    club: "INTER MIAMI CF",
    number: "10",
    country: "ARGENTINA",
    season: "2026",
    color: "#e9d8df",
    image:
      "https://assets.adidas.com/images/w_500%2Cf_auto%2Cq_auto/378c04d457dd44869dccc0604480c655_9366/Inter_Miami_CF_2026_Third_Authentic_Jersey_Messi_White_KE6325_21_model.jpg",
    description:
      "An icon. A legacy. A jersey that represents football history.",
    tag: "THE GOAT",
    link: "https://www.adidas.com/us/inter-miami-cf-2026-third-authentic-jersey-messi/KE6325.html",
  },
  {
    name: "CRISTIANO RONALDO",
    nickname: "THE ETERNAL NUMBER 7",
    club: "AL NASSR",
    number: "7",
    country: "PORTUGAL",
    season: "2026 / 27",
    color: "#d7a900",
    image:
      "https://assets.adidas.com/images/w_1880%2Cf_auto%2Cq_auto/c9e89d37534345e4bb7470ddb1705db8_9366/KB2014_21_model.jpg",
    description:
      "Dedication. Power. Relentless ambition. The CR7 mentality.",
    tag: "THE LEGEND",
    link: "https://www.adidas.sa/en/al-nassr-fc-26-27-home-jersey-nandn/KB2014.html",
  },
  {
    name: "JUDE BELLINGHAM",
    nickname: "THE MIDFIELD ENGINE",
    club: "REAL MADRID",
    number: "5",
    country: "ENGLAND",
    season: "2026 / 27",
    color: "#b8b8b8",
    image:
      "https://shop.realmadrid.com/cdn/shop/files/JZ7206_01.jpg?v=1779796394&width=1200",
    description:
      "Confidence, intelligence and leadership in the heart of midfield.",
    tag: "BELLIGOL",
    link: "https://shop.realmadrid.com/en/collections/players-bellingham",
  },
  {
    name: "KYLIAN MBAPPÉ",
    nickname: "THE SPEED OF LIGHT",
    club: "REAL MADRID",
    number: "10",
    country: "FRANCE",
    season: "2026 / 27",
    color: "#b8b8b8",
    // NOTE: same image as Bellingham in the original code — replace with Mbappé's jersey image.
    image:
      "https://shop.realmadrid.com/cdn/shop/files/JZ7206_01.jpg?v=1779796394&width=1200",
    description:
      "Explosive speed. Unstoppable finishing. Pure football excellence.",
    tag: "THE PHENOMENON",
    link: "https://shop.realmadrid.com/en/collections/players-mbappe",
  },
];

const N = players.length;

/** Responsive layout values for the carousel stage. */
function useLayout() {
  const [layout, setLayout] = useState({ spacing: 330, width: 300, height: 500 });

  useEffect(() => {
    const update = () => {
      const w = window.innerWidth;
      if (w < 640) setLayout({ spacing: 150, width: 190, height: 330 });
      else if (w < 1024) setLayout({ spacing: 260, width: 250, height: 430 });
      else setLayout({ spacing: 340, width: 300, height: 500 });
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return layout;
}

export default function PlayerJerseyShowcase() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const { spacing, width, height } = useLayout();

  const player = players[active];

  const next = useCallback(() => setActive((c) => (c + 1) % N), []);
  const previous = useCallback(() => setActive((c) => (c - 1 + N) % N), []);

  // Autoplay (restarts whenever the active slide changes so progress stays in sync)
  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(next, AUTOPLAY_MS);
    return () => clearTimeout(timer);
  }, [active, paused, next]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") previous();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, previous]);

  return (
    <section
      id="jersey-showcase"
      className="relative overflow-hidden bg-[#050505] text-white py-16 sm:py-24"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <style jsx global>{`
        @keyframes jerseyGlow {
          0%,
          100% {
            opacity: 0.25;
            transform: scale(0.9);
          }
          50% {
            opacity: 0.55;
            transform: scale(1.15);
          }
        }
        @keyframes jerseyProgress {
          from {
            transform: scaleX(0);
          }
          to {
            transform: scaleX(1);
          }
        }
        .jersey-glow {
          animation: jerseyGlow 5s ease-in-out infinite;
        }
        .jersey-progress {
          transform-origin: left;
          animation: jerseyProgress ${AUTOPLAY_MS}ms linear forwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .jersey-glow,
          .jersey-progress {
            animation: none;
          }
        }
      `}</style>

      {/* BACKGROUND LIGHTING */}
      <div
        className="absolute inset-0 pointer-events-none transition-colors duration-1000"
        style={{
          background: `radial-gradient(ellipse at 50% 40%, ${player.color}30 0%, transparent 60%)`,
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

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8">
        {/* SECTION HEADING */}
        <div className="text-center mb-10 sm:mb-14">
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
            Five legends. Five stories. One beautiful game.
          </p>
        </div>

        {/* MAIN SHOWCASE */}
        <div className="relative rounded-[28px] sm:rounded-[40px] overflow-hidden border border-white/10 bg-[#0c0c0c]">
          {/* Ambient lighting */}
          <div
            className="absolute inset-0 transition-colors duration-1000"
            style={{
              background: `linear-gradient(180deg, #090909 10%, ${player.color}22 100%)`,
            }}
          />
          <div
            className="absolute left-1/2 -translate-x-1/2 top-[-120px] w-[460px] h-[460px] rounded-full blur-[130px] jersey-glow transition-colors duration-1000"
            style={{ backgroundColor: player.color }}
          />

          {/* ============ CAROUSEL STAGE ============ */}
          <div
            className="relative z-10 w-full overflow-hidden"
            style={{ height }}
            role="region"
            aria-roledescription="carousel"
            aria-label="Player jersey collection"
          >
            {/* Concentric rings */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="absolute w-[280px] h-[280px] sm:w-[420px] sm:h-[420px] rounded-full border border-white/10" />
              <div className="absolute w-[220px] h-[220px] sm:w-[330px] sm:h-[330px] rounded-full border border-white/10" />
            </div>

            {/* Giant watermark number */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`number-${player.name}`}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 0.055, scale: 1 }}
                exit={{ opacity: 0, scale: 1.1 }}
                transition={{ duration: 0.6 }}
                className="absolute inset-0 flex items-center justify-center text-[220px] sm:text-[340px] lg:text-[440px] font-black text-white leading-none select-none pointer-events-none"
              >
                {player.number}
              </motion.div>
            </AnimatePresence>

            {/* Slides — every jersey is always mounted and glides horizontally */}
            {players.map((p, i) => {
              // Shortest circular offset: -2, -1, 0, 1, 2  (seamless infinite loop)
              const offset = ((i - active + N + Math.floor(N / 2)) % N) - Math.floor(N / 2);
              const isActive = offset === 0;
              const distance = Math.abs(offset);

              return (
                <div
                  key={p.name}
                  className="absolute inset-0 flex items-center justify-center pointer-events-none"
                >
                  <motion.button
                    type="button"
                    onClick={() => setActive(i)}
                    aria-label={`Show ${p.name}`}
                    aria-current={isActive}
                    tabIndex={distance > 1 ? -1 : 0}
                    initial={false}
                    animate={{
                      x: offset * spacing,
                      scale: isActive ? 1.18 : distance === 1 ? 0.62 : 0.4,
                      opacity: isActive ? 1 : distance === 1 ? 0.35 : 0,
                      filter: isActive
                        ? "blur(0px) brightness(1)"
                        : "blur(2px) brightness(0.6)",
                    }}
                    transition={{
                      duration: 0.9,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{
                      width,
                      zIndex: isActive ? 10 : 5 - distance,
                      pointerEvents: distance > 1 ? "none" : "auto",
                    }}
                    className="relative aspect-[3/4] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 rounded-2xl"
                  >
                    {/* Spotlight behind active jersey */}
                    <motion.span
                      aria-hidden
                      animate={{ opacity: isActive ? 0.6 : 0 }}
                      transition={{ duration: 0.8 }}
                      className="absolute inset-[10%] rounded-full blur-[70px]"
                      style={{ backgroundColor: p.color }}
                    />
                    {/* Slow "video-like" push-in on the active jersey */}
                    <motion.img
                      src={p.image}
                      alt={`${p.name} official ${p.club} jersey`}
                      draggable={false}
                      animate={{ scale: isActive ? [1, 1.06] : 1 }}
                      transition={
                        isActive
                          ? {
                              duration: AUTOPLAY_MS / 1000 + 1,
                              ease: "linear",
                            }
                          : { duration: 0.6 }
                      }
                      className="relative w-full h-full object-contain select-none drop-shadow-[0_35px_35px_rgba(0,0,0,.65)]"
                      onError={(e) => {
                        e.currentTarget.style.opacity = "0";
                      }}
                    />
                  </motion.button>
                </div>
              );
            })}

            {/* Edge fades for cinematic look */}
            <div className="absolute inset-y-0 left-0 w-16 sm:w-40 bg-gradient-to-r from-[#0c0c0c] to-transparent pointer-events-none z-20" />
            <div className="absolute inset-y-0 right-0 w-16 sm:w-40 bg-gradient-to-l from-[#0c0c0c] to-transparent pointer-events-none z-20" />

            {/* Arrows */}
            <button
              onClick={previous}
              aria-label="Previous player"
              className="absolute left-3 sm:left-8 top-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-12 sm:h-12 rounded-full border border-white/20 bg-black/40 backdrop-blur hover:bg-yellow-400 hover:text-black hover:border-yellow-400 transition-all"
            >
              ←
            </button>
            <button
              onClick={next}
              aria-label="Next player"
              className="absolute right-3 sm:right-8 top-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-12 sm:h-12 rounded-full border border-white/20 bg-black/40 backdrop-blur hover:bg-yellow-400 hover:text-black hover:border-yellow-400 transition-all"
            >
              →
            </button>

            <div className="absolute top-5 right-6 text-[9px] font-mono text-white/30 tracking-[.3em] z-30 hidden sm:block">
              STREET 11 / PLAYER EDITION
            </div>
          </div>

          {/* ============ PLAYER DETAILS ============ */}
          <div className="relative z-10 px-6 sm:px-10 pb-8 sm:pb-10 pt-2 text-center">
            <div className="min-h-[210px] sm:min-h-[190px] flex items-start justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={player.name}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="max-w-2xl"
                >
                  <span
                    className="inline-block px-3 py-1 rounded-full text-[10px] font-mono tracking-[.3em] uppercase border"
                    style={{
                      borderColor: `${player.color}88`,
                      color: player.color,
                    }}
                  >
                    {player.tag}
                  </span>

                  <h3 className="mt-4 text-3xl sm:text-5xl font-black tracking-tighter uppercase">
                    {player.name}
                  </h3>

                  <p className="mt-2 text-yellow-400 text-[11px] sm:text-xs font-mono tracking-[.3em] uppercase">
                    {player.nickname}
                  </p>

                  <p className="mt-4 text-zinc-400 text-sm sm:text-base leading-relaxed">
                    {player.description}
                  </p>

                  <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[10px] sm:text-xs font-mono tracking-[.2em] text-zinc-500 uppercase">
                    <span>{player.club}</span>
                    <span className="w-1 h-1 rounded-full bg-zinc-600" />
                    <span>{player.country}</span>
                    <span className="w-1 h-1 rounded-full bg-zinc-600" />
                    <span>{player.season}</span>
                  </div>

                  <a
                    href={player.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 mt-6 px-6 py-3 rounded-full bg-yellow-400 text-black text-xs font-bold tracking-widest uppercase hover:bg-white transition-colors"
                  >
                    View Jersey <span aria-hidden>↗</span>
                  </a>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Progress indicators */}
            <div className="mt-8 flex items-center justify-center gap-2">
              {players.map((p, i) => (
                <button
                  key={p.name}
                  onClick={() => setActive(i)}
                  aria-label={`Show ${p.name}`}
                  aria-pressed={active === i}
                  className={`relative h-1.5 rounded-full overflow-hidden bg-white/20 transition-all duration-500 ${
                    active === i ? "w-14" : "w-6 hover:bg-white/50"
                  }`}
                >
                  {active === i && (
                    <span
                      key={`${active}-${paused}`}
                      className="jersey-progress absolute inset-0 bg-yellow-400"
                      style={{
                        animationPlayState: paused ? "paused" : "running",
                      }}
                    />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-[9px] text-zinc-600 font-mono tracking-[.3em] uppercase mt-8">
          THE GAME NEVER STOPS • STREET 11
        </p>
      </div>
    </section>
  );
}