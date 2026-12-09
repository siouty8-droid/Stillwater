import { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase";
import type { Material } from "@babylonjs/core/Materials/material";
import type { MaterialDefines } from "@babylonjs/core/Materials/materialDefines";
import type { UniformBuffer } from "@babylonjs/core/Materials/uniformBuffer";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { Scene } from "@babylonjs/core/scene";
import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine";
import type { SubMesh } from "@babylonjs/core/Meshes/subMesh";

export const FLICKER_SLOTS = 16;

export const BakeGlobals = {
  intensity: 1.0,
  lockdown: 0.0,
  pulse: 0.0,
  flicker: new Float32Array(FLICKER_SLOTS).fill(1),
  time: 0.0,
  /** Niveau global de l'eau (pour projection de caustiques sur les sols/murs immergés). */
  waterLevel: -100,
  /** Intensité des caustiques sous-marines (0..1). */
  causticsStrength: 0.45,
  /** Dissolution géométrique pour la Fin 5 (0..1). */
  dissolve: 0.0,
  /** Teinte rêveuse (seed LEVEL37 / SUBLIMITY) : 0..1 */
  dreamMix: 0.0,
};

/**
 * Plugin PBR d'éclairage baké sur voxels avec rebonds indirects doux (radiosité Poolrooms),
 * projection de caustiques animées sous la surface de l'eau, et dissolution shader pour la Vraie Fin.
 */
export class BakedLightPlugin extends MaterialPluginBase {
  probe = [0.22, 0.25, 0.27, 1];
  probe2 = [0, 0, 0, 0];
  aoOnDynamic = 0.5;
  /** Multiplicateur de caustiques pour ce matériau (0 sur sols secs et plafonds, 1 sur bassins). */
  causticsMul = 0.35;

  constructor(material: Material) {
    super(material, "BakedLight", 250, { BAKE_ATTRIB: false, BAKE_UNIFORM: false }, true, true);
  }

  override getClassName(): string {
    return "BakedLightPlugin";
  }

  override prepareDefines(defines: MaterialDefines, _scene: Scene, mesh: AbstractMesh): void {
    const m = mesh as Mesh;
    const attr = mesh.isVerticesDataPresent("bake") || !!(m.instancedBuffers && m.instancedBuffers["bake"] !== undefined);
    defines["BAKE_ATTRIB"] = attr;
    defines["BAKE_UNIFORM"] = !attr;
  }

  override getAttributes(attributes: string[], _scene: Scene, mesh: AbstractMesh): void {
    const m = mesh as Mesh;
    if (mesh.isVerticesDataPresent("bake") || !!(m.instancedBuffers && m.instancedBuffers["bake"] !== undefined)) {
      attributes.push("bake", "bake2");
    }
  }

  override getUniforms(): {
    ubo: Array<{ name: string; size: number; type: string }>;
    vertex: string;
    fragment: string;
  } {
    const decl = `
      uniform vec4 bakeParams;
      uniform vec4 bakeExtra;
      uniform vec4 bakeFlickerA;
      uniform vec4 bakeFlickerB;
      uniform vec4 bakeFlickerC;
      uniform vec4 bakeFlickerD;
      uniform vec4 bakeProbe;
      uniform vec4 bakeProbe2;
    `;
    return {
      ubo: [
        { name: "bakeParams", size: 4, type: "vec4" },
        { name: "bakeExtra", size: 4, type: "vec4" },
        { name: "bakeFlickerA", size: 4, type: "vec4" },
        { name: "bakeFlickerB", size: 4, type: "vec4" },
        { name: "bakeFlickerC", size: 4, type: "vec4" },
        { name: "bakeFlickerD", size: 4, type: "vec4" },
        { name: "bakeProbe", size: 4, type: "vec4" },
        { name: "bakeProbe2", size: 4, type: "vec4" },
      ],
      vertex: decl,
      fragment: decl,
    };
  }

  override bindForSubMesh(ubo: UniformBuffer, _scene: Scene, _engine: AbstractEngine, _subMesh: SubMesh): void {
    const g = BakeGlobals;
    const f = g.flicker;
    ubo.updateFloat4("bakeParams", g.intensity, g.lockdown, g.pulse, this.aoOnDynamic);
    ubo.updateFloat4("bakeExtra", g.time, g.waterLevel, g.causticsStrength * this.causticsMul, g.dissolve);
    ubo.updateFloat4("bakeFlickerA", f[0]!, f[1]!, f[2]!, f[3]!);
    ubo.updateFloat4("bakeFlickerB", f[4]!, f[5]!, f[6]!, f[7]!);
    ubo.updateFloat4("bakeFlickerC", f[8]!, f[9]!, f[10]!, f[11]!);
    ubo.updateFloat4("bakeFlickerD", f[12]!, f[13]!, f[14]!, f[15]!);
    ubo.updateFloat4("bakeProbe", this.probe[0]!, this.probe[1]!, this.probe[2]!, this.probe[3]!);
    ubo.updateFloat4("bakeProbe2", this.probe2[0]!, this.probe2[1]!, this.probe2[2]!, this.probe2[3]!);
  }

  override getCustomCode(shaderType: string): { [pointName: string]: string } | null {
    if (shaderType === "vertex") {
      return {
        CUSTOM_VERTEX_DEFINITIONS: `
          #ifdef BAKE_ATTRIB
          attribute vec4 bake;
          attribute vec4 bake2;
          #endif
          varying vec4 vBake;
          varying vec4 vBake2;
        `,
        CUSTOM_VERTEX_MAIN_END: `
          #ifdef BAKE_ATTRIB
          vBake = bake;
          vBake2 = bake2;
          #else
          vBake = bakeProbe;
          vBake2 = bakeProbe2;
          #endif
        `,
      };
    }
    if (shaderType === "fragment") {
      return {
        CUSTOM_FRAGMENT_DEFINITIONS: `
          varying vec4 vBake;
          varying vec4 vBake2;
          float bakeFlick(float slot) {
            int s = int(slot + 0.5);
            vec4 v = s < 4 ? bakeFlickerA : (s < 8 ? bakeFlickerB : (s < 12 ? bakeFlickerC : bakeFlickerD));
            int c = s - (s / 4) * 4;
            return c == 0 ? v.x : (c == 1 ? v.y : (c == 2 ? v.z : v.w));
          }
          float swCaustic(vec2 p, float t) {
            vec2 a = p * 1.45 + vec2(t * 0.55, -t * 0.38);
            vec2 b = p * 2.15 + vec2(-t * 0.42, t * 0.61);
            float w1 = sin(a.x + sin(a.y * 1.3 + t * 0.9));
            float w2 = sin(b.y + cos(b.x * 1.4 - t * 0.7));
            float c = pow(clamp(1.0 - abs(w1 + w2) * 0.45, 0.0, 1.0), 3.0);
            return c;
          }
        `,
        CUSTOM_FRAGMENT_BEFORE_FINALCOLORCOMPOSITION: `
          {
            vec3 bIrr = vBake.rgb + vBake2.rgb * bakeFlick(vBake2.a);
            float bLum = dot(bIrr, vec3(0.2126, 0.7152, 0.0722));
            vec3 lockC = vec3(1.0, 0.14, 0.07) * (0.35 + 0.65 * bakeParams.z) * (bLum * 1.15 + 0.04);
            bIrr = mix(bIrr, vec3(bLum * 0.16) + lockC, bakeParams.y);
            float bDiff = dot(surfaceAlbedo.rgb, vec3(1.0));
            float bBase = max(dot(baseColor.rgb, vec3(1.0)), 1e-3);
            float bMetal = clamp(1.0 - bDiff / bBase, 0.0, 1.0);
            vec3 bAlb = mix(surfaceAlbedo.rgb, baseColor.rgb * 0.55, bMetal);
            finalAmbient += bAlb * bIrr * bakeParams.x * aoOut.ambientOcclusionColor;
            finalDiffuse *= mix(1.0, clamp(vBake.a, 0.0, 1.0), bakeParams.w);

            // Caustiques projetées sur surfaces immergées (ou légèrement éclaboussées)
            float subDepth = bakeExtra.y - vPositionW.y;
            if (subDepth > -0.15 && subDepth < 4.5 && bakeExtra.z > 0.01) {
              float cMask = smoothstep(-0.15, 0.12, subDepth) * (1.0 - smoothstep(2.6, 4.5, subDepth));
              float cVal = swCaustic(vPositionW.xz + vPositionW.y * 0.35, bakeExtra.x);
              finalEmissive += vec3(0.32, 0.86, 0.92) * cVal * cMask * bakeExtra.z * (0.25 + bLum * 0.8);
            }

            // Dissolution géométrique lumineuse (Vraie Fin — Effacement)
            if (bakeExtra.w > 0.001) {
              vec3 gCell = abs(fract(vPositionW * 0.85) - 0.5);
              float edge = 1.0 - smoothstep(0.42, 0.49, max(max(gCell.x, gCell.y), gCell.z));
              vec3 gridGlow = vec3(0.75, 0.95, 1.0) * (1.0 - edge) * 3.5;
              finalEmissive += gridGlow * bakeExtra.w;
              finalAmbient = mix(finalAmbient, vec3(0.96, 0.98, 1.0) * 1.4, bakeExtra.w * bakeExtra.w);
            }
          }
        `,
      };
    }
    return null;
  }
}
