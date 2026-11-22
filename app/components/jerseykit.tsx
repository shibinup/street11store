"use client";

import { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { Kit } from "@/app/components/kits";

/** Shirt silhouette in a 300 × 340 viewBox. */
const SHIRT_PATH =
  "M112 14 L84 28 L12 94 L50 128 L74 100 L74 318 Q150 330 226 318 L226 100 L250 128 L288 94 L216 28 L188 14 Q150 48 112 14 Z";
const COLLAR_PATH = "M112 14 Q150 48 188 14";
const COLLAR_RIB_PATH = "M122 14 Q150 38 178 14";

function KitPattern({ kit }: { kit: Kit }) {
  const { accent } = kit;
  switch (kit.pattern) {
    case "sash":
      return (
        <>
          <polygon points="0,96 0,146 300,262 300,212" fill={accent} />
          <polygon points="0,158 0,164 300,280 300,274" fill={accent} opacity={0.55} />
        </>
      );
    case "chevrons":
      return (
        <>
          {[246, 266, 286, 306].map((y, i) => (
            <polyline
              key={y}
              points={`60,${y} 150,${y + 24} 240,${y}`}
              fill="none"
              stroke={accent}
              strokeWidth={9}
              strokeLinejoin="miter"
              opacity={1 - i * 0.18}
            />
          ))}
        </>
      );
    case "hoops":
      return (
        <>
          {[44, 82, 120, 158, 196, 234, 272, 310].map((y) => (
            <rect key={y} x={0} y={y} width={300} height={18} fill="#000" opacity={0.22} />
          ))}
          <rect x={0} y={76} width={300} height={3} fill={accent} opacity={0.9} />
          <rect x={0} y={292} width={300} height={3} fill={accent} opacity={0.9} />
        </>
      );
  }
}

interface JerseyKitProps {
  kit: Kit;
  className?: string;
}

export function JerseyKit({ kit, className }: JerseyKitProps) {
  const uid = useId().replace(/:/g, "");
  const reduceMotion = useReducedMotion();
  const id = (name: string) => `${name}-${uid}`;
  const url = (name: string) => `url(#${id(name)})`;

  return (
    <svg
      viewBox="0 0 300 340"
      role="img"
      aria-label={`${kit.name} kit, number ${kit.number}`}
      className={className}
    >
      <defs>
        <linearGradient id={id("base")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={kit.base[0]} />
          <stop offset="1" stopColor={kit.base[1]} />
        </linearGradient>
        <linearGradient id={id("shade")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity={0.4} />
          <stop offset="0.28" stopColor="#000" stopOpacity={0} />
          <stop offset="0.72" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#000" stopOpacity={0.4} />
        </linearGradient>
        <linearGradient id={id("light")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={0.22} />
          <stop offset="0.45" stopColor="#fff" stopOpacity={0} />
          <stop offset="1" stopColor="#000" stopOpacity={0.25} />
        </linearGradient>
        <linearGradient id={id("sheen")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity={0} />
          <stop offset="0.5" stopColor="#fff" stopOpacity={0.38} />
          <stop offset="1" stopColor="#fff" stopOpacity={0} />
        </linearGradient>
        <pattern id={id("mesh")} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="1" height="6" fill="#fff" opacity={0.08} />
        </pattern>
        <clipPath id={id("clip")}>
          <path d={SHIRT_PATH} />
        </clipPath>
      </defs>

      {/* Fabric */}
      <g clipPath={url("clip")}>
        <rect width="300" height="340" fill={url("base")} />
        <rect width="300" height="340" fill={url("mesh")} />
        <KitPattern kit={kit} />
        <rect width="300" height="340" fill={url("shade")} />
        <rect width="300" height="340" fill={url("light")} />

        {!reduceMotion && (
          <motion.g
            initial={{ x: -140 }}
            animate={{ x: 380 }}
            transition={{ duration: 1.8, ease: "easeInOut", repeat: Infinity, repeatDelay: 3.2, delay: 0.9 }}
          >
            <rect x={0} y={-20} width={70} height={380} fill={url("sheen")} transform="skewX(-18)" />
          </motion.g>
        )}
      </g>

      {/* Seams */}
      <g fill="none" stroke="#fff" strokeOpacity={0.2} strokeWidth={1.2} strokeDasharray="3 4">
        <path d="M74 104 V316" />
        <path d="M226 104 V316" />
        <path d="M80 306 Q150 318 220 306" />
      </g>

      {/* Collar and cuffs */}
      <path d={COLLAR_PATH} fill="none" stroke={kit.trim} strokeWidth={7} strokeLinecap="round" />
      <path d={COLLAR_RIB_PATH} fill="none" stroke={kit.trim} strokeWidth={1.5} opacity={0.6} />
      <line x1="12" y1="94" x2="50" y2="128" stroke={kit.trim} strokeWidth={8} strokeLinecap="round" />
      <line x1="288" y1="94" x2="250" y2="128" stroke={kit.trim} strokeWidth={8} strokeLinecap="round" />

      {/* Wordmark, crest and number */}
      <g textAnchor="middle" fontFamily="Impact, 'Arial Black', system-ui, sans-serif">
        <motion.g
          initial={reduceMotion ? false : { opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.5 }}
        >
          <path
            d="M150 50 l13 4.5 v10 q0 9 -13 14 q-13 -5 -13 -14 v-10 z"
            fill={kit.base[1]}
            stroke={kit.trim === "#0a0a0a" ? kit.base[0] : kit.trim}
            strokeWidth={1.5}
          />
          <text x="150" y="67" fontSize="10" fontWeight={900} fill={kit.ink === "#0a0a0a" ? "#fde047" : kit.ink}>
            S11
          </text>
          <text x="150" y="98" fontSize="10" letterSpacing="6" fontWeight={700} fill={kit.ink}>
            STREET
          </text>
        </motion.g>

        <motion.text
          x="150"
          y="214"
          fontSize="124"
          fontWeight={900}
          fontStyle="italic"
          letterSpacing="-6"
          fill={kit.ink}
          stroke={kit.base[1]}
          strokeWidth={5}
          paintOrder="stroke"
          initial={reduceMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 140, damping: 16, delay: 0.3 }}
        >
          {kit.number}
        </motion.text>

        <text x="150" y="238" fontSize="8" letterSpacing="5" fontWeight={700} fill={kit.ink} opacity={0.75}>
          NEVER STOP
        </text>
      </g>

      {/* Outline that traces itself on entry */}
      <motion.path
        d={SHIRT_PATH}
        fill="none"
        stroke={kit.trim === "#0a0a0a" ? "#fff7c2" : kit.trim}
        strokeWidth={2}
        strokeLinejoin="round"
        initial={{ pathLength: reduceMotion ? 1 : 0, opacity: 1 }}
        animate={{ pathLength: 1, opacity: 0.35 }}
        transition={{ pathLength: { duration: 1.1, ease: "easeInOut" }, opacity: { duration: 0.6, delay: 1 } }}
      />
    </svg>
  );
}