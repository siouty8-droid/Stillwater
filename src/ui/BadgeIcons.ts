import type { BadgeRarity } from "../run/Achievements";

const RARITY_COLORS: Record<BadgeRarity, { stroke: string; fill: string; glow: string }> = {
  common: { stroke: "#48d8ff", fill: "rgba(72,216,255,0.18)", glow: "rgba(72,216,255,0.45)" },
  rare: { stroke: "#3be898", fill: "rgba(59,232,152,0.18)", glow: "rgba(59,232,152,0.45)" },
  epic: { stroke: "#bf7bff", fill: "rgba(191,123,255,0.20)", glow: "rgba(191,123,255,0.50)" },
  secret: { stroke: "#ffd154", fill: "rgba(255,209,84,0.22)", glow: "rgba(255,209,84,0.55)" },
};

const GLYPHS: Record<string, string> = {
  scan: `<circle cx="24" cy="24" r="9" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M10 16v-6h6M32 10h6v6M38 32v6h-6M16 38h-6v-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>`,
  elevator: `<rect x="13" y="10" width="22" height="28" rx="3" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M24 10v28M19 21l-2-3-2 3M33 27l-2 3-2-3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`,
  check: `<path d="M13 24l7 7 15-15" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  alert: `<path d="M24 11l14 25H10z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M24 20v8M24 32v1" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>`,
  pump: `<circle cx="24" cy="24" r="10" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M24 14v20M14 24h20M17 17l14 14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
  flash: `<path d="M27 10L14 26h9l-2 12 13-16h-9z" fill="currentColor"/>`,
  tape: `<rect x="10" y="15" width="28" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="18" cy="24" r="3" fill="currentColor"/><circle cx="30" cy="24" r="3" fill="currentColor"/><path d="M18 27h12" stroke="currentColor" stroke-width="2"/>`,
  bolt: `<path d="M26 9l-12 16h9l-1 14 12-17h-9z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>`,
  valve: `<circle cx="24" cy="24" r="11" fill="none" stroke="currentColor" stroke-width="2.8"/><circle cx="24" cy="24" r="3.5" fill="currentColor"/><path d="M24 13v22M13 24h22" stroke="currentColor" stroke-width="2.2"/>`,
  eye: `<path d="M9 24s6-10 15-10 15 10 15 10-6 10-15 10S9 24 9 24z" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="24" cy="24" r="4.5" fill="currentColor"/>`,
  ghost: `<path d="M14 36V22a10 10 0 0120 0v14l-4-3-3 3-3-3-3 3-3-3z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><circle cx="20" cy="21" r="2" fill="currentColor"/><circle cx="28" cy="21" r="2" fill="currentColor"/>`,
  timer: `<circle cx="24" cy="26" r="11" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M24 26l6-5M20 11h8M24 11v4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>`,
  layers: `<path d="M24 12l13 7-13 7-13-7zM11 26l13 7 13-7M11 32l13 7 13-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>`,
  run: `<circle cx="28" cy="14" r="3" fill="currentColor"/><path d="M16 24l6-4 5 4-4 7 6 5M20 31l-5 5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  drop: `<path d="M24 11s10 11 10 18a10 10 0 11-20 0c0-7 10-18 10-18z" fill="none" stroke="currentColor" stroke-width="2.4"/>`,
  wave: `<path d="M9 21c3-4 6-4 9 0s6 4 9 0 6-4 9 0M9 29c3-4 6-4 9 0s6 4 9 0 6-4 9 0" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>`,
  shield: `<path d="M24 10l12 5v9c0 8-5 13-12 15-7-2-12-7-12-15v-9z" fill="none" stroke="currentColor" stroke-width="2.4"/>`,
  abyss: `<circle cx="24" cy="24" r="13" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="24" cy="24" r="8" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 3"/><circle cx="24" cy="24" r="3" fill="currentColor"/>`,
  sun: `<circle cx="24" cy="24" r="6" fill="currentColor"/><path d="M24 9v4M24 35v4M9 24h4M35 24h4M13 13l3 3M32 32l3 3M35 13l-3 3M16 32l-3 3" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>`,
  crown: `<path d="M11 33l3-15 6 6 4-10 4 10 6-6 3 15z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>`,
  star: `<path d="M24 10l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>`,
  skull: `<circle cx="24" cy="21" r="10" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M18 31v5h12v-5M21 36v-3M27 36v-3" stroke="currentColor" stroke-width="2.2"/><circle cx="20" cy="20" r="2.2" fill="currentColor"/><circle cx="28" cy="20" r="2.2" fill="currentColor"/>`,
  moon: `<path d="M30 13a11 11 0 105 18 9 9 0 11-5-18z" fill="none" stroke="currentColor" stroke-width="2.4"/>`,
  duck: `<path d="M15 28c0 5 4 8 11 8s10-3 10-7c0-3-3-5-6-5h-3c1-3 0-7-4-8-3-1-6 1-6 4 0 2 1 3 2 4h-4z" fill="none" stroke="currentColor" stroke-width="2.3"/><path d="M31 19l5 1-4 3" fill="currentColor"/><circle cx="25" cy="18" r="1.5" fill="currentColor"/>`,
  door: `<rect x="14" y="10" width="20" height="28" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="29" cy="24" r="2" fill="currentColor"/>`,
  radio: `<rect x="11" y="18" width="26" height="17" rx="3" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M16 18l14-8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="19" cy="27" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M27 24h6M27 29h6" stroke="currentColor" stroke-width="2"/>`,
  spark: `<path d="M24 9l3 12 12 3-12 3-3 12-3-12-12-3 12-3z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>`,
  mirror: `<ellipse cx="24" cy="24" rx="10" ry="14" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M19 18l8-4M19 26l10-5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
  chair: `<path d="M16 11v14h16M16 25l-3 13M32 25l3 13M15 31h18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  locked: `<rect x="14" y="21" width="20" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M18 21v-4a6 6 0 0112 0v4" fill="none" stroke="currentColor" stroke-width="2.4"/>`,
};

/**
 * Génère une icône SVG procédurale unique dans un médaillon hexagonal coloré par rareté.
 */
export function renderBadgeIconSvg(icon: string, rarity: BadgeRarity, unlocked = true): string {
  const c = unlocked ? RARITY_COLORS[rarity] : { stroke: "#5c6c75", fill: "rgba(92,108,117,0.12)", glow: "transparent" };
  const glyph = unlocked ? (GLYPHS[icon] ?? GLYPHS.star!) : GLYPHS.locked!;
  return `
    <svg class="badge-svg" viewBox="0 0 48 48" width="44" height="44" style="color:${c.stroke}; filter: drop-shadow(0 0 6px ${c.glow});">
      <polygon points="24,2 44,13 44,35 24,46 4,35 4,13" fill="${c.fill}" stroke="${c.stroke}" stroke-width="2.2"/>
      ${glyph}
    </svg>
  `;
}
