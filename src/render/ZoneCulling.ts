import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { Vector3 } from "@babylonjs/core/Maths/math.vector";

export interface ZoneEntry {
  id: string;
  cx: number;
  cz: number;
  radius: number;
  meshes: AbstractMesh[];
}

/**
 * Culling par zones/pièces : désactive le rendu des zones éloignées hors portée
 * tout en préservant les grandes arches visibles (marge généreuse).
 */
export class ZoneCulling {
  private zones: ZoneEntry[] = [];
  private maxDist = 42;

  registerZone(id: string, cx: number, cz: number, radius: number, meshes: AbstractMesh[]): void {
    this.zones.push({ id, cx, cz, radius, meshes });
  }

  clear(): void {
    this.zones.length = 0;
  }

  update(viewerPos: Vector3): void {
    const vx = viewerPos.x;
    const vz = viewerPos.z;
    for (const z of this.zones) {
      const dist = Math.hypot(vx - z.cx, vz - z.cz) - z.radius;
      const visible = dist <= this.maxDist;
      for (const m of z.meshes) {
        if (!m.isDisposed()) {
          m.setEnabled(visible);
        }
      }
    }
  }
}
