import type { StratumId } from "../config";
import { STRATA } from "../world/maps";

export function isStratumUnlocked(stratum: StratumId, level: number, endingsCount: number): boolean {
  const meta = STRATA[stratum];
  if (stratum === "poolrooms") return true;
  return level >= meta.unlockLevel || endingsCount >= meta.unlockEndings;
}

export function stratumUnlockHint(stratum: StratumId): string {
  const meta = STRATA[stratum];
  if (stratum === "poolrooms") return "Disponible";
  return `Débloquée au Niveau ${meta.unlockLevel} ou après ${meta.unlockEndings} fins différentes`;
}
