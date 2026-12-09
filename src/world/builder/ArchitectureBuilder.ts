import { VertexBuffer } from "@babylonjs/core/Buffers/buffer";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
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
 * Recalcule des UVs tri-planaires en coordonnées monde (1 répétition = `tileMeters` mètres)
 * afin que les carreaux de céramique, la moquette et le béton gardent une taille constante
 * sans aucun étirement sur les murs, sols, plafonds et piliers.
 */
function applyWorldBoxUvs(mesh: Mesh, tileMeters = 2.0): void {
  mesh.computeWorldMatrix(true);
  const pos = mesh.getVerticesData(VertexBuffer.PositionKind);
  const norm = mesh.getVerticesData(VertexBuffer.NormalKind);
  if (!pos || !norm) return;
  const m = mesh.getWorldMatrix().m;
  const count = pos.length / 3;
  const uvs = new Float32Array(count * 2);
  const inv = 1 / tileMeters;

  for (let i = 0; i < count; i++) {
    const lx = pos[i * 3]!;
    const ly = pos[i * 3 + 1]!;
    const lz = pos[i * 3 + 2]!;
    const wx = lx * m[0]! + ly * m[4]! + lz * m[8]! + m[12]!;
    const wy = lx * m[1]! + ly * m[5]! + lz * m[9]! + m[13]!;
    const wz = lx * m[2]! + ly * m[6]! + lz * m[10]! + m[14]!;

    const nx = Math.abs(norm[i * 3]!);
    const ny = Math.abs(norm[i * 3 + 1]!);
    const nz = Math.abs(norm[i * 3 + 2]!);

    if (ny >= nx && ny >= nz) {
      uvs[i * 2] = wx * inv;
      uvs[i * 2 + 1] = wz * inv;
    } else if (nx >= nz) {
      uvs[i * 2] = wz * inv;
      uvs[i * 2 + 1] = wy * inv;
    } else {
      uvs[i * 2] = wx * inv;
      uvs[i * 2 + 1] = wy * inv;
    }
  }
  mesh.setVerticesData(VertexBuffer.UVKind, uvs, false);
}

/**
 * Construit les sols et plafonds cellule par cellule (pour un baking lumineux par sommet précis
 * et des carreaux uniformes sans étirement), les murs, arches monumentales, rampes et baies.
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

  // 1. Sols, plafonds, piliers et arches par salle
  for (const room of grid.layout.rooms) {
    const rw = room.w * cs;
    const rd = room.h * cs;
    const rcx = (room.x + room.w * 0.5) * cs;
    const rcz = (room.z + room.h * 0.5) * cs;

    // Colliders compacts par salle (1 boîte sol + 1 boîte plafond)
    collision.add(
      makeBox(`col_floor_${room.id}`, rcx, room.floorY - floorT * 0.5, rcz, rw, floorT, rd, CollisionMask.WORLD | CollisionMask.NAV, "floor"),
    );
    collision.add(
      makeBox(`col_ceil_${room.id}`, rcx, room.ceilingY + floorT * 0.5, rcz, rw, floorT, rd, CollisionMask.WORLD, "ceiling"),
    );

    // Géométrie visuelle cellule par cellule (4m x 4m) pour radiosité voxel fine + UVs nets
    for (let gz = room.z; gz < room.z + room.h; gz++) {
      for (let gx = room.x; gx < room.x + room.w; gx++) {
        const cx = (gx + 0.5) * cs;
        const cz = (gz + 0.5) * cs;

        const floorTile = MeshBuilder.CreateBox(`fl_${room.id}_${gx}_${gz}`, { width: cs, height: floorT, depth: cs }, scene);
        floorTile.position.set(cx, room.floorY - floorT * 0.5, cz);
        applyWorldBoxUvs(floorTile, 2.0);
        batch.add(floorTile, room.flooded ? mats.basinFloor : mats.floor);

        const ceilTile = MeshBuilder.CreateBox(`cl_${room.id}_${gx}_${gz}`, { width: cs, height: floorT, depth: cs }, scene);
        ceilTile.position.set(cx, room.ceilingY + floorT * 0.5, cz);
        applyWorldBoxUvs(ceilTile, 2.0);
        batch.add(ceilTile, mats.ceiling);
      }
    }

    // Piliers & arches monumentales dans les salles qui en demandent
    if (room.pillars && room.w >= 4 && room.h >= 3) {
      const h = room.ceilingY - room.floorY;
      for (let gz = room.z + 1; gz < room.z + room.h; gz += 2) {
        for (let gx = room.x + 1; gx < room.x + room.w; gx += 2) {
          const px = gx * cs;
          const pz = gz * cs;
          const pil = MeshBuilder.CreateBox(`pillar_${room.id}_${gx}_${gz}`, { width: 0.62, height: h, depth: 0.62 }, scene);
          pil.position.set(px, room.floorY + h * 0.5, pz);
          applyWorldBoxUvs(pil, 1.8);
          batch.add(pil, mats.pillar);
          collision.add(
            makeBox(`col_pil_${room.id}_${gx}_${gz}`, px, room.floorY + h * 0.5, pz, 0.62, h, 0.62, CollisionMask.WORLD | CollisionMask.NAV, "pillar"),
          );

          // Socle et chapiteau d'arche
          const plinth = MeshBuilder.CreateBox(`plinth_${room.id}_${gx}_${gz}`, { width: 0.78, height: 0.28, depth: 0.78 }, scene);
          plinth.position.set(px, room.floorY + 0.14, pz);
          applyWorldBoxUvs(plinth, 1.8);
          batch.add(plinth, mats.wallAccent);

          // Linteaux d'arche en croix (X et Z) + écoinçons biseautés pour silhouette Poolrooms
          const beamX = MeshBuilder.CreateBox(`archX_${room.id}_${gx}_${gz}`, { width: cs * 1.96, height: 0.44, depth: 0.48 }, scene);
          beamX.position.set(px, room.ceilingY - 0.24, pz);
          applyWorldBoxUvs(beamX, 2.0);
          batch.add(beamX, mats.wallAccent);

          const beamZ = MeshBuilder.CreateBox(`archZ_${room.id}_${gx}_${gz}`, { width: 0.48, height: 0.44, depth: cs * 1.96 }, scene);
          beamZ.position.set(px, room.ceilingY - 0.24, pz);
          applyWorldBoxUvs(beamZ, 2.0);
          batch.add(beamZ, mats.wallAccent);

          for (const sx of [-1, 1]) {
            const corbel = MeshBuilder.CreateBox(`corb_${room.id}_${gx}_${gz}_${sx}`, { width: 0.65, height: 0.42, depth: 0.46 }, scene);
            corbel.position.set(px + sx * 0.52, room.ceilingY - 0.62, pz);
            corbel.rotation.z = sx * 0.62;
            applyWorldBoxUvs(corbel, 2.0);
            batch.add(corbel, mats.pillar);
          }
        }
      }
    }
  }

  // 2. Murs sur les arêtes de grille séparant deux espaces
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
        applyWorldBoxUvs(wall, 2.0);
        const useAccent = (x + z) % 5 === 0;
        batch.add(wall, useAccent ? mats.wallAccent : mats.wall);
        collision.add(
          makeBox(`col_wall_${x}_${z}_${dx}_${dz}`, wx, py, wz, sx, h, sz, CollisionMask.WORLD | CollisionMask.NAV, "wall"),
        );

        // Plinthe turquoise/accent en bas des murs pour un rendu architectural soigné
        const trim = MeshBuilder.CreateBox(
          `trim_${x}_${z}_${dx}_${dz}`,
          { width: alongX ? cs : wallT + 0.05, height: 0.24, depth: alongX ? wallT + 0.05 : cs },
          scene,
        );
        trim.position.set(wx, ca.floorY + 0.12, wz);
        applyWorldBoxUvs(trim, 2.0);
        batch.add(trim, mats.wallAccent);
      }
    }
  }

  // 3. Murets de transition verticale entre salles de floorY différents (hors rampes)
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
        applyWorldBoxUvs(curb, 2.0);
        batch.add(curb, mats.wallAccent);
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
