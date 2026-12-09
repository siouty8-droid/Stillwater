import { UniversalCamera } from "@babylonjs/core/Cameras/universalCamera";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Scene } from "@babylonjs/core/scene";
import { BakeGlobals } from "../render/BakedLightPlugin";
import { MaterialLibrary } from "../render/materials/MaterialLibrary";
import { WaterGlobals } from "../render/WaterPlugin";

/**
 * Fond 3D Poolrooms animé en temps réel pour le Menu Principal :
 * arches carrelées blanches/turquoise, eau animée avec rides douces, puits zénithaux et travelling lent.
 */
export class MenuBackground {
  private mats = new MaterialLibrary();
  private cam: UniversalCamera | null = null;
  private time = 0;
  private rippleTick = 0;
  private active = false;

  async build(scene: Scene): Promise<void> {
    this.dispose();
    this.active = true;
    scene.clearColor = new Color4(0.64, 0.78, 0.82, 1);
    scene.fogMode = Scene.FOGMODE_EXP2;
    scene.fogColor = new Color3(0.62, 0.78, 0.82);
    scene.fogDensity = 0.022;

    const cam = new UniversalCamera("menu_cam", new Vector3(0, 2.2, -10), scene);
    cam.fov = 1.15;
    cam.minZ = 0.1;
    scene.activeCamera = cam;
    this.cam = cam;

    const hemi = new HemisphericLight("menu_hemi", new Vector3(0.1, 1, 0.2), scene);
    hemi.intensity = 1.0;
    hemi.diffuse = new Color3(0.9, 0.98, 1.0);
    hemi.groundColor = new Color3(0.32, 0.56, 0.62);

    const [tileW, tileT] = await Promise.all([
      this.mats.getTextured(scene, "mb_white", "pool_tile_white", { size: 256, seed: 37, uScale: 2, vScale: 2 }),
      this.mats.getTextured(scene, "mb_teal", "pool_tile_teal", { size: 256, seed: 73, uScale: 2, vScale: 2 }),
    ]);
    tileW.baked.probe = [0.52, 0.62, 0.66, 1];
    tileT.baked.probe = [0.46, 0.60, 0.64, 1];

    const floor = MeshBuilder.CreateBox("mb_floor", { width: 22, height: 0.4, depth: 48 }, scene);
    floor.position.set(0, -0.5, 8);
    floor.material = tileT.material;

    const ceil = MeshBuilder.CreateBox("mb_ceil", { width: 22, height: 0.4, depth: 48 }, scene);
    ceil.position.set(0, 6.0, 8);
    ceil.material = tileW.material;

    for (const sx of [-10.5, 10.5]) {
      const wall = MeshBuilder.CreateBox(`mb_wall_${sx}`, { width: 0.5, height: 6.5, depth: 48 }, scene);
      wall.position.set(sx, 2.8, 8);
      wall.material = tileW.material;
    }

    // Colonnes et arches en perspective
    const skyMat = this.mats.emissive.get(scene, "mb_sky", new Color3(0.88, 0.99, 1.0), 2.1);
    for (let z = -6; z <= 28; z += 5.5) {
      for (const sx of [-4.2, 4.2]) {
        const pil = MeshBuilder.CreateBox(`mb_pil_${z}_${sx}`, { width: 0.9, height: 6.2, depth: 0.9 }, scene);
        pil.position.set(sx, 2.8, z);
        pil.material = tileW.material;
      }
      const beam = MeshBuilder.CreateBox(`mb_beam_${z}`, { width: 10.2, height: 0.75, depth: 0.85 }, scene);
      beam.position.set(0, 5.4, z);
      beam.material = tileT.material;

      const lightStrip = MeshBuilder.CreateBox(`mb_light_${z}`, { width: 5.5, height: 0.1, depth: 1.4 }, scene);
      lightStrip.position.set(0, 5.75, z + 2.75);
      lightStrip.material = skyMat;
    }

    const water = MeshBuilder.CreateGround("mb_water", { width: 21, height: 48, subdivisions: 8 }, scene);
    water.position.set(0, 0.45, 8);
    water.material = this.mats.getWater(scene, "mb_water_mat", {
      alpha: 0.58,
      ripple: 1.0,
      tint: [0.2, 0.78, 0.84],
      murkiness: 0.08,
    }).material;
  }

  update(dt: number): void {
    if (!this.active || !this.cam) return;
    this.time += dt;
    BakeGlobals.time = this.time;
    BakeGlobals.waterLevel = 0.45;
    BakeGlobals.causticsStrength = 0.58;
    BakeGlobals.intensity = 1.05;
    BakeGlobals.dissolve = 0;

    this.rippleTick += dt;
    if (this.rippleTick >= 2.2) {
      this.rippleTick = 0;
      WaterGlobals.addRipple((Math.random() - 0.5) * 6, 4 + Math.random() * 14, 0.9);
    }

    const z = -7 + Math.sin(this.time * 0.16) * 4.5;
    const x = Math.sin(this.time * 0.24) * 1.3;
    const y = 2.0 + Math.cos(this.time * 0.32) * 0.16;
    this.cam.position.set(x, y, z);
    this.cam.setTarget(new Vector3(x * 0.3, 1.5, z + 14));
  }

  dispose(): void {
    this.active = false;
    this.cam = null;
    this.mats.dispose();
  }
}
