import type { Rng } from "../core/Rng";

export class SpawnPlanner {
  static generateResetCode(rng: Rng): [number, number, number, number] {
    return [rng.int(1, 9), rng.int(0, 9), rng.int(0, 9), rng.int(1, 9)];
  }
}
