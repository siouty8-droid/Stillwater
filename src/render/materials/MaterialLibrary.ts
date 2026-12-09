import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { Scene } from "@babylonjs/core/scene";
import { BakedLightPlugin } from "../BakedLightPlugin";
import { WaterPlugin, type WaterLook } from "../WaterPlugin";
import type { ProceduralTextureId } from "../textures/TexCanvas";
import { TextureCache } from "../textures/TextureCache";
import { DecalAtlas } from "../textures/DecalAtlas";
import { EmissiveMaterials } from "./EmissiveMaterials";

export interface ManagedMaterial {
  material: PBRMaterial;
  baked: BakedLightPlugin;
  water?: WaterPlugin;
}

export class MaterialLibrary {
  readonly textures = new TextureCache();
  readonly decals = new DecalAtlas();
  readonly emissive = new EmissiveMaterials();
  private materials = new Map<string, ManagedMaterial>();

  async getTextured(
    scene: Scene,
    key: string,
    texId: ProceduralTextureId,
    opts?: {
      size?: number;
      seed?: number;
      uScale?: number;
      vScale?: number;
      metallic?: number;
      roughness?: number;
      tint?: Color3;
      doubleSided?: boolean;
    },
  ): Promise<ManagedMaterial> {
    const existing = this.materials.get(key);
    if (existing) return existing;

    const triple = await this.textures.getSet(
      scene,
      texId,
      opts?.size ?? 256,
      opts?.seed ?? 37,
      opts?.uScale ?? 1,
      opts?.vScale ?? 1,
    );

    const mat = new PBRMaterial(`mat_${key}`, scene);
    mat.albedoTexture = triple.albedo;
    mat.bumpTexture = triple.normal;
    mat.bumpTexture.level = 0.65;
    mat.metallicTexture = triple.roughness;
    mat.useRoughnessFromMetallicTextureGreen = true;
    mat.useMetallnessFromMetallicTextureBlue = false;
    mat.metallic = opts?.metallic ?? 0.05;
    mat.roughness = opts?.roughness ?? 0.85;
    if (opts?.tint) mat.albedoColor = opts.tint;
    if (opts?.doubleSided) mat.backFaceCulling = false;

    const baked = new BakedLightPlugin(mat);
    const entry: ManagedMaterial = { material: mat, baked };
    this.materials.set(key, entry);
    return entry;
  }

  getSolid(
    scene: Scene,
    key: string,
    color: Color3,
    metallic = 0.08,
    roughness = 0.55,
    opts?: { alpha?: number; doubleSided?: boolean; emissive?: Color3; probe?: [number, number, number, number] },
  ): ManagedMaterial {
    const existing = this.materials.get(key);
    if (existing) return existing;

    const mat = new PBRMaterial(`solid_${key}`, scene);
    mat.albedoColor = color;
    mat.metallic = metallic;
    mat.roughness = roughness;
    if (opts?.emissive) mat.emissiveColor = opts.emissive;
    if (opts?.alpha !== undefined && opts.alpha < 1) {
      mat.alpha = opts.alpha;
      mat.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHABLEND;
      mat.needDepthPrePass = false;
    }
    if (opts?.doubleSided) mat.backFaceCulling = false;

    const baked = new BakedLightPlugin(mat);
    if (opts?.probe) baked.probe = [...opts.probe];
    const entry: ManagedMaterial = { material: mat, baked };
    this.materials.set(key, entry);
    return entry;
  }

  getWater(scene: Scene, key: string, look: WaterLook): ManagedMaterial {
    const existing = this.materials.get(key);
    if (existing) return existing;

    const mat = new PBRMaterial(`water_${key}`, scene);
    mat.albedoColor = new Color3(look.tint[0], look.tint[1], look.tint[2]);
    mat.metallic = 0.05;
    mat.roughness = 0.08;
    mat.alpha = look.alpha;
    mat.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHABLEND;
    mat.backFaceCulling = false;

    const baked = new BakedLightPlugin(mat);
    baked.probe = [0.45, 0.58, 0.62, 1];
    const water = new WaterPlugin(mat, look);
    const entry: ManagedMaterial = { material: mat, baked, water };
    this.materials.set(key, entry);
    return entry;
  }

  dispose(): void {
    for (const entry of this.materials.values()) {
      entry.material.dispose(false, false);
    }
    this.materials.clear();
    this.emissive.dispose();
    this.decals.dispose();
    this.textures.dispose();
  }
}
