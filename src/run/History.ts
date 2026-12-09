import type { DifficultyId, StratumId } from "../config";
import type { EndingId } from "../core/Events";
import { Storage } from "../core/Storage";
import type { GradeRank } from "./Grades";

export interface RunHistoryEntry {
  timestamp: number;
  stratum: StratumId;
  difficulty: DifficultyId;
  seed: string;
  won: boolean;
  ending: EndingId | null;
  timeSec: number;
  rank: GradeRank;
  falsePositives: number;
  purgedCount: number;
  modifiers: string[];
}

export class RunHistory {
  entries: RunHistoryEntry[];

  constructor() {
    this.entries = Storage.get<RunHistoryEntry[]>("run_history", []);
  }

  add(entry: RunHistoryEntry): void {
    this.entries.unshift(entry);
    if (this.entries.length > 40) this.entries.length = 40;
    Storage.set("run_history", this.entries);
  }
}
