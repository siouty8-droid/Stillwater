import type { LayoutGrid } from "../layout/LayoutGrid";

/**
 * Grille voxel 3D d'irradiance et d'occlusion pour le baking de radiosité douce.
 */
export class VoxelGrid {
  readonly nx: number;
  readonly ny: number;
  readonly nz: number;
  readonly step = 2.0;
  readonly minY = -2.0;
  readonly directR: Float32Array;
  readonly directG: Float32Array;
  readonly directB: Float32Array;
  readonly flickR: Float32Array;
  readonly flickG: Float32Array;
  readonly flickB: Float32Array;
  readonly flickSlot: Uint8Array;
  readonly solid: Uint8Array;

  constructor(grid: LayoutGrid) {
    this.nx = Math.ceil((grid.width * grid.cellSize) / this.step) + 1;
    this.ny = 6;
    this.nz = Math.ceil((grid.depth * grid.cellSize) / this.step) + 1;
    const total = this.nx * this.ny * this.nz;
    this.directR = new Float32Array(total);
    this.directG = new Float32Array(total);
    this.directB = new Float32Array(total);
    this.flickR = new Float32Array(total);
    this.flickG = new Float32Array(total);
    this.flickB = new Float32Array(total);
    this.flickSlot = new Uint8Array(total);
    this.solid = new Uint8Array(total);

    for (let z = 0; z < this.nz; z++) {
      for (let x = 0; x < this.nx; x++) {
        const wx = x * this.step;
        const wz = z * this.step;
        const cell = grid.worldToCell(wx, wz);
        for (let y = 0; y < this.ny; y++) {
          const wy = this.minY + y * this.step;
          const idx = this.index(x, y, z);
          if (!cell || !cell.roomId || wy < cell.floorY - 0.5 || wy > cell.ceilingY + 0.5) {
            this.solid[idx] = 1;
          }
        }
      }
    }
  }

  index(x: number, y: number, z: number): number {
    return (y * this.nz + z) * this.nx + x;
  }

  inBounds(x: number, y: number, z: number): boolean {
    return x >= 0 && y >= 0 && z >= 0 && x < this.nx && y < this.ny && z < this.nz;
  }

  sample(
    wx: number,
    wy: number,
    wz: number,
  ): { r: number; g: number; b: number; ao: number; fr: number; fg: number; fb: number; slot: number } {
    const fx = Math.max(0, Math.min(this.nx - 1.001, wx / this.step));
    const fy = Math.max(0, Math.min(this.ny - 1.001, (wy - this.minY) / this.step));
    const fz = Math.max(0, Math.min(this.nz - 1.001, wz / this.step));

    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const z0 = Math.floor(fz);
    const tx = fx - x0;
    const ty = fy - y0;
    const tz = fz - z0;

    let r = 0;
    let g = 0;
    let b = 0;
    let fr = 0;
    let fg = 0;
    let fb = 0;
    let solidCount = 0;
    let wSum = 0;
    let bestSlot = 0;
    let bestFlick = 0;

    for (let dy = 0; dy <= 1; dy++) {
      const wyw = dy === 0 ? 1 - ty : ty;
      for (let dz = 0; dz <= 1; dz++) {
        const wzw = dz === 0 ? 1 - tz : tz;
        for (let dx = 0; dx <= 1; dx++) {
          const wxw = dx === 0 ? 1 - tx : tx;
          const w = wxw * wyw * wzw;
          const idx = this.index(x0 + dx, y0 + dy, z0 + dz);
          if (this.solid[idx]) {
            solidCount += w;
          }
          r += this.directR[idx]! * w;
          g += this.directG[idx]! * w;
          b += this.directB[idx]! * w;
          fr += this.flickR[idx]! * w;
          fg += this.flickG[idx]! * w;
          fb += this.flickB[idx]! * w;
          const fl = this.flickR[idx]! + this.flickG[idx]! + this.flickB[idx]!;
          if (fl > bestFlick) {
            bestFlick = fl;
            bestSlot = this.flickSlot[idx]!;
          }
          wSum += w;
        }
      }
    }

    const inv = wSum > 1e-4 ? 1 / wSum : 1;
    const ao = Math.max(0.42, 1.0 - solidCount * 0.45);
    return {
      r: r * inv,
      g: g * inv,
      b: b * inv,
      ao,
      fr: fr * inv,
      fg: fg * inv,
      fb: fb * inv,
      slot: bestSlot,
    };
  }
}
