import type { Rng } from "../../core/Rng";
import type { PointOfInterest } from "../../world/layout/types";
import { ANOMALY_TYPES, type AnomalyFamily, type AnomalyTypeDef } from "./anomalies";

export interface PlannedAnomalySpawn {
  spot: PointOfInterest;
  type: AnomalyTypeDef;
}

/**
 * Sélectionne équitablement des anomalies parmi les 3 familles principales
 * + les pièges de L'Écho, sans jamais chevaucher deux emplacements.
 */
export function planAnomalySpawns(
  spots: readonly PointOfInterest[],
  count: number,
  trapCount: number,
  rng: Rng,
): { real: PlannedAnomalySpawn[]; traps: PlannedAnomalySpawn[] } {
  const pool = rng.shuffle([...spots]);
  const byFamily: Record<Exclude<AnomalyFamily, "echo_trap">, AnomalyTypeDef[]> = {
    spatial: ANOMALY_TYPES.filter((a) => a.family === "spatial" && !a.isZero),
    aquatic: ANOMALY_TYPES.filter((a) => a.family === "aquatic"),
    audio_light: ANOMALY_TYPES.filter((a) => a.family === "audio_light"),
  };
  const trapTypes = ANOMALY_TYPES.filter((a) => a.isTrap);

  const families: Array<Exclude<AnomalyFamily, "echo_trap">> = ["spatial", "aquatic", "audio_light"];
  const usedTypeIds = new Set<string>();
  const real: PlannedAnomalySpawn[] = [];

  for (let i = 0; i < count && pool.length > 0; i++) {
    const spot = pool.shift()!;
    const fam = families[i % families.length]!;
    const candidates = byFamily[fam].filter((t) => !usedTypeIds.has(t.id));
    const chosen = candidates.length > 0 ? rng.pick(candidates) : rng.pick(byFamily[fam]);
    usedTypeIds.add(chosen.id);
    real.push({ spot, type: chosen });
  }

  const traps: PlannedAnomalySpawn[] = [];
  for (let i = 0; i < trapCount && pool.length > 0; i++) {
    const spot = pool.shift()!;
    traps.push({ spot, type: rng.pick(trapTypes) });
  }

  return { real, traps };
}
