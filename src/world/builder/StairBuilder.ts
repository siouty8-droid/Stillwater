import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { Material } from "@babylonjs/core/Materials/material";
import type { Scene } from "@babylonjs/core/scene";
import { CollisionMask, type RampCollider } from "../../physics/Collider";
import type { CollisionWorld } from "../../physics/CollisionWorld";
import type { RampDef } from "../layout/types";
import type { MeshBatch } from "./MeshBatch";

/**
 * Construit les rampes / escaliers carrelés ou métalliques reliant deux niveaux
 * et ajoute leur RampCollider exact pour la physique et la navmesh.
 */
export function buildRamps(
  scene: Scene,
  ramps: readonly RampDef[],
  cellSize: number,
  mat: Material,
  batch: MeshBatch,
  collision: CollisionWorld,
): void {
  const steps = 6;
  for (const r of ramps) {
    const minX = r.x * cellSize;
    const maxX = (r.x + 1) * cellSize;
    const minZ = r.z * cellSize;
    const maxZ = (r.z + 1) * cellSize;

    const col: RampCollider = {
      id: `col_${r.id}`,
      kind: "ramp",
      minX,
      maxX,
      minZ,
      maxZ,
      yLow: r.yLow,
      yHigh: r.yHigh,
      slopeDir: r.slopeDir,
      mask: CollisionMask.WORLD | CollisionMask.NAV,
      enabled: true,
      tag: "ramp",
    };
    collision.add(col);

    // Marches visuelles alignées sur la pente
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const tm = (t0 + t1) * 0.5;
      const yTop = r.yLow + (r.yHigh - r.yLow) * tm;
      const h = Math.max(0.15, yTop - r.yLow + 0.18);

      let sx = cellSize * 0.92;
      let sz = cellSize * 0.92;
      let cx = (minX + maxX) * 0.5;
      let cz = (minZ + maxZ) * 0.5;

      if (r.slopeDir === "+x" || r.slopeDir === "-x") {
        sx = cellSize / steps + 0.02;
        const frac = r.slopeDir === "+x" ? tm : 1 - tm;
        cx = minX + frac * cellSize;
      } else {
        sz = cellSize / steps + 0.02;
        const frac = r.slopeDir === "+z" ? tm : 1 - tm;
        cz = minZ + frac * cellSize;
      }

      const stepMesh = MeshBuilder.CreateBox(`${r.id}_s${i}`, { width: sx, height: h, depth: sz }, scene);
      stepMesh.position.set(cx, yTop - h * 0.5, cz);
      batch.add(stepMesh, mat);
    }
  }
}
