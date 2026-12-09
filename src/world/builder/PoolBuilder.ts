import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { Scene } from "@babylonjs/core/scene";
import type { LayoutGrid } from "../layout/LayoutGrid";
import type { ArchMaterials } from "./ArchitectureBuilder";
import type { MeshBatch } from "./MeshBatch";

/** Détails architecturaux propres à la Strate I : toboggan muré avec supports, échelles chromées. */
export function buildPoolDetails(scene: Scene, grid: LayoutGrid, mats: ArchMaterials, batch: MeshBatch): void {
  const cs = grid.cellSize;
  const main = grid.roomsById.get("main_pool");
  if (main) {
    // Toboggan aquatique muré encastré contre le mur Est du Grand Bassin, avec piliers de soutien
    const sx = (main.x + main.w) * cs - 1.35;
    const sz = (main.z + 1.15) * cs;
    const chute = MeshBuilder.CreateCylinder("walled_slide", { diameter: 1.18, height: 3.8, tessellation: 14 }, scene);
    chute.position.set(sx, 1.55, sz);
    chute.rotation.z = Math.PI * 0.31;
    batch.add(chute, mats.wallAccent);

    // Bouchon de carrelage blanc qui mure l'embouchure basse du toboggan
    const plug = MeshBuilder.CreateCylinder("walled_slide_plug", { diameter: 1.08, height: 0.22, tessellation: 14 }, scene);
    plug.position.set(sx - 1.5, 0.72, sz);
    plug.rotation.z = Math.PI * 0.31;
    batch.add(plug, mats.wall);

    // Deux colonnes de support métalliques ancrées au fond du bassin
    for (const [ox, h] of [
      [-1.0, 1.05],
      [0.3, 1.75],
    ] as const) {
      const leg = MeshBuilder.CreateCylinder(`slide_leg_${ox}`, { diameter: 0.16, height: h, tessellation: 8 }, scene);
      leg.position.set(sx + ox, h * 0.5, sz);
      batch.add(leg, mats.metal);
    }
  }

  // Barres d'échelle de piscine sur le bord du bassin profond
  const deep = grid.roomsById.get("deep_pool");
  if (deep) {
    for (const gx of [deep.x + 1.5, deep.x + deep.w - 1.5]) {
      const lx = gx * cs;
      const lz = deep.z * cs + 0.25;
      for (const side of [-0.26, 0.26]) {
        const rail = MeshBuilder.CreateCylinder(`pool_rail_${gx}_${side}`, { diameter: 0.06, height: 2.2, tessellation: 8 }, scene);
        rail.position.set(lx + side, 0.1, lz);
        batch.add(rail, mats.metal);
      }
      for (let r = 0; r < 4; r++) {
        const rung = MeshBuilder.CreateCylinder(`pool_rung_${gx}_${r}`, { diameter: 0.045, height: 0.52, tessellation: 8 }, scene);
        rung.position.set(lx, -0.6 + r * 0.38, lz);
        rung.rotation.z = Math.PI * 0.5;
        batch.add(rung, mats.metal);
      }
    }
  }
}
