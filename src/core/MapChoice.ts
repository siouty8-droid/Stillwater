import type { DifficultyId, StratumId } from "../config";
import { randomSeedCode } from "./Rng";
import { Storage } from "./Storage";

export interface RunSetup {
  stratum: StratumId;
  difficulty: DifficultyId;
  seed: string;
  setSeedMode: boolean;
  modifiers: string[];
}

export class MapChoice {
  setup: RunSetup;

  constructor() {
    const saved = Storage.get<Partial<RunSetup>>("last_run_setup", {});
    this.setup = {
      stratum: saved.stratum ?? "poolrooms",
      difficulty: saved.difficulty ?? "normal",
      seed: saved.seed || randomSeedCode(),
      setSeedMode: saved.setSeedMode ?? false,
      modifiers: Array.isArray(saved.modifiers) ? saved.modifiers : [],
    };
  }

  update(patch: Partial<RunSetup>): void {
    this.setup = { ...this.setup, ...patch };
    Storage.set("last_run_setup", this.setup);
  }

  rerollSeedIfRandom(): string {
    if (!this.setup.setSeedMode) {
      this.setup.seed = randomSeedCode();
      Storage.set("last_run_setup", this.setup);
    }
    return this.setup.seed;
  }
}
