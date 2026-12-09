import { CONFIG } from "../config";
import { clamp } from "../core/assert";

export class Stamina {
  value: number = CONFIG.player.maxStamina;
  exhausted = false;

  reset(): void {
    this.value = CONFIG.player.maxStamina;
    this.exhausted = false;
  }

  update(dt: number, sprinting: boolean, inWater: boolean): void {
    if (sprinting && !this.exhausted) {
      const mul = inWater ? 1.35 : 1.0;
      this.value = clamp(this.value - CONFIG.player.staminaDrain * mul * dt, 0, CONFIG.player.maxStamina);
      if (this.value <= 0.1) {
        this.exhausted = true;
      }
    } else {
      this.value = clamp(this.value + CONFIG.player.staminaRegen * dt, 0, CONFIG.player.maxStamina);
      if (this.exhausted && this.value >= 24) {
        this.exhausted = false;
      }
    }
  }

  get ratio(): number {
    return this.value / CONFIG.player.maxStamina;
  }
}
