import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { Material } from "@babylonjs/core/Materials/material";
import type { Scene } from "@babylonjs/core/scene";
import { CollisionMask, makeBox } from "../../physics/Collider";
import type { CollisionWorld } from "../../physics/CollisionWorld";
import type { LayoutGrid } from "../layout/LayoutGrid";
import type { DoorDef } from "../layout/types";
import type { MeshBatch } from "./MeshBatch";

export interface BuiltDoorSlot {
  def: DoorDef;
  cx: number;
  cy: number;
  cz: number;
  alongX: boolean;
  width: number;
  height: number;
}

/**
 * Construit les chambranles, impostes supérieures et murs latéraux encadrant chaque porte.
 */
export function buildDoorFrames(
  scene: Scene,
  grid: LayoutGrid,
  wallMat: Material,
  frameMat: Material,
  batch: MeshBatch,
  collision: CollisionWorld,
): BuiltDoorSlot[] {
  const cs = grid.cellSize;
  const doorW = 1.48;
  const doorH = 2.45;
  const wallT = 0.24;
  const slots: BuiltDoorSlot[] = [];

  for (const d of grid.layout.doors) {
    const ca = grid.get(d.ax, d.az);
    const cb = grid.get(d.bx, d.bz);
    const floorY = Math.max(ca?.floorY ?? 0, cb?.floorY ?? 0);
    const ceilY = Math.max(ca?.ceilingY ?? 3.6, cb?.ceilingY ?? 3.6);

    const dz = d.bz - d.az;
    const alongX = Math.abs(dz) > 0; // mur orienté selon X si séparation en Z

    const cx = ((d.ax + d.bx + 1) * 0.5) * cs;
    const cz = ((d.az + d.bz + 1) * 0.5) * cs;

    slots.push({ def: d, cx, cy: floorY, cz, alongX, width: doorW, height: doorH });

    const sideLen = (cs - doorW) * 0.5;
    const wallH = Math.max(0.5, ceilY - floorY);
    const topH = Math.max(0.2, wallH - doorH);

    // Deux montants muraux de chaque côté de la baie
    for (const sign of [-1, 1]) {
      const off = sign * (doorW * 0.5 + sideLen * 0.5);
      const sx = alongX ? sideLen : wallT;
      const sz = alongX ? wallT : sideLen;
      const px = alongX ? cx + off : cx;
      const pz = alongX ? cz : cz + off;
      const py = floorY + wallH * 0.5;

      const side = MeshBuilder.CreateBox(`${d.id}_side_${sign}`, { width: sx, height: wallH, depth: sz }, scene);
      side.position.set(px, py, pz);
      batch.add(side, wallMat);
      collision.add(makeBox(`col_${d.id}_s${sign}`, px, py, pz, sx, wallH, sz, CollisionMask.WORLD | CollisionMask.NAV));
    }

    // Imposte au-dessus de la porte
    const topSx = alongX ? doorW : wallT;
    const topSz = alongX ? wallT : doorW;
    const topPy = floorY + doorH + topH * 0.5;
    const topMesh = MeshBuilder.CreateBox(`${d.id}_top`, { width: topSx, height: topH, depth: topSz }, scene);
    topMesh.position.set(cx, topPy, cz);
    batch.add(topMesh, wallMat);
    collision.add(makeBox(`col_${d.id}_top`, cx, topPy, cz, topSx, topH, topSz, CollisionMask.WORLD | CollisionMask.NAV));

    // Cadre métallique
    const jambThick = 0.09;
    for (const sign of [-1, 1]) {
      const off = sign * (doorW * 0.5 - jambThick * 0.5);
      const j = MeshBuilder.CreateBox(
        `${d.id}_jamb_${sign}`,
        { width: alongX ? jambThick : wallT + 0.06, height: doorH, depth: alongX ? wallT + 0.06 : jambThick },
        scene,
      );
      j.position.set(alongX ? cx + off : cx, floorY + doorH * 0.5, alongX ? cz : cz + off);
      batch.add(j, frameMat);
    }
  }

  return slots;
}
