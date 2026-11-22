export type KitPattern = "sash" | "chevrons" | "hoops";

export interface Kit {
  id: string;
  name: string;
  edition: string;
  tagline: string;
  /** Fabric gradient, top-left → bottom-right. */
  base: readonly [string, string];
  /** Collar, cuffs and outline colour. */
  trim: string;
  /** Pattern / accent colour. */
  accent: string;
  /** Number and wordmark colour. */
  ink: string;
  /** Soft ambient glow behind the shirt (rgba). */
  glow: string;
  pattern: KitPattern;
  number: string;
}

/** Original Street 11 designs — no club or player branding. */
export const KITS: readonly Kit[] = [
  {
    id: "eclipse",
    name: "Eclipse",
    edition: "Black Label · Home",
    tagline: "Gold sash on midnight black",
    base: ["#1f1f23", "#050505"],
    trim: "#facc15",
    accent: "#facc15",
    ink: "#ffffff",
    glow: "rgba(250,204,21,0.22)",
    pattern: "sash",
    number: "11",
  },
  {
    id: "volt",
    name: "Volt",
    edition: "Gold Standard · Away",
    tagline: "Black chevrons on electric gold",
    base: ["#fde047", "#eab308"],
    trim: "#0a0a0a",
    accent: "#0a0a0a",
    ink: "#0a0a0a",
    glow: "rgba(253,224,71,0.24)",
    pattern: "chevrons",
    number: "11",
  },
  {
    id: "concrete",
    name: "Concrete",
    edition: "Street Series · Third",
    tagline: "Graphite hoops, gold stitch",
    base: ["#5b5b63", "#27272a"],
    trim: "#fbbf24",
    accent: "#fbbf24",
    ink: "#fafafa",
    glow: "rgba(251,191,36,0.18)",
    pattern: "hoops",
    number: "11",
  },
] as const;

/** Time each kit stays on stage before auto-advancing. */
export const KIT_INTERVAL_MS = 5500;