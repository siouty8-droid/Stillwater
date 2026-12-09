import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexBuffer } from "@babylonjs/core/Buffers/buffer";
import type { LayoutGrid } from "../layout/LayoutGrid";
import type { StratumTheme } from "../themes";
import { VoxelGrid } from "./VoxelGrid";

export interface BakedPointLight {
  x: number;
  y: number;
  z: number;
  r: number;
  g: number;
  b: number;
  radius: number;
  slot: number;
}

/**
 * Calcule l'éclairage indirect (2 rebonds de radiosité voxel) et écrit les attributs
 * `bake` et `bake2` par sommet sur tous les meshes statiques.
 */
export class LightBaker {
  readonly voxels: VoxelGrid;

  constructor(
    private readonly grid: LayoutGrid,
    private readonly theme: StratumTheme,
    private readonly lights: BakedPointLight[],
  ) {
    this.voxels = new VoxelGrid(grid);
    this.bakeVoxels();
  }

  private bakeVoxels(): void {
    const v = this.voxels;
    const [ar, ag, ab] = this.theme.ambientRgb;
    const total = v.nx * v.ny * v.nz;

    // 1. Ambiance de base + lumière directe des luminaires
    for (let y = 0; y < v.ny; y++) {
      const wy = v.minY + y * v.step;
      for (let z = 0; z < v.nz; z++) {
        const wz = z * v.step;
        for (let x = 0; x < v.nx; x++) {
          const wx = x * v.step;
          const idx = v.index(x, y, z);
          const cell = this.grid.worldToCell(wx, wz);
          const room = cell?.roomId ? this.grid.roomsById.get(cell.roomId) : null;
          const skyBoost = room?.skylight ? 0.24 : 0;

          let dr = ar + skyBoost * this.theme.lightRgb[0];
          let dg = ag + skyBoost * this.theme.lightRgb[1];
          let db = ab + skyBoost * this.theme.lightRgb[2];
          let fr = 0;
          let fg = 0;
          let fb = 0;
          let slot = room ? room.lightSlot : 0;

          for (const l of this.lights) {
            const dx = wx - l.x;
            const dy = wy - l.y;
            const dz = wz - l.z;
            const distSq = dx * dx + dy * dy + dz * dz;
            const radSq = l.radius * l.radius;
            if (distSq >= radSq) continue;
            const dist = Math.sqrt(distSq);
            const att = Math.pow(1 - dist / l.radius, 1.8);
            if (l.slot === 0) {
              dr += l.r * att;
              dg += l.g * att;
              db += l.b * att;
            } else {
              fr += l.r * att;
              fg += l.g * att;
              fb += l.b * att;
              if (att > 0.15) slot = l.slot;
            }
          }

          v.directR[idx] = dr;
          v.directG[idx] = dg;
          v.directB[idx] = db;
          v.flickR[idx] = fr;
          v.flickG[idx] = fg;
          v.flickB[idx] = fb;
          v.flickSlot[idx] = slot;
        }
      }
    }

    // 2. Deux passes de diffusion (radiosité douce Poolrooms)
    const tmpR = new Float32Array(total);
    const tmpG = new Float32Array(total);
    const tmpB = new Float32Array(total);
    const dirs: Array<[number, number, number]> = [
      [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
    ];

    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < v.ny; y++) {
        for (let z = 0; z < v.nz; z++) {
          for (let x = 0; x < v.nx; x++) {
            const idx = v.index(x, y, z);
            let sr = v.directR[idx]! * 2.2;
            let sg = v.directG[idx]! * 2.2;
            let sb = v.directB[idx]! * 2.2;
            let w = 2.2;
            for (const [ox, oy, oz] of dirs) {
              const nx = x + ox;
              const ny = y + oy;
              const nz = z + oz;
              if (!v.inBounds(nx, ny, nz)) continue;
              const nIdx = v.index(nx, ny, nz);
              const nw = v.solid[nIdx] ? 0.25 : 0.7;
              sr += v.directR[nIdx]! * nw;
              sg += v.directG[nIdx]! * nw;
              sb += v.directB[nIdx]! * nw;
              w += nw;
            }
            tmpR[idx] = sr / w;
            tmpG[idx] = sg / w;
            tmpB[idx] = sb / w;
          }
        }
      }
      v.directR.set(tmpR);
      v.directG.set(tmpG);
      v.directB.set(tmpB);
    }
  }

  /** Écrit les attributs `bake` et `bake2` sur les sommets d'un mesh statique. */
  applyToMesh(mesh: Mesh): void {
    const pos = mesh.getVerticesData(VertexBuffer.PositionKind);
    const norm = mesh.getVerticesData(VertexBuffer.NormalKind);
    if (!pos) return;

    mesh.computeWorldMatrix(true);
    const wm = mesh.getWorldMatrix();
    const m = wm.m;
    const count = pos.length / 3;
    const bake = new Float32Array(count * 4);
    const bake2 = new Float32Array(count * 4);

    for (let i = 0; i < count; i++) {
      const lx = pos[i * 3]!;
      const ly = pos[i * 3 + 1]!;
      const lz = pos[i * 3 + 2]!;
      const wx = lx * m[0]! + ly * m[4]! + lz * m[8]! + m[12]!;
      const wy = lx * m[1]! + ly * m[5]! + lz * m[9]! + m[13]!;
      const wz = lx * m[2]! + ly * m[6]! + lz * m[10]! + m[14]!;

      let nx = 0;
      let ny = 1;
      let nz = 0;
      if (norm) {
        nx = norm[i * 3]!;
        ny = norm[i * 3 + 1]!;
        nz = norm[i * 3 + 2]!;
      }

      // Décaler légèrement le point d'échantillonnage le long de la normale
      const s = this.voxels.sample(wx + nx * 0.25, wy + ny * 0.25, wz + nz * 0.25);
      // Assombrissement subtil vers les plafonds / coins
      const hem = 0.84 + 0.16 * (ny * 0.5 + 0.5);
      bake[i * 4] = Math.min(2.2, s.r * hem);
      bake[i * 4 + 1] = Math.min(2.2, s.g * hem);
      bake[i * 4 + 2] = Math.min(2.2, s.b * hem);
      bake[i * 4 + 3] = s.ao;

      bake2[i * 4] = Math.min(2.0, s.fr * hem);
      bake2[i * 4 + 1] = Math.min(2.0, s.fg * hem);
      bake2[i * 4 + 2] = Math.min(2.0, s.fb * hem);
      bake2[i * 4 + 3] = s.slot;
    }

    mesh.setVerticesData("bake", bake, false, 4);
    mesh.setVerticesData("bake2", bake2, false, 4);
  }
}
