
"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

const AUTOPLAY_MS = 1200;

const players = [
  {
    name: "LAMINE YAMAL",
    club: "FC BARCELONA",
    number: "10",
    country: "SPAIN",
    color: "#7c1639",
    image:
      "https://store.fcbarcelona.com/cdn/shop/files/fc-barcelona-home-amshirt-25-26-custom-ucl-lamine-yamal-10_2.webp?v=1782842955&width=1200",
    tag: "THE FUTURE",
  },
  {
    name: "LIONEL MESSI",
    club: "INTER MIAMI CF",
    number: "10",
    country: "ARGENTINA",
    color: "#e9d8df",
    image:
      "https://assets.adidas.com/images/w_500%2Cf_auto%2Cq_auto/378c04d457dd44869dccc0604480c655_9366/Inter_Miami_CF_2026_Third_Authentic_Jersey_Messi_White_KE6325_21_model.jpg",
    tag: "THE GOAT",
  },
  {
    name: "CRISTIANO RONALDO",
    club: "AL NASSR",
    number: "7",
    country: "PORTUGAL",
    color: "#d7a900",
    image:
      "https://assets.adidas.com/images/w_1880%2Cf_auto%2Cq_auto/c9e89d37534345e4bb7470ddb1705db8_9366/KB2014_21_model.jpg",
    tag: "THE LEGEND",
  },
  {
    name: "JUDE BELLINGHAM",
    club: "REAL MADRID",
    number: "5",
    country: "ENGLAND",
    color: "#b8b8b8",
    image:
      "https://shop.realmadrid.com/cdn/shop/files/JZ7206_01.jpg?v=1779796394&width=1200",
    tag: "BELLIGOL",
  },
  {
    name: "KYLIAN MBAPPÉ",
    club: "REAL MADRID",
    number: "10",
    country: "FRANCE",
    color: "#b8b8b8",
    image:
      "https://shop.realmadrid.com/cdn/shop/files/JZ7206_01.jpg?v=1779796394&width=1200",
    tag: "THE PHENOMENON",
  },
];

const TOTAL = players.length;

export default function PlayerJerseyShowcase() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  // Automatic infinite player rotation
  useEffect(() => {
    if (paused) return;

    const timer = setInterval(() => {
      setActive((current) => (current + 1) % TOTAL);
    }, AUTOPLAY_MS);

    return () => clearInterval(timer);
  }, [paused]);

  // Responsive spacing
  const [spacing, setSpacing] = useState(340);

  useEffect(() => {
    const update = () => {
      if (window.innerWidth < 480) {
        setSpacing(125);
      } else if (window.innerWidth < 768) {
        setSpacing(175);
      } else if (window.innerWidth < 1024) {
        setSpacing(260);
      } else {
        setSpacing(340);
      }
    };

    update();
    window.addEventListener("resize", update);

    return () => window.removeEventListener("resize", update);
  }, []);

  const player = players[active];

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
            Five legends. Five stories. One beautiful game.
          </p>

        </div>

        {/* CINEMATIC SHOWCASE */}
        <div className="relative rounded-[28px] sm:rounded-[40px] overflow-hidden border border-white/10 bg-[#0b0b0b]">

          {/* Dynamic background */}
          <div
            className="absolute inset-0 transition-all duration-1000"
            style={{
              background: `linear-gradient(180deg, #080808 0%, ${player.color}20 100%)`,
            }}
          />

          {/* Ambient light */}
          <div
            className="absolute left-1/2 -translate-x-1/2 top-[-120px] w-[460px] h-[460px] rounded-full blur-[130px] ambient-glow"
            style={{ backgroundColor: player.color }}
          />

          {/* PLAYER STAGE */}
          <div className="relative h-[390px] sm:h-[510px] lg:h-[570px] overflow-hidden">

            {/* Background rings */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-[260px] h-[260px] sm:w-[420px] sm:h-[420px] rounded-full border border-white/10" />
              <div className="absolute w-[200px] h-[200px] sm:w-[330px] sm:h-[330px] rounded-full border border-white/10" />
            </div>

            {/* Giant jersey number */}
            <motion.div
              key={player.number + player.name}
              initial={{ opacity: 0, scale: .7 }}
              animate={{ opacity: .055, scale: 1 }}
              transition={{ duration: .8 }}
              className="absolute inset-0 flex items-center justify-center text-[220px] sm:text-[350px] lg:text-[450px] font-black leading-none pointer-events-none"
            >
              {player.number}
            </motion.div>

            {/* AUTOMATIC JERSEY ANIMATION */}
            {players.map((p, index) => {
              const offset =
                ((index - active + TOTAL + 2) % TOTAL) - 2;

              const distance = Math.abs(offset);
              const isActive = offset === 0;

              return (
                <motion.div
                  key={p.name}
                  initial={false}
                  animate={{
                    x: offset * spacing,
                    scale: isActive ? 1.15 : distance === 1 ? .7 : .45,
                    opacity: isActive ? 1 : distance === 1 ? .45 : 0,
                    filter: isActive
                      ? "blur(0px) brightness(1)"
                      : "blur(2px) brightness(.6)",
                  }}
                  transition={{
                    duration: 1.2,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="absolute inset-0 flex items-center justify-center pointer-events-none"
                  style={{
                    zIndex: isActive ? 10 : 5 - distance,
                  }}
                >

                  {/* Jersey spotlight */}
                  <motion.div
                    animate={{
                      opacity: isActive ? .5 : 0,
                      scale: isActive ? 1.1 : .8,
                    }}
                    transition={{ duration: 1 }}
                    className="absolute w-56 h-72 sm:w-80 sm:h-96 rounded-full blur-[75px]"
                    style={{ backgroundColor: p.color }}
                  />

                  {/* Jersey image with video-like motion */}
                  <motion.img
                    src={p.image}
                    alt={`${p.name} ${p.club} jersey`}
                    draggable={false}
                    animate={
                      isActive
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
                      isActive
                        ? {
                            duration: 4,
                            repeat: Infinity,
                            ease: "easeInOut",
                          }
                        : { duration: .6 }
                    }
                    className="relative w-[190px] sm:w-[260px] lg:w-[310px] h-[310px] sm:h-[430px] lg:h-[480px] object-contain drop-shadow-[0_35px_35px_rgba(0,0,0,.7)]"
                    onError={(e) => {
                      e.currentTarget.style.visibility = "hidden";
                    }}
                  />

                </motion.div>
              );
            })}

            {/* Cinematic edge fades */}
            <div className="absolute inset-y-0 left-0 w-12 sm:w-40 bg-gradient-to-r from-[#0b0b0b] to-transparent z-20 pointer-events-none" />

            <div className="absolute inset-y-0 right-0 w-12 sm:w-40 bg-gradient-to-l from-[#0b0b0b] to-transparent z-20 pointer-events-none" />

            {/* Collection label */}
            <div className="absolute top-5 right-6 text-[9px] font-mono text-white/30 tracking-[.3em] hidden sm:block">
              STREET 11 / PLAYER EDITION
            </div>

          </div>

          {/* PLAYER INFORMATION */}
          <div className="relative z-20 text-center px-5 sm:px-10 pb-10 pt-2">

            <motion.div
              key={player.name}
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: .7 }}
              className="max-w-2xl mx-auto"
            >

             
            </motion.div>

        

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
