import { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase";
import type { Material } from "@babylonjs/core/Materials/material";
import type { MaterialDefines } from "@babylonjs/core/Materials/materialDefines";
import type { UniformBuffer } from "@babylonjs/core/Materials/uniformBuffer";
import type { Scene } from "@babylonjs/core/scene";
import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine";
import type { SubMesh } from "@babylonjs/core/Meshes/subMesh";
import { BakeGlobals } from "./BakedLightPlugin";

export interface WaterLook {
  alpha: number;
  ripple: number;
  tint: [number, number, number];
  /** 0 = eau claire Poolrooms, 1 = eau noire opaque Réservoir */
  murkiness: number;
}

export interface DynamicRipple {
  x: number;
  z: number;
  t0: number;
  strength: number;
}

export const WaterGlobals = {
  /** Jusqu'à 4 anneaux de rides dynamiques (joueur + Le Sillage + anomalies aquatiques). */
  ripples: [
    { x: 0, z: 0, t0: -99, strength: 0 },
    { x: 0, z: 0, t0: -99, strength: 0 },
    { x: 0, z: 0, t0: -99, strength: 0 },
    { x: 0, z: 0, t0: -99, strength: 0 },
  ] as DynamicRipple[],
  nextRippleIdx: 0,
  addRipple(x: number, z: number, strength = 1): void {
    const slot = this.ripples[this.nextRippleIdx % this.ripples.length]!;
    slot.x = x;
    slot.z = z;
    slot.t0 = BakeGlobals.time;
    slot.strength = strength;
    this.nextRippleIdx = (this.nextRippleIdx + 1) % this.ripples.length;
  },
  reset(): void {
    for (const r of this.ripples) {
      r.t0 = -99;
      r.strength = 0;
    }
  },
};

/**
 * Plugin PBR pour les bassins de STILLWATER :
 * - 4 trains de vagues analytiques inclinant la normale ;
 * - 4 rides concentriques dynamiques (pas du joueur, Le Sillage, anomalies bouillonnantes) ;
 * - Fresnel + réfraction/transparence selon l'angle et la turbidité ;
 * - reflets calculés depuis l'irradiance bakée de la pièce.
 */
export class WaterPlugin extends MaterialPluginBase {
  constructor(
    material: Material,
    readonly look: WaterLook,
  ) {
    super(material, "Water", 300, { WATER: false }, true, true);
  }

  override getClassName(): string {
    return "WaterPlugin";
  }

  override prepareDefines(defines: MaterialDefines, _scene: Scene): void {
    defines["WATER"] = true;
  }

  override getUniforms(): {
    ubo: Array<{ name: string; size: number; type: string }>;
    vertex: string;
    fragment: string;
  } {
    const decl = `
      uniform vec4 waterParams;
      uniform vec4 waterTint;
      uniform vec4 waterRip0;
      uniform vec4 waterRip1;
      uniform vec4 waterRip2;
      uniform vec4 waterRip3;
    `;
    return {
      ubo: [
        { name: "waterParams", size: 4, type: "vec4" },
        { name: "waterTint", size: 4, type: "vec4" },
        { name: "waterRip0", size: 4, type: "vec4" },
        { name: "waterRip1", size: 4, type: "vec4" },
        { name: "waterRip2", size: 4, type: "vec4" },
        { name: "waterRip3", size: 4, type: "vec4" },
      ],
      vertex: "",
      fragment: decl,
    };
  }

  override bindForSubMesh(ubo: UniformBuffer, _scene: Scene, _engine: AbstractEngine, _subMesh: SubMesh): void {
    const t = BakeGlobals.time;
    ubo.updateFloat4("waterParams", t, this.look.murkiness, this.look.ripple, this.look.alpha);
    ubo.updateFloat4("waterTint", this.look.tint[0], this.look.tint[1], this.look.tint[2], BakeGlobals.dreamMix);
    const r = WaterGlobals.ripples;
    ubo.updateFloat4("waterRip0", r[0]!.x, r[0]!.z, r[0]!.t0, r[0]!.strength);
    ubo.updateFloat4("waterRip1", r[1]!.x, r[1]!.z, r[1]!.t0, r[1]!.strength);
    ubo.updateFloat4("waterRip2", r[2]!.x, r[2]!.z, r[2]!.t0, r[2]!.strength);
    ubo.updateFloat4("waterRip3", r[3]!.x, r[3]!.z, r[3]!.t0, r[3]!.strength);
  }

  override getCustomCode(shaderType: string): { [pointName: string]: string } | null {
    if (shaderType !== "fragment") return null;
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `
        #ifdef WATER
        vec2 swWave(vec2 p, vec2 d, float k, float w, float a, float t) {
          return d * (a * k * cos(dot(p, d) * k + w * t));
        }
        vec2 swRing(vec2 p, vec4 rip, float t) {
          float age = t - rip.z;
          if (age < 0.0 || age > 4.2 || rip.w <= 0.001) return vec2(0.0);
          vec2 delta = p - rip.xy;
          float d = length(delta);
          float radius = age * 2.4;
          float env = exp(-abs(d - radius) * 2.2) * exp(-age * 0.85) * rip.w;
          if (d < 0.02 || env < 0.002) return vec2(0.0);
          float phase = (d - radius) * 14.0;
          return (delta / d) * (cos(phase) * env * 0.34);
        }
        vec2 swWaterGrad(vec2 p, float t) {
          vec2 g = swWave(p, vec2(0.95, 0.31), 1.6, 1.2, 0.022, t);
          g += swWave(p, vec2(-0.48, 0.88), 2.8, 1.7, 0.013, t);
          g += swWave(p, vec2(0.22, -0.97), 5.1, 2.4, 0.006, t);
          g += swWave(p, vec2(-0.91, -0.41), 8.6, 3.2, 0.003, t);
          g += swRing(p, waterRip0, t);
          g += swRing(p, waterRip1, t);
          g += swRing(p, waterRip2, t);
          g += swRing(p, waterRip3, t);
          return g;
        }
        #endif
      `,
      CUSTOM_FRAGMENT_UPDATE_ALPHA: `
        #ifdef WATER
        {
          vec2 wg = swWaterGrad(vPositionW.xz, waterParams.x) * waterParams.z;
          normalW = normalize(normalW + vec3(-wg.x, 0.0, -wg.y));
          float wNdV = clamp(dot(normalW, viewDirectionW), 0.0, 1.0);
          float wF = 0.04 + 0.96 * pow(1.0 - wNdV, 4.2);
          float baseA = mix(waterParams.w, 0.96, waterParams.y);
          alpha = mix(baseA, 1.0, clamp(wF * 1.35, 0.0, 1.0));
        }
        #endif
      `,
      CUSTOM_FRAGMENT_BEFORE_FINALCOLORCOMPOSITION: `
        #ifdef WATER
        {
          float wNdV = clamp(dot(normalW, viewDirectionW), 0.0, 1.0);
          float wF = 0.04 + 0.96 * pow(1.0 - wNdV, 4.2);
          vec3 wI = vBake.rgb + vBake2.rgb * bakeFlick(vBake2.a);
          float wL = dot(wI, vec3(0.2126, 0.7152, 0.0722));
          vec3 wLock = vec3(1.0, 0.14, 0.07) * (0.35 + 0.65 * bakeParams.z) * (wL * 1.1 + 0.04);
          wI = mix(wI, vec3(wL * 0.16) + wLock, bakeParams.y);
          vec3 tint = mix(waterTint.rgb, vec3(0.48, 0.85, 0.96), waterTint.a);
          vec3 refl = (wI * 0.58 + tint * 0.22) * bakeParams.x;
          finalEmissive += refl * wF;
        }
        #endif
      `,
    };
  }
}
