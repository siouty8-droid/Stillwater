import { Storage } from "../core/Storage";

export interface ProgressionData {
  xp: number;
  totalPurged: number;
  totalRuns: number;
  totalWins: number;
  totalChasesEscaped: number;
  totalSubmergedSec: number;
  totalFlashStuns: number;
}

export class ProgressionStore {
  data: ProgressionData;

  constructor() {
    this.data = Storage.get<ProgressionData>("progression", {
      xp: 0,
      totalPurged: 0,
      totalRuns: 0,
      totalWins: 0,
      totalChasesEscaped: 0,
      totalSubmergedSec: 0,
      totalFlashStuns: 0,
    });
  }

  get level(): number {
    // 1 niveau tous les 350 XP (progressif léger)
    return Math.max(1, Math.floor(Math.sqrt(this.data.xp / 180)) + 1);
  }

  xpForLevel(lvl: number): number {
    return (lvl - 1) * (lvl - 1) * 180;
  }

  get levelProgress01(): number {
    const cur = this.xpForLevel(this.level);
    const next = this.xpForLevel(this.level + 1);
    return Math.max(0, Math.min(1, (this.data.xp - cur) / Math.max(1, next - cur)));
  }

  addXp(amount: number): { leveledUp: boolean; newLevel: number } {
    const before = this.level;
    this.data.xp += Math.max(0, Math.round(amount));
    this.save();
    return { leveledUp: this.level > before, newLevel: this.level };
  }

  save(): void {
    Storage.set("progression", this.data);
  }
}
