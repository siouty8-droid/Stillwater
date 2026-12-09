import type { Engine } from "@babylonjs/core/Engines/engine";
import { CONFIG } from "../config";
import { clamp } from "../core/assert";

/**
 * Ajuste dynamiquement le hardware scaling pour rester au plus près des 60 FPS
 * sur des machines variées.
 */
export class DynamicResolution {
  private scale = 1.0;
  private emaFps = 60;
  private accum = 0;
  enabled = true;

  constructor(private readonly engine: Engine) {}

  reset(): void {
    this.scale = 1.0;
    this.apply();
  }

  update(dt: number): void {
    if (!this.enabled) {
      if (this.scale !== 1.0) {
        this.scale = 1.0;
        this.apply();
      }
      return;
    }
    const fps = dt > 0.001 ? 1 / dt : 60;
    this.emaFps = this.emaFps * 0.92 + Math.min(120, fps) * 0.08;
    this.accum += dt;
    if (this.accum < 0.75) return;
    this.accum = 0;

    if (this.emaFps < CONFIG.render.targetFps - 6) {
      this.scale = clamp(this.scale - 0.06, CONFIG.render.minDynamicScale, CONFIG.render.maxDynamicScale);
      this.apply();
    } else if (this.emaFps > CONFIG.render.targetFps + 1 && this.scale < 1.0) {
      this.scale = clamp(this.scale + 0.04, CONFIG.render.minDynamicScale, CONFIG.render.maxDynamicScale);
      this.apply();
    }
  }

  get currentScale(): number {
    return this.scale;
  }

  private apply(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.engine.setHardwareScalingLevel(1 / (dpr * this.scale));
  }
}
