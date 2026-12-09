import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";

export interface GhostSample {
  t: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

/**
 * Rejoue un fantôme translucide cyan du meilleur temps personnel (PB) directement dans la strate.
 */
export class GhostRunner {
  private root: TransformNode | null = null;
  private mat: PBRMaterial | null = null;
  private samples: GhostSample[] = [];
  private visible = true;

  load(scene: Scene, samples: GhostSample[]): void {
    this.dispose();
    this.samples = samples;
    if (samples.length < 2) return;

    this.root = new TransformNode("ghost_runner", scene);
    this.mat = new PBRMaterial("ghost_runner_mat", scene);
    this.mat.albedoColor = new Color3(0.25, 0.95, 0.92);
    this.mat.emissiveColor = new Color3(0.18, 0.82, 0.86);
    this.mat.alpha = 0.28;
    this.mat.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHABLEND;
    this.mat.unlit = true;

    const torso = MeshBuilder.CreateCylinder("ghost_body", { height: 1.25, diameterTop: 0.44, diameterBottom: 0.36, tessellation: 10 }, scene);
    torso.position.y = 0.85;
    torso.material = this.mat;
    torso.parent = this.root;
    torso.isPickable = false;

    const head = MeshBuilder.CreateSphere("ghost_head", { diameter: 0.34, segments: 8 }, scene);
    head.position.y = 1.62;
    head.material = this.mat;
    head.parent = this.root;
    head.isPickable = false;

    const ring = MeshBuilder.CreateTorus("ghost_ring", { diameter: 0.72, thickness: 0.04, tessellation: 18 }, scene);
    ring.position.y = 0.08;
    ring.material = this.mat;
    ring.parent = this.root;
    ring.isPickable = false;
  }

  setVisible(v: boolean): void {
    this.visible = v;
    this.root?.setEnabled(v);
  }

  update(runTimeSec: number): void {
    if (!this.root || !this.visible || this.samples.length < 2) return;
    const last = this.samples[this.samples.length - 1]!;
    if (runTimeSec >= last.t) {
      this.root.position.set(last.x, last.y, last.z);
      this.root.rotation.y = last.yaw;
      return;
    }

    let lo = 0;
    let hi = this.samples.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (this.samples[mid]!.t <= runTimeSec) lo = mid;
      else hi = mid;
    }
    const a = this.samples[lo]!;
    const b = this.samples[hi]!;
    const span = Math.max(1e-4, b.t - a.t);
    const u = Math.max(0, Math.min(1, (runTimeSec - a.t) / span));
    this.root.position.copyFrom(
      new Vector3(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, a.z + (b.z - a.z) * u),
    );
    this.root.rotation.y = a.yaw + (b.yaw - a.yaw) * u;
  }

  dispose(): void {
    this.root?.dispose();
    this.root = null;
    this.mat?.dispose();
    this.mat = null;
    this.samples = [];
  }
}
