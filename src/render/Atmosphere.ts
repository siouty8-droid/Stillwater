import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Scene } from "@babylonjs/core/scene";
import type { StratumId } from "../config";
import { BakeGlobals } from "./BakedLightPlugin";

export interface AtmospherePreset {
  clearColor: [number, number, number];
  fogColor: [number, number, number];
  fogDensity: number;
  ambientIntensity: number;
  causticsStrength: number;
}

const PRESETS: Record<StratumId, AtmospherePreset> = {
  poolrooms: {
    clearColor: [0.68, 0.78, 0.82],
    fogColor: [0.64, 0.76, 0.80],
    fogDensity: 0.014,
    ambientIntensity: 1.05,
    causticsStrength: 0.52,
  },
  annexe: {
    clearColor: [0.22, 0.21, 0.14],
    fogColor: [0.24, 0.22, 0.15],
    fogDensity: 0.028,
    ambientIntensity: 0.92,
    causticsStrength: 0.24,
  },
  reservoir: {
    clearColor: [0.05, 0.07, 0.09],
    fogColor: [0.06, 0.08, 0.10],
    fogDensity: 0.036,
    ambientIntensity: 0.82,
    causticsStrength: 0.18,
  },
};

const DREAM_PRESET: AtmospherePreset = {
  clearColor: [0.76, 0.82, 0.94],
  fogColor: [0.80, 0.76, 0.92],
  fogDensity: 0.011,
  ambientIntensity: 1.18,
  causticsStrength: 0.68,
};

export class Atmosphere {
  private basePreset: AtmospherePreset = PRESETS.poolrooms;
  private dream = false;

  apply(scene: Scene, stratum: StratumId, dreamSeed = false, blackout = false): void {
    this.dream = dreamSeed;
    this.basePreset = dreamSeed ? DREAM_PRESET : PRESETS[stratum];
    scene.fogMode = Scene.FOGMODE_EXP2;

    const mul = blackout ? 0.25 : 1.0;
    const [cr, cg, cb] = this.basePreset.clearColor;
    const [fr, fg, fb] = this.basePreset.fogColor;
    scene.clearColor = new Color4(cr * mul, cg * mul, cb * mul, 1);
    scene.fogColor = new Color3(fr * mul, fg * mul, fb * mul);
    scene.fogDensity = blackout ? this.basePreset.fogDensity * 1.45 : this.basePreset.fogDensity;

    BakeGlobals.intensity = blackout ? 0.26 : this.basePreset.ambientIntensity;
    BakeGlobals.causticsStrength = blackout ? 0.12 : this.basePreset.causticsStrength;
    BakeGlobals.dreamMix = dreamSeed ? 1.0 : 0.0;
  }

  setUnderwater(scene: Scene, submerged: boolean, isReservoir: boolean): void {
    if (submerged) {
      if (isReservoir) {
        scene.fogColor = new Color3(0.02, 0.05, 0.06);
        scene.fogDensity = 0.22;
      } else if (this.dream) {
        scene.fogColor = new Color3(0.32, 0.76, 0.88);
        scene.fogDensity = 0.09;
      } else {
        scene.fogColor = new Color3(0.11, 0.44, 0.52);
        scene.fogDensity = 0.13;
      }
    } else {
      const [fr, fg, fb] = this.basePreset.fogColor;
      scene.fogColor = new Color3(fr, fg, fb);
      scene.fogDensity = this.basePreset.fogDensity;
    }
  }
}
