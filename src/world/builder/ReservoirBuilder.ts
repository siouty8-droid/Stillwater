import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { Scene } from "@babylonjs/core/scene";
import type { LayoutGrid } from "../layout/LayoutGrid";
import type { ArchMaterials } from "./ArchitectureBuilder";
import type { MeshBatch } from "./MeshBatch";

/** Détails architecturaux de la Strate III : garde-corps industriels des passerelles et grosses conduites. */
export function buildReservoirDetails(scene: Scene, grid: LayoutGrid, mats: ArchMaterials, batch: MeshBatch): void {
  const cs = grid.cellSize;
  const north = grid.roomsById.get("north_catwalk");
  if (north) {
    const rail = MeshBuilder.CreateBox(
      "res_north_rail",
      { width: north.w * cs * 0.85, height: 0.1, depth: 0.1 },
      scene,
    );
    rail.position.set((north.x + north.w * 0.5) * cs, north.floorY + 1.05, (north.z + north.h) * cs - 0.15);
    batch.add(rail, mats.metal);
  }

  const main = grid.roomsById.get("main_reservoir");
  if (main) {
    // Tuyaux hydrauliques monumentaux courant sous le plafond
    for (const off of [1.5, 4.5]) {
      const pipe = MeshBuilder.CreateCylinder(
        `res_main_pipe_${off}`,
        { diameter: 0.52, height: main.w * cs * 0.95, tessellation: 10 },
        scene,
      );
      pipe.rotation.z = Math.PI * 0.5;
      pipe.position.set((main.x + main.w * 0.5) * cs, main.ceilingY - 0.65, (main.z + off) * cs);
      batch.add(pipe, mats.metal);
    }
  }
}
