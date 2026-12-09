import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { DoorDef, RoomDef, StratumLayout } from "./types";

export interface GridCell {
  x: number;
  z: number;
  roomId: string | null;
  floorY: number;
  ceilingY: number;
  flooded: boolean;
  waterSurfaceY: number;
  lightSlot: number;
}

export class LayoutGrid {
  readonly width: number;
  readonly depth: number;
  readonly cellSize: number;
  readonly cells: GridCell[];
  readonly roomsById = new Map<string, RoomDef>();
  private doorSet = new Map<string, DoorDef>();
  private openPassageSet = new Set<string>();

  constructor(readonly layout: StratumLayout) {
    this.width = layout.width;
    this.depth = layout.depth;
    this.cellSize = layout.cellSize;
    this.cells = new Array<GridCell>(this.width * this.depth);

    for (let z = 0; z < this.depth; z++) {
      for (let x = 0; x < this.width; x++) {
        this.cells[z * this.width + x] = {
          x,
          z,
          roomId: null,
          floorY: 0,
          ceilingY: 3.6,
          flooded: false,
          waterSurfaceY: -10,
          lightSlot: 0,
        };
      }
    }

    for (const room of layout.rooms) {
      this.roomsById.set(room.id, room);
      for (let rz = room.z; rz < room.z + room.h; rz++) {
        for (let rx = room.x; rx < room.x + room.w; rx++) {
          const c = this.get(rx, rz);
          if (!c) continue;
          c.roomId = room.id;
          c.floorY = room.floorY;
          c.ceilingY = room.ceilingY;
          c.flooded = room.flooded;
          c.waterSurfaceY = room.waterSurfaceY;
          c.lightSlot = room.lightSlot;
        }
      }
    }

    for (const d of layout.doors) {
      this.doorSet.set(this.edgeKey(d.ax, d.az, d.bx, d.bz), d);
      this.doorSet.set(this.edgeKey(d.bx, d.bz, d.ax, d.az), d);
    }
  }

  edgeKey(ax: number, az: number, bx: number, bz: number): string {
    return `${ax},${az}>${bx},${bz}`;
  }

  markOpenPassage(ax: number, az: number, bx: number, bz: number): void {
    this.openPassageSet.add(this.edgeKey(ax, az, bx, bz));
    this.openPassageSet.add(this.edgeKey(bx, bz, ax, az));
  }

  hasOpenPassage(ax: number, az: number, bx: number, bz: number): boolean {
    return this.openPassageSet.has(this.edgeKey(ax, az, bx, bz));
  }

  getDoorBetween(ax: number, az: number, bx: number, bz: number): DoorDef | undefined {
    return this.doorSet.get(this.edgeKey(ax, az, bx, bz));
  }

  get(x: number, z: number): GridCell | null {
    if (x < 0 || z < 0 || x >= this.width || z >= this.depth) return null;
    return this.cells[z * this.width + x]!;
  }

  cellCenter(x: number, z: number, y = 0): Vector3 {
    return new Vector3((x + 0.5) * this.cellSize, y, (z + 0.5) * this.cellSize);
  }

  worldToCell(wx: number, wz: number): GridCell | null {
    const cx = Math.floor(wx / this.cellSize);
    const cz = Math.floor(wz / this.cellSize);
    return this.get(cx, cz);
  }

  roomAtWorld(wx: number, wz: number): RoomDef | null {
    const c = this.worldToCell(wx, wz);
    if (!c || !c.roomId) return null;
    return this.roomsById.get(c.roomId) ?? null;
  }

  /** Vérifie si un mur plein doit séparer deux cellules adjacentes. */
  needsWall(ax: number, az: number, bx: number, bz: number): boolean {
    const ca = this.get(ax, az);
    const cb = this.get(bx, bz);
    if (!ca || !ca.roomId) return false;
    if (this.getDoorBetween(ax, az, bx, bz)) return false;
    if (!cb || !cb.roomId) return true;
    if (ca.roomId === cb.roomId) return false;
    if (this.hasOpenPassage(ax, az, bx, bz)) return false;
    return true;
  }
}
