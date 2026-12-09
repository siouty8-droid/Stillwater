import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { Scene } from "@babylonjs/core/scene";
import type { LayoutGrid } from "../layout/LayoutGrid";
import type { ArchMaterials } from "./ArchitectureBuilder";
import type { MeshBatch } from "./MeshBatch";

/** Détails architecturaux de la Strate II : tuyauteries de plafond, baies serveurs condamnées. */
export function buildAnnexeDetails(scene: Scene, grid: LayoutGrid, mats: ArchMaterials, batch: MeshBatch): void {
  const cs = grid.cellSize;
  const loop = grid.roomsById.get("north_loop");
  if (loop) {
    const pipe = MeshBuilder.CreateCylinder(
      "annexe_overhead_pipe",
      { diameter: 0.22, height: loop.w * cs * 0.9, tessellation: 8 },
      scene,
    );
    pipe.rotation.z = Math.PI * 0.5;
    pipe.position.set((loop.x + loop.w * 0.5) * cs, loop.ceilingY - 0.28, (loop.z + 0.4) * cs);
    batch.add(pipe, mats.metal);
  }

  const servers = grid.roomsById.get("central_servers");
  if (servers) {
    for (let i = 0; i < 4; i++) {
      const rack = MeshBuilder.CreateBox(`server_rack_${i}`, { width: 0.85, height: 2.3, depth: 0.9 }, scene);
      rack.position.set((servers.x + 1.2 + i * 0.95) * cs, 1.15, (servers.z + 1.4) * cs);
      batch.add(rack, mats.metal);
    }
  }
}
