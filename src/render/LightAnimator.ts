import { BakeGlobals, FLICKER_SLOTS } from "./BakedLightPlugin";

/**
 * Anime les canaux de clignotement des néons 50Hz, le confinement critique (>8:00),
 * ainsi que les perturbations locales causées par Le Sillage ou La Colonne Nulle.
 */
export class LightAnimator {
  private slotTimers = new Float32Array(FLICKER_SLOTS);
  private slotForced = new Float32Array(FLICKER_SLOTS).fill(-1);
  private time = 0;

  constructor() {
    for (let i = 0; i < FLICKER_SLOTS; i++) {
      this.slotTimers[i] = i * 1.37;
    }
  }

  /** Force un canal (ex: coupure de disjoncteur ou présence de La Colonne Nulle). */
  setSlotOverride(slot: number, value: number): void {
    if (slot >= 1 && slot < FLICKER_SLOTS) {
      this.slotForced[slot] = value;
    }
  }

  clearSlotOverride(slot: number): void {
    if (slot >= 1 && slot < FLICKER_SLOTS) {
      this.slotForced[slot] = -1;
    }
  }

  reset(): void {
    this.slotForced.fill(-1);
    BakeGlobals.flicker.fill(1);
    BakeGlobals.lockdown = 0;
    BakeGlobals.pulse = 0;
    BakeGlobals.dissolve = 0;
  }

  update(dt: number, criticalLockdown: boolean, blackout: boolean): void {
    this.time += dt;
    BakeGlobals.time = this.time;

    const targetLock = criticalLockdown ? 0.65 : 0;
    BakeGlobals.lockdown += (targetLock - BakeGlobals.lockdown) * Math.min(1, dt * 2.0);
    BakeGlobals.pulse = 0.5 + 0.5 * Math.sin(this.time * 4.4);

    BakeGlobals.flicker[0] = blackout ? 0.08 : 1.0;
    for (let i = 1; i < FLICKER_SLOTS; i++) {
      const forced = this.slotForced[i]!;
      if (forced >= 0) {
        BakeGlobals.flicker[i] = forced;
        continue;
      }
      if (blackout) {
        BakeGlobals.flicker[i] = 0.04;
        continue;
      }
      const phase = this.time * (2.6 + (i % 5) * 0.75) + this.slotTimers[i]!;
      const wave = Math.sin(phase) * Math.sin(phase * 3.7 + i);
      if (i % 4 === 0 && wave > 0.78) {
        // Grésillement néon sporadique
        BakeGlobals.flicker[i] = 0.25 + 0.75 * Math.abs(Math.sin(this.time * 42 + i));
      } else {
        BakeGlobals.flicker[i] = 0.94 + 0.06 * Math.sin(phase * 1.4);
      }
    }
  }
}
