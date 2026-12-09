import type { StratumId } from "../config";

export interface StratumMeta {
  id: StratumId;
  roman: string;
  name: string;
  subtitle: string;
  description: string;
  entities: string[];
  unlockLevel: number;
  unlockEndings: number;
  waterBaseLevel: number;
  hasUndertow: boolean;
  accentHex: string;
}

export const STRATA: Record<StratumId, StratumMeta> = {
  poolrooms: {
    id: "poolrooms",
    roman: "I",
    name: "STRATE I — LES BASSINS",
    subtitle: "Complexe Aquatique Liminal (Poolrooms)",
    description:
      "Carrelage blanc-turquoise, arches monumentales, puits de lumière zénithale et bassins profonds à réverbération infinie.",
    entities: ["Le Sillage", "L'Écho"],
    unlockLevel: 1,
    unlockEndings: 0,
    waterBaseLevel: 0.42,
    hasUndertow: false,
    accentHex: "#3ce5d6",
  },
  annexe: {
    id: "annexe",
    roman: "II",
    name: "STRATE II — L'ANNEXE HUMIDE",
    subtitle: "Maintenance & Couloirs Inondés",
    description:
      "Moquette jaunâtre gorgée d'eau, faux-plafonds gouttants, néons 50Hz instables et bureaux techniques qui bouclent.",
    entities: ["L'Écho", "La Colonne Nulle"],
    unlockLevel: 10,
    unlockEndings: 2,
    waterBaseLevel: 0.16,
    hasUndertow: false,
    accentHex: "#e8c85a",
  },
  reservoir: {
    id: "reservoir",
    roman: "III",
    name: "STRATE III — LE RÉSERVOIR",
    subtitle: "Brutalisme & Eau Noire",
    description:
      "Béton brut trempé, piliers cyclopéens, passerelles métalliques et montées brutales des eaux sous sirène hydraulique.",
    entities: ["Le Sillage", "La Colonne Nulle", "La Déferlante"],
    unlockLevel: 20,
    unlockEndings: 3,
    waterBaseLevel: 0.52,
    hasUndertow: true,
    accentHex: "#ff7a45",
  },
};

export const STRATUM_ORDER: readonly StratumId[] = ["poolrooms", "annexe", "reservoir"];
