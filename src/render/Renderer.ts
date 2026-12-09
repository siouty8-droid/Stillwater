import { Engine } from "@babylonjs/core/Engines/engine";
import { Scene } from "@babylonjs/core/scene";
import "@babylonjs/core/Shaders/pbr.vertex";
import "@babylonjs/core/Shaders/pbr.fragment";
import "@babylonjs/core/Materials/standardMaterial";
import { Atmosphere } from "./Atmosphere";
import { DynamicResolution } from "./DynamicResolution";
import { LightAnimator } from "./LightAnimator";
import { PostFx } from "./PostFx";
import { ZoneCulling } from "./ZoneCulling";

export class Renderer {
  readonly engine: Engine;
  readonly atmosphere = new Atmosphere();
  readonly postFx = new PostFx();
  readonly lightAnimator = new LightAnimator();
  readonly zoneCulling = new ZoneCulling();
  readonly dynamicRes: DynamicResolution;
  scene: Scene;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.engine = new Engine(canvas, true, {
      preserveDrawingBuffer: false,
      stencil: false,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.dynamicRes = new DynamicResolution(this.engine);
    this.dynamicRes.reset();
    this.scene = this.createFreshScene();
    window.addEventListener("resize", this.onResize);
  }

  createFreshScene(): Scene {
    if (this.scene && !this.scene.isDisposed) {
      this.postFx.dispose();
      this.scene.dispose();
    }
    const scene = new Scene(this.engine);
    scene.autoClear = true;
    scene.autoClearDepthAndStencil = true;
    scene.skipPointerMovePicking = true;
    scene.blockMaterialDirtyMechanism = false;
    this.scene = scene;
    return scene;
  }

  /** Rend la scène uniquement si elle est valide et possède une caméra active (évite No camera defined). */
  renderSafe(): void {
    if (!this.scene || this.scene.isDisposed || !this.scene.activeCamera) return;
    this.scene.render();
  }

  private onResize = (): void => {
    this.engine.resize();
  };

  dispose(): void {
    window.removeEventListener("resize", this.onResize);
    this.postFx.dispose();
    this.scene.dispose();
    this.engine.dispose();
  }
}
