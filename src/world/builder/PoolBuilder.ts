import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { Scene } from "@babylonjs/core/scene";
import type { LayoutGrid } from "../layout/LayoutGrid";
import type { ArchMaterials } from "./ArchitectureBuilder";
import type { MeshBatch } from "./MeshBatch";

/** Détails architecturaux propres à la Strate I : toboggan muré, rebords de bassin, échelles chromées. */
export function buildPoolDetails(scene: Scene, grid: LayoutGrid, mats: ArchMaterials, batch: MeshBatch): void {
  const cs = grid.cellSize;
  const main = grid.roomsById.get("main_pool");
  if (main) {
    // Toboggan aquatique muré (icône Poolrooms liminale) dans un coin du bassin central
    const sx = (main.x + main.w - 0.6) * cs;
    const sz = (main.z + 0.6) * cs;
    const chute = MeshBuilder.CreateCylinder("walled_slide", { diameter: 1.15, height: 3.6, tessellation: 12 }, scene);
    chute.position.set(sx, 1.5, sz);
    chute.rotation.z = Math.PI * 0.28;
    chute.rotation.y = Math.PI * 0.25;
    batch.add(chute, mats.wallAccent);

    // Plug de béton/carrelage qui mure l'intérieur du toboggan
    const plug = MeshBuilder.CreateCylinder("walled_slide_plug", { diameter: 1.05, height: 0.25, tessellation: 12 }, scene);
    plug.position.set(sx - 0.7, 0.85, sz + 0.4);
    plug.rotation.z = Math.PI * 0.28;
    plug.rotation.y = Math.PI * 0.25;
    batch.add(plug, mats.wall);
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
