import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { Scene } from "@babylonjs/core/scene";

export class EmissiveMaterials {
  private map = new Map<string, PBRMaterial>();

  get(scene: Scene, name: string, color: Color3, intensity = 1.6): PBRMaterial {
    const existing = this.map.get(name);
    if (existing) return existing;
    const mat = new PBRMaterial(`emissive_${name}`, scene);
    mat.albedoColor = color.scale(0.35);
    mat.emissiveColor = color.scale(intensity);
    mat.metallic = 0.05;
    mat.roughness = 0.3;
    mat.unlit = true;
    this.map.set(name, mat);
    return mat;
  }

  dispose(): void {
    for (const m of this.map.values()) m.dispose();
    this.map.clear();
  }
}
