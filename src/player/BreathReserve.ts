import { CONFIG } from "../config";
import { clamp } from "../core/assert";

export class BreathReserve {
  seconds: number = CONFIG.player.maxBreath;
  totalSubmergedSec = 0;

  reset(): void {
    this.seconds = CONFIG.player.maxBreath;
    this.totalSubmergedSec = 0;
  }

  /** Retourne `true` si le joueur se noie (apnée épuisée). */
  update(dt: number, submerged: boolean): boolean {
    if (submerged) {
      this.seconds = clamp(this.seconds - dt, 0, CONFIG.player.maxBreath);
      this.totalSubmergedSec += dt;
      return this.seconds <= 0;
    }
    this.seconds = clamp(this.seconds + CONFIG.player.breathRegen * dt, 0, CONFIG.player.maxBreath);
    return false;
  }

  get ratio(): number {
    return this.seconds / CONFIG.player.maxBreath;
  }
}
