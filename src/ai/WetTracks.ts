import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";
import type { MaterialLibrary } from "../render/materials/MaterialLibrary";

export interface WetTrackPoint {
  pos: Vector3;
  age: number;
  owner: "player" | "ripple";
  mesh: Mesh;
}

/**
 * Dépose des empreintes mouillées persistantes (20s) au sol quand le joueur sort d'un bassin
 * ou quand Le Sillage traverse une zone sèche. Le Sillage peut pister les traces fraîches du joueur !
 */
export class WetTracks {
  readonly tracks: WetTrackPoint[] = [];
  private lastPlayerPos = Vector3.Zero();
  private lastRipplePos = Vector3.Zero();
  private initialized = false;
  private mat;

  constructor(
    private readonly scene: Scene,
    mats: MaterialLibrary,
  ) {
    const tex = mats.decals.createFootprintTexture(scene);
    const m = mats.getSolid(scene, "wet_track_decal", new Color3(0.1, 0.36, 0.44), 0.1, 0.18, { alpha: 0.72 }).material;
    m.albedoTexture = tex;
    this.mat = m;
  }

  addTrack(pos: Vector3, yaw: number, owner: "player" | "ripple"): void {
    const ref = owner === "player" ? this.lastPlayerPos : this.lastRipplePos;
    if (this.initialized && ref.subtract(pos).length() < 1.15) return;
    this.initialized = true;
    ref.copyFrom(pos);

    const plane = MeshBuilder.CreatePlane(`wt_${this.tracks.length}`, { width: 0.38, height: 0.54 }, this.scene);
    plane.position.set(pos.x, pos.y + 0.03, pos.z);
    plane.rotation.set(Math.PI * 0.5, yaw, 0);
    plane.material = this.mat;
    plane.isPickable = false;

    this.tracks.push({ pos: pos.clone(), age: 0, owner, mesh: plane });
    if (this.tracks.length > 48) {
      const old = this.tracks.shift()!;
      old.mesh.dispose();
    }
  }

  freshestPlayerTrackNear(pos: Vector3, maxDist: number): WetTrackPoint | null {
    let best: WetTrackPoint | null = null;
    for (const t of this.tracks) {
      if (t.owner !== "player" || t.age > 14) continue;
      if (t.pos.subtract(pos).length() > maxDist) continue;
      if (!best || t.age < best.age) best = t;
    }
    return best;
  }

  update(dt: number): void {
    for (let i = this.tracks.length - 1; i >= 0; i--) {
      const t = this.tracks[i]!;
      t.age += dt;
      if (t.age > 20) {
        t.mesh.dispose();
        this.tracks.splice(i, 1);
      }
    }
  }

  dispose(): void {
    for (const t of this.tracks) t.mesh.dispose();
    this.tracks.length = 0;
  }
}
