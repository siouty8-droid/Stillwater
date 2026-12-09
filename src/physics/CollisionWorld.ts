import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import {
  CollisionMask,
  rayIntersectsBox,
  rampHeightAt,
  type BoxCollider,
  type Collider,
  type RampCollider,
} from "./Collider";

const GRID_CELL = 4;

export interface RaycastHit {
  dist: number;
  point: Vector3;
  collider: Collider;
}

/**
 * Monde de collisions spatialisé par grille 2D pour résolutions FPS à 60 FPS
 * et requêtes de ligne de vue (entités, scanner d'anomalies, Colonne Nulle).
 */
export class CollisionWorld {
  readonly colliders: Collider[] = [];
  private byId = new Map<string, Collider>();
  private cells = new Map<string, Collider[]>();
  private ramps: RampCollider[] = [];

  add(c: Collider): Collider {
    this.colliders.push(c);
    this.byId.set(c.id, c);
    if (c.kind === "ramp") {
      this.ramps.push(c);
    }
    this.insertIntoGrid(c);
    return c;
  }

  get(id: string): Collider | undefined {
    return this.byId.get(id);
  }

  setEnabled(id: string, enabled: boolean): void {
    const c = this.byId.get(id);
    if (c) c.enabled = enabled;
  }

  clear(): void {
    this.colliders.length = 0;
    this.byId.clear();
    this.cells.clear();
    this.ramps.length = 0;
  }

  private cellKey(cx: number, cz: number): string {
    return `${cx},${cz}`;
  }

  private insertIntoGrid(c: Collider): void {
    const minCx = Math.floor(c.minX / GRID_CELL);
    const maxCx = Math.floor(c.maxX / GRID_CELL);
    const minCz = Math.floor(c.minZ / GRID_CELL);
    const maxCz = Math.floor(c.maxZ / GRID_CELL);
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const key = this.cellKey(cx, cz);
        let arr = this.cells.get(key);
        if (!arr) {
          arr = [];
          this.cells.set(key, arr);
        }
        arr.push(c);
      }
    }
  }

  queryArea(minX: number, minZ: number, maxX: number, maxZ: number, mask: number): Collider[] {
    const minCx = Math.floor(minX / GRID_CELL);
    const maxCx = Math.floor(maxX / GRID_CELL);
    const minCz = Math.floor(minZ / GRID_CELL);
    const maxCz = Math.floor(maxZ / GRID_CELL);
    const seen = new Set<Collider>();
    const out: Collider[] = [];
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const list = this.cells.get(this.cellKey(cx, cz));
        if (!list) continue;
        for (const c of list) {
          if (!c.enabled || (c.mask & mask) === 0 || seen.has(c)) continue;
          if (c.maxX < minX || c.minX > maxX || c.maxZ < minZ || c.minZ > maxZ) continue;
          seen.add(c);
          out.push(c);
        }
      }
    }
    return out;
  }

  sampleGroundY(x: number, z: number, currentFeetY: number, radius: number, mask: number): number {
    let bestY = -1000;
    const candidates = this.queryArea(x - radius, z - radius, x + radius, z + radius, mask);
    for (const c of candidates) {
      if (c.kind === "box") {
        if (x + radius <= c.minX || x - radius >= c.maxX || z + radius <= c.minZ || z - radius >= c.maxZ) continue;
        if (c.maxY <= currentFeetY + 0.52 && c.maxY > bestY) {
          bestY = c.maxY;
        }
      } else {
        if (x < c.minX - radius || x > c.maxX + radius || z < c.minZ - radius || z > c.maxZ + radius) continue;
        const ry = rampHeightAt(c, x, z);
        if (ry <= currentFeetY + 0.65 && ry > bestY) {
          bestY = ry;
        }
      }
    }
    return bestY;
  }

  raycast(
    origin: Vector3,
    dir: Vector3,
    maxDist: number,
    mask: number = CollisionMask.WORLD | CollisionMask.DOOR | CollisionMask.PROP,
    ignoreId?: string,
  ): RaycastHit | null {
    const endX = origin.x + dir.x * maxDist;
    const endZ = origin.z + dir.z * maxDist;
    const minX = Math.min(origin.x, endX) - 0.2;
    const maxX = Math.max(origin.x, endX) + 0.2;
    const minZ = Math.min(origin.z, endZ) - 0.2;
    const maxZ = Math.max(origin.z, endZ) + 0.2;

    const candidates = this.queryArea(minX, minZ, maxX, maxZ, mask);
    let bestDist = maxDist + 1;
    let bestCollider: Collider | null = null;

    for (const c of candidates) {
      if (c.kind !== "box" || (ignoreId && c.id === ignoreId)) continue;
      const d = rayIntersectsBox(origin, dir, bestDist, c as BoxCollider);
      if (d !== null && d < bestDist) {
        bestDist = d;
        bestCollider = c;
      }
    }

    if (!bestCollider || bestDist > maxDist) return null;
    return {
      dist: bestDist,
      point: origin.add(dir.scale(bestDist)),
      collider: bestCollider,
    };
  }

  hasLineOfSight(
    from: Vector3,
    to: Vector3,
    mask: number = CollisionMask.WORLD | CollisionMask.DOOR,
    margin = 0.12,
    ignoreId?: string,
  ): boolean {
    const delta = to.subtract(from);
    const dist = delta.length();
    if (dist <= margin + 0.05) return true;
    const dir = delta.scale(1 / dist);
    const hit = this.raycast(from, dir, dist - margin, mask, ignoreId);
    return hit === null;
  }

  getRamps(): readonly RampCollider[] {
    return this.ramps;
  }
}
