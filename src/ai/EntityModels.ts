import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { Scene } from "@babylonjs/core/scene";
import type { MaterialLibrary } from "../render/materials/MaterialLibrary";

export interface BuiltEntityModel {
  root: TransformNode;
  parts: TransformNode[];
}

/**
 * Modèles 3D 100% procéduraux et non-humanoïdes pour les 3 entités de STILLWATER.
 */
export function buildRippleModel(scene: Scene, mats: MaterialLibrary): BuiltEntityModel {
  const root = new TransformNode("entity_ripple", scene);
  const parts: TransformNode[] = [];

  const hydroMat = mats.getSolid(scene, "ripple_hydro", new Color3(0.08, 0.34, 0.42), 0.12, 0.08, {
    alpha: 0.46,
    emissive: new Color3(0.05, 0.25, 0.32),
  }).material;
  const bubbleMat = mats.getSolid(scene, "ripple_bubble", new Color3(0.03, 0.08, 0.12), 0.2, 0.12, { alpha: 0.78 }).material;

  // Corps hydro-organique bas et allongé
  const core = MeshBuilder.CreateSphere("ripple_core", { diameterX: 1.35, diameterY: 0.48, diameterZ: 1.85, segments: 14 }, scene);
  core.position.y = 0.28;
  core.material = hydroMat;
  core.parent = root;
  core.isPickable = false;
  parts.push(core);

  // Anneaux de vagues concentriques autour de la créature
  for (let i = 0; i < 3; i++) {
    const ring = MeshBuilder.CreateTorus(`ripple_ring_${i}`, { diameter: 1.4 + i * 0.65, thickness: 0.06, tessellation: 22 }, scene);
    ring.position.y = 0.12;
    ring.material = hydroMat;
    ring.parent = root;
    ring.isPickable = false;
    parts.push(ring);
  }

  // Bulles sombres remontantes
  for (let i = 0; i < 6; i++) {
    const b = MeshBuilder.CreateSphere(`ripple_b_${i}`, { diameter: 0.16 + (i % 3) * 0.05, segments: 8 }, scene);
    b.position.set(Math.cos(i) * 0.55, 0.35 + (i % 3) * 0.2, Math.sin(i) * 0.55);
    b.material = bubbleMat;
    b.parent = root;
    b.isPickable = false;
    parts.push(b);
  }

  return { root, parts };
}

export function buildEchoModel(scene: Scene, mats: MaterialLibrary): BuiltEntityModel {
  const root = new TransformNode("entity_echo", scene);
  const parts: TransformNode[] = [];

  const voidMat = mats.getSolid(scene, "echo_void", new Color3(0.04, 0.03, 0.08), 0.2, 0.3).material;
  const shardMat = mats.getSolid(scene, "echo_shard", new Color3(0.84, 0.94, 0.96), 0.15, 0.22).material;
  const glowMat = mats.emissive.get(scene, "echo_glow", new Color3(0.75, 0.25, 0.98), 1.6);

  // Sphère creuse vibrante au centre
  const sphere = MeshBuilder.CreateTorus("echo_sphere", { diameter: 0.92, thickness: 0.16, tessellation: 20 }, scene);
  sphere.position.y = 1.45;
  sphere.material = voidMat;
  sphere.parent = root;
  sphere.isPickable = false;
  parts.push(sphere);

  const eye = MeshBuilder.CreateSphere("echo_core_glow", { diameter: 0.36, segments: 10 }, scene);
  eye.position.y = 1.45;
  eye.material = glowMat;
  eye.parent = root;
  eye.isPickable = false;
  parts.push(eye);

  // Fragments de carrelage flottants en orbite
  for (let i = 0; i < 10; i++) {
    const shard = MeshBuilder.CreateBox(`echo_shard_${i}`, { width: 0.26, height: 0.26, depth: 0.06 }, scene);
    const a = (i / 10) * Math.PI * 2;
    shard.position.set(Math.cos(a) * 0.78, 1.15 + (i % 3) * 0.32, Math.sin(a) * 0.78);
    shard.material = i % 3 === 0 ? glowMat : shardMat;
    shard.parent = root;
    shard.isPickable = false;
    parts.push(shard);
  }

  return { root, parts };
}

export function buildColumnModel(scene: Scene, mats: MaterialLibrary): BuiltEntityModel {
  const root = new TransformNode("entity_column", scene);
  const parts: TransformNode[] = [];

  // Noir mat absolu (zéro reflet spéculaire)
  const matteBlack = mats.getSolid(scene, "column_matte_black", new Color3(0.008, 0.008, 0.01), 0.0, 1.0, {
    probe: [0, 0, 0, 1],
  }).material;
  matteBlack.unlit = true;

  const slitMat = mats.emissive.get(scene, "column_slit", new Color3(0.96, 0.98, 1.0), 2.4);

  // Silhouette architecturale haute (3.2m) ressemblant à un pilier de soutien quand elle se fige
  const shaft = MeshBuilder.CreateBox("column_shaft", { width: 0.56, height: 3.15, depth: 0.56 }, scene);
  shaft.position.y = 1.575;
  shaft.material = matteBlack;
  shaft.parent = root;
  shaft.isPickable = false;
  parts.push(shaft);

  // Chapiteau fin et base
  const cap = MeshBuilder.CreateBox("column_cap", { width: 0.68, height: 0.16, depth: 0.68 }, scene);
  cap.position.y = 3.12;
  cap.material = matteBlack;
  cap.parent = root;
  cap.isPickable = false;

  // Fente verticale blanche très fine (s'allume quand elle est en chasse)
  const slit = MeshBuilder.CreateBox("column_slit", { width: 0.035, height: 1.55, depth: 0.59 }, scene);
  slit.position.y = 1.75;
  slit.material = slitMat;
  slit.parent = root;
  slit.isPickable = false;
  parts.push(slit);

  return { root, parts };
}
