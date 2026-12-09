import { Vector3 } from "@babylonjs/core/Maths/math.vector";

export const CollisionMask = {
  NONE: 0,
  WORLD: 1 << 0,
  DOOR: 1 << 1,
  PROP: 1 << 2,
  NAV: 1 << 3,
  PLAYER_ONLY: 1 << 4,
  WATER_EDGE: 1 << 5,
} as const;

export interface BoxCollider {
  id: string;
  kind: "box";
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  mask: number;
  enabled: boolean;
  tag?: string;
}

export interface RampCollider {
  id: string;
  kind: "ramp";
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  yLow: number;
  yHigh: number;
  /** Direction montante : +x, -x, +z, -z */
  slopeDir: "+x" | "-x" | "+z" | "-z";
  mask: number;
  enabled: boolean;
  tag?: string;
}

export type Collider = BoxCollider | RampCollider;

export function makeBox(
  id: string,
  cx: number,
  cy: number,
  cz: number,
  sx: number,
  sy: number,
  sz: number,
  mask: number = CollisionMask.WORLD | CollisionMask.NAV,
  tag?: string,
): BoxCollider {
  return {
    id,
    kind: "box",
    minX: cx - sx * 0.5,
    maxX: cx + sx * 0.5,
    minY: cy - sy * 0.5,
    maxY: cy + sy * 0.5,
    minZ: cz - sz * 0.5,
    maxZ: cz + sz * 0.5,
    mask,
    enabled: true,
    tag,
  };
}

export function rampHeightAt(r: RampCollider, x: number, z: number): number {
  let t = 0;
  if (r.slopeDir === "+x") t = (x - r.minX) / Math.max(1e-4, r.maxX - r.minX);
  else if (r.slopeDir === "-x") t = (r.maxX - x) / Math.max(1e-4, r.maxX - r.minX);
  else if (r.slopeDir === "+z") t = (z - r.minZ) / Math.max(1e-4, r.maxZ - r.minZ);
  else t = (r.maxZ - z) / Math.max(1e-4, r.maxZ - r.minZ);
  t = Math.max(0, Math.min(1, t));
  return r.yLow + (r.yHigh - r.yLow) * t;
}

export function rayIntersectsBox(
  origin: Vector3,
  dir: Vector3,
  maxDist: number,
  box: BoxCollider,
): number | null {
  let tmin = 0;
  let tmax = maxDist;

  const axes: Array<[number, number, number, number]> = [
    [origin.x, dir.x, box.minX, box.maxX],
    [origin.y, dir.y, box.minY, box.maxY],
    [origin.z, dir.z, box.minZ, box.maxZ],
  ];

  for (const [o, d, bmin, bmax] of axes) {
    if (Math.abs(d) < 1e-7) {
      if (o < bmin || o > bmax) return null;
    } else {
      const inv = 1 / d;
      let t1 = (bmin - o) * inv;
      let t2 = (bmax - o) * inv;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return null;
    }
  }
  return tmin >= 0 && tmin <= maxDist ? tmin : null;
}
