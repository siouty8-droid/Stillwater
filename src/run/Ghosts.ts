import type { DifficultyId, StratumId } from "../config";
import { Storage } from "../core/Storage";
import type { GhostSample } from "../render/GhostRunner";

export interface SavedGhost {
  timeSec: number;
  seed: string;
  samples: GhostSample[];
}

export class GhostStore {
  private key(stratum: StratumId, diff: DifficultyId): string {
    return `ghost_${stratum}_${diff}`;
  }

  get(stratum: StratumId, diff: DifficultyId): SavedGhost | null {
    return Storage.get<SavedGhost | null>(this.key(stratum, diff), null);
  }

  saveIfBetter(stratum: StratumId, diff: DifficultyId, timeSec: number, seed: string, samples: GhostSample[]): boolean {
    const existing = this.get(stratum, diff);
    if (existing && existing.timeSec <= timeSec) return false;
    // Garder un échantillonnage léger (max 900 points) pour localStorage
    const step = Math.max(1, Math.ceil(samples.length / 900));
    const compact: GhostSample[] = [];
    for (let i = 0; i < samples.length; i += step) {
      compact.push(samples[i]!);
    }
    Storage.set<SavedGhost>(this.key(stratum, diff), { timeSec, seed, samples: compact });
    return true;
  }
}
