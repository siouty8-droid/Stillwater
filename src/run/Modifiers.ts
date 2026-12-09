import type { ActiveModifiers } from "../gameplay/Context";

export interface ModifierDef {
  id: keyof ActiveModifiers;
  name: string;
  description: string;
  xpBonus: number;
}

export const MODIFIERS: readonly ModifierDef[] = [
  { id: "blackout", name: "Blackout", description: "Zéro néon fixe — seule votre lampe-caméra éclaire le complexe.", xpBonus: 0.35 },
  { id: "flood", name: "Crue", description: "Eau surélevée + La Déferlante active sur toutes les strates.", xpBonus: 0.3 },
  { id: "nakedEye", name: "Œil Nu", description: "Désactive l'oscilloscope EMF et les alertes de double-pic.", xpBonus: 0.25 },
  { id: "doubleThreat", name: "Double Menace", description: "Le Sillage, L'Écho et La Colonne Nulle rôdent simultanément.", xpBonus: 0.45 },
  { id: "lowBattery", name: "Batterie Faible", description: "Consommation du caméscope doublée.", xpBonus: 0.2 },
  { id: "expressTimer", name: "Chrono Express", description: "Confinement verrouillé en 6:00 au lieu de 10:00.", xpBonus: 0.3 },
];

export function resolveModifiers(selectedIds: readonly string[]): ActiveModifiers {
  const set = new Set(selectedIds);
  return {
    blackout: set.has("blackout"),
    flood: set.has("flood"),
    nakedEye: set.has("nakedEye"),
    doubleThreat: set.has("doubleThreat"),
    lowBattery: set.has("lowBattery"),
    expressTimer: set.has("expressTimer"),
  };
}

export function modifiersXpMultiplier(selectedIds: readonly string[]): number {
  let bonus = 0;
  for (const m of MODIFIERS) {
    if (selectedIds.includes(m.id)) bonus += m.xpBonus;
  }
  return 1 + bonus;
}
