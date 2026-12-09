import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { Material } from "@babylonjs/core/Materials/material";
import type { Scene } from "@babylonjs/core/scene";
import { CollisionMask, makeBox } from "../../physics/Collider";
import type { CollisionWorld } from "../../physics/CollisionWorld";
import type { LayoutGrid } from "../layout/LayoutGrid";
import type { MeshBatch } from "./MeshBatch";
import { buildDoorFrames, type BuiltDoorSlot } from "./DoorFrameBuilder";
import { buildRamps } from "./StairBuilder";

export interface ArchMaterials {
  wall: Material;
  wallAccent: Material;
  floor: Material;
  basinFloor: Material;
  ceiling: Material;
  pillar: Material;
  metal: Material;
}

export interface BuiltArchitecture {
  doorSlots: BuiltDoorSlot[];
}

/**
 * Construit les sols, plafonds, murs périmétriques/internes, marches de bordure de bassins,
 * arches/piliers, rampes et cadres de portes à partir de la grille LayoutGrid.
 */
export function buildBaseArchitecture(
  scene: Scene,
  grid: LayoutGrid,
  mats: ArchMaterials,
  batch: MeshBatch,
  collision: CollisionWorld,
): BuiltArchitecture {
  const cs = grid.cellSize;
  const wallT = 0.24;
  const floorT = 0.3;

  // 1. Sols et plafonds par salle (optimisé par rectangle de salle)
  for (const room of grid.layout.rooms) {
    const rw = room.w * cs;
    const rd = room.h * cs;
    const cx = (room.x + room.w * 0.5) * cs;
    const cz = (room.z + room.h * 0.5) * cs;

    const floorMesh = MeshBuilder.CreateBox(`floor_${room.id}`, { width: rw, height: floorT, depth: rd }, scene);
    floorMesh.position.set(cx, room.floorY - floorT * 0.5, cz);
    batch.add(floorMesh, room.flooded ? mats.basinFloor : mats.floor);
    collision.add(
      makeBox(`col_floor_${room.id}`, cx, room.floorY - floorT * 0.5, cz, rw, floorT, rd, CollisionMask.WORLD | CollisionMask.NAV, "floor"),
    );

    const ceilMesh = MeshBuilder.CreateBox(`ceil_${room.id}`, { width: rw, height: floorT, depth: rd }, scene);
    ceilMesh.position.set(cx, room.ceilingY + floorT * 0.5, cz);
    batch.add(ceilMesh, mats.ceiling);
    collision.add(
      makeBox(`col_ceil_${room.id}`, cx, room.ceilingY + floorT * 0.5, cz, rw, floorT, rd, CollisionMask.WORLD, "ceiling"),
    );

    // Piliers & arches monumentales dans les salles qui en demandent
    if (room.pillars && room.w >= 4 && room.h >= 3) {
      const h = room.ceilingY - room.floorY;
      for (let gz = room.z + 1; gz < room.z + room.h; gz += 2) {
        for (let gx = room.x + 1; gx < room.x + room.w; gx += 2) {
          const px = gx * cs;
          const pz = gz * cs;
          const pil = MeshBuilder.CreateBox(`pillar_${room.id}_${gx}_${gz}`, { width: 0.58, height: h, depth: 0.58 }, scene);
          pil.position.set(px, room.floorY + h * 0.5, pz);
          batch.add(pil, mats.pillar);
          collision.add(
            makeBox(`col_pil_${room.id}_${gx}_${gz}`, px, room.floorY + h * 0.5, pz, 0.58, h, 0.58, CollisionMask.WORLD | CollisionMask.NAV, "pillar"),
          );

          // Linteau d'arche supérieur reliant les piliers
          const beam = MeshBuilder.CreateBox(`arch_${room.id}_${gx}_${gz}`, { width: cs * 1.9, height: 0.42, depth: 0.46 }, scene);
          beam.position.set(px, room.ceilingY - 0.24, pz);
          batch.add(beam, mats.wallAccent);
        }
      }
    }
  }

  // 2. Murs sur les arêtes de grille qui séparent une salle du vide ou d'une autre salle
  const visitedEdges = new Set<string>();
  const dirs: Array<[number, number]> = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  for (let z = 0; z < grid.depth; z++) {
    for (let x = 0; x < grid.width; x++) {
      const ca = grid.get(x, z);
      if (!ca || !ca.roomId) continue;

      for (const [dx, dz] of dirs) {
        const nx = x + dx;
        const nz = z + dz;
        const key = x < nx || (x === nx && z < nz) ? `${x},${z}|${nx},${nz}` : `${nx},${nz}|${x},${z}`;
        if (visitedEdges.has(key)) continue;

        if (!grid.needsWall(x, z, nx, nz)) continue;
        visitedEdges.add(key);

        const cb = grid.get(nx, nz);
        const minY = Math.min(ca.floorY, cb?.roomId ? cb.floorY : ca.floorY) - 0.1;
        const maxY = Math.max(ca.ceilingY, cb?.roomId ? cb.ceilingY : ca.ceilingY) + 0.1;
        const h = maxY - minY;
        const alongX = dz !== 0;

        const wx = ((x + nx + 1) * 0.5) * cs;
        const wz = ((z + nz + 1) * 0.5) * cs;
        const sx = alongX ? cs + wallT : wallT;
        const sz = alongX ? wallT : cs + wallT;
        const py = minY + h * 0.5;

        const wall = MeshBuilder.CreateBox(`wall_${x}_${z}_${dx}_${dz}`, { width: sx, height: h, depth: sz }, scene);
        wall.position.set(wx, py, wz);
        const useAccent = (x + z) % 5 === 0;
        batch.add(wall, useAccent ? mats.wallAccent : mats.wall);
        collision.add(
          makeBox(`col_wall_${x}_${z}_${dx}_${dz}`, wx, py, wz, sx, h, sz, CollisionMask.WORLD | CollisionMask.NAV, "wall"),
        );
      }
    }
  }

  // 3. Murets de transition verticale là où deux salles adjacentes ont des floorY différents (hors rampes)
  const rampCoords = new Set(grid.layout.ramps.map((r) => `${r.x},${r.z}`));
  for (let z = 0; z < grid.depth; z++) {
    for (let x = 0; x < grid.width; x++) {
      const ca = grid.get(x, z);
      if (!ca || !ca.roomId) continue;
      for (const [dx, dz] of [
        [1, 0],
        [0, 1],
      ] as const) {
        const nx = x + dx;
        const nz = z + dz;
        const cb = grid.get(nx, nz);
        if (!cb || !cb.roomId || ca.roomId === cb.roomId) continue;
        if (Math.abs(ca.floorY - cb.floorY) < 0.15) continue;
        const lowY = Math.min(ca.floorY, cb.floorY);
        const highY = Math.max(ca.floorY, cb.floorY);
        const h = highY - lowY;
        const alongX = dz !== 0;
        const wx = ((x + nx + 1) * 0.5) * cs;
        const wz = ((z + nz + 1) * 0.5) * cs;
        const sx = alongX ? cs : 0.2;
        const sz = alongX ? 0.2 : cs;
        const curb = MeshBuilder.CreateBox(`curb_${x}_${z}_${nx}_${nz}`, { width: sx, height: h, depth: sz }, scene);
        curb.position.set(wx, lowY + h * 0.5, wz);
        batch.add(curb, mats.wallAccent);
        // Si ce n'est pas une cellule de rampe, ajouter un collider sur la marche si haute (>0.5m)
        if (h > 0.5 && !rampCoords.has(`${x},${z}`) && !rampCoords.has(`${nx},${nz}`)) {
          collision.add(makeBox(`col_curb_${x}_${z}_${nx}_${nz}`, wx, lowY + h * 0.5, wz, sx, h, sz, CollisionMask.WORLD | CollisionMask.NAV));
        }
      }
    }
  }

  // 4. Rampes & escaliers
  buildRamps(scene, grid.layout.ramps, cs, mats.wallAccent, batch, collision);

  // 5. Baies et chambranles de portes
  const doorSlots = buildDoorFrames(scene, grid, mats.wall, mats.metal, batch, collision);

  return { doorSlots };
}
