import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { Scene } from "@babylonjs/core/scene";
import type { MaterialLibrary } from "../../render/materials/MaterialLibrary";

export function createSignPlate(
  scene: Scene,
  mats: MaterialLibrary,
  name: string,
  title: string,
  subtitle: string,
  bg: string,
  fg: string,
  accent: string,
  width = 1.65,
  height = 0.62,
): Mesh {
  const tex = mats.decals.createSignTexture(scene, title, subtitle, bg, fg, accent);
  const mat = new PBRMaterial(`sign_mat_${name}`, scene);
  mat.albedoTexture = tex;
  mat.emissiveTexture = tex;
  mat.emissiveColor = new Color3(0.75, 0.75, 0.75);
  mat.unlit = true;
  mat.backFaceCulling = false;

  const mesh = MeshBuilder.CreatePlane(name, { width, height }, scene);
  mesh.material = mat;
  mesh.isPickable = false;
  return mesh;
}

export function createCodeDecal(
  scene: Scene,
  mats: MaterialLibrary,
  name: string,
  label: string,
  digit: number,
): Mesh {
  const tex = mats.decals.createCodeDecalTexture(scene, label, digit);
  const mat = new PBRMaterial(`code_mat_${name}`, scene);
  mat.albedoTexture = tex;
  mat.emissiveTexture = tex;
  mat.emissiveColor = new Color3(0.85, 0.95, 0.95);
  mat.unlit = true;
  mat.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHABLEND;
  mat.backFaceCulling = false;

  const mesh = MeshBuilder.CreatePlane(name, { width: 1.0, height: 0.5 }, scene);
  mesh.material = mat;
  mesh.isPickable = false;
  return mesh;
}
