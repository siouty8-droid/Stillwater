import type { DifficultyId, StratumId } from "../config";
import type { EndingId } from "../core/Events";
import { Storage } from "../core/Storage";
import type { GradeRank } from "./Grades";

export interface SeedScoreEntry {
  seed: string;
  stratum: StratumId;
  difficulty: DifficultyId;
  timeSec: number;
  rank: GradeRank;
  ending: EndingId;
}

export class SeedBoard {
  entries: SeedScoreEntry[];

  constructor() {
    this.entries = Storage.get<SeedScoreEntry[]>("seed_board", []);
  }

  record(entry: SeedScoreEntry): void {
    const norm = entry.seed.trim().toUpperCase();
    const idx = this.entries.findIndex(
      (e) => e.seed === norm && e.stratum === entry.stratum && e.difficulty === entry.difficulty,
    );
    const clean = { ...entry, seed: norm };
    if (idx >= 0) {
      if (clean.timeSec < this.entries[idx]!.timeSec) {
        this.entries[idx] = clean;
      }
    } else {
      this.entries.push(clean);
    }
    this.entries.sort((a, b) => a.timeSec - b.timeSec);
    if (this.entries.length > 50) this.entries.length = 50;
    Storage.set("seed_board", this.entries);
  }
}
