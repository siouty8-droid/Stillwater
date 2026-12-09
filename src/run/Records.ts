import type { DifficultyId, StratumId } from "../config";
import type { EndingId } from "../core/Events";
import { Storage } from "../core/Storage";
import type { GradeRank } from "./Grades";

export interface SplitRecord {
  label: string;
  timeSec: number;
}

export interface PersonalBest {
  timeSec: number;
  rank: GradeRank;
  seed: string;
  ending: EndingId;
  splits: SplitRecord[];
}

export class RecordsStore {
  private map: Record<string, PersonalBest>;

  constructor() {
    this.map = Storage.get<Record<string, PersonalBest>>("personal_bests", {});
  }

  private key(stratum: StratumId, diff: DifficultyId): string {
    return `${stratum}:${diff}`;
  }

  get(stratum: StratumId, diff: DifficultyId): PersonalBest | null {
    return this.map[this.key(stratum, diff)] ?? null;
  }

  record(
    stratum: StratumId,
    diff: DifficultyId,
    timeSec: number,
    rank: GradeRank,
    seed: string,
    ending: EndingId,
    splits: SplitRecord[],
  ): { isNewPb: boolean; beatExistingPb: boolean } {
    const k = this.key(stratum, diff);
    const prev = this.map[k];
    if (!prev || timeSec < prev.timeSec) {
      const beatExistingPb = Boolean(prev && timeSec < prev.timeSec);
      this.map[k] = { timeSec, rank, seed, ending, splits };
      Storage.set("personal_bests", this.map);
      return { isNewPb: true, beatExistingPb };
    }
    return { isNewPb: false, beatExistingPb: false };
  }

  all(): Array<{ key: string; pb: PersonalBest }> {
    return Object.entries(this.map).map(([key, pb]) => ({ key, pb }));
  }
}
