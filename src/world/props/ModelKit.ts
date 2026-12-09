import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { Scene } from "@babylonjs/core/scene";
import type { MaterialLibrary } from "../../render/materials/MaterialLibrary";

/**
 * Fabrique de modèles 3D 100% procéduraux pour STILLWATER :
 * bouées, casiers, chaises de maître-nageur, bancs de vestiaires, bornes,
 * pompes hydrauliques, vannes, radio 104.7, canard #37, cassettes magnétiques, etc.
 */
export class ModelKit {
  constructor(
    private readonly scene: Scene,
    private readonly mats: MaterialLibrary,
  ) {}

  createBuoy(name: string, color = new Color3(0.95, 0.34, 0.2)): TransformNode {
    const root = new TransformNode(name, this.scene);
    const body = MeshBuilder.CreateTorus(`${name}_torus`, { diameter: 0.78, thickness: 0.22, tessellation: 18 }, this.scene);
    body.material = this.mats.getSolid(this.scene, `buoy_${color.toHexString()}`, color, 0.05, 0.35).material;
    body.parent = root;
    body.isPickable = false;

    const stripeMat = this.mats.getSolid(this.scene, "buoy_white", new Color3(0.95, 0.96, 0.98), 0.02, 0.4).material;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const band = MeshBuilder.CreateBox(`${name}_b${i}`, { width: 0.14, height: 0.24, depth: 0.24 }, this.scene);
      band.position.set(Math.cos(a) * 0.38, 0, Math.sin(a) * 0.38);
      band.rotation.y = -a;
      band.material = stripeMat;
      band.parent = root;
      band.isPickable = false;
    }
    return root;
  }

  createBench(name: string): TransformNode {
    const root = new TransformNode(name, this.scene);
    const wood = this.mats.getSolid(this.scene, "bench_wood", new Color3(0.58, 0.43, 0.28), 0.05, 0.65).material;
    const metal = this.mats.getSolid(this.scene, "bench_metal", new Color3(0.32, 0.38, 0.42), 0.6, 0.38).material;
    const top = MeshBuilder.CreateBox(`${name}_top`, { width: 1.8, height: 0.08, depth: 0.46 }, this.scene);
    top.position.y = 0.46;
    top.material = wood;
    top.parent = root;

    for (const sx of [-0.72, 0.72]) {
      const leg = MeshBuilder.CreateBox(`${name}_leg_${sx}`, { width: 0.08, height: 0.44, depth: 0.4 }, this.scene);
      leg.position.set(sx, 0.22, 0);
      leg.material = metal;
      leg.parent = root;
    }
    return root;
  }

  createLocker(name: string, accent = new Color3(0.34, 0.56, 0.62)): TransformNode {
    const root = new TransformNode(name, this.scene);
    const mat = this.mats.getSolid(this.scene, `locker_${accent.toHexString()}`, accent, 0.35, 0.42).material;
    const dark = this.mats.getSolid(this.scene, "locker_dark", new Color3(0.1, 0.14, 0.16), 0.2, 0.8).material;

    const back = MeshBuilder.CreateBox(`${name}_back`, { width: 0.9, height: 2.1, depth: 0.08 }, this.scene);
    back.position.set(0, 1.05, -0.36);
    back.material = mat;
    back.parent = root;

    for (const sx of [-0.42, 0.42]) {
      const side = MeshBuilder.CreateBox(`${name}_side_${sx}`, { width: 0.07, height: 2.1, depth: 0.76 }, this.scene);
      side.position.set(sx, 1.05, 0);
      side.material = mat;
      side.parent = root;
    }
    const top = MeshBuilder.CreateBox(`${name}_top`, { width: 0.92, height: 0.08, depth: 0.78 }, this.scene);
    top.position.set(0, 2.1, 0);
    top.material = mat;
    top.parent = root;

    const door = MeshBuilder.CreateBox(`${name}_door`, { width: 0.78, height: 2.0, depth: 0.06 }, this.scene);
    door.position.set(0, 1.03, 0.35);
    door.material = mat;
    door.parent = root;

    const vents = MeshBuilder.CreateBox(`${name}_vents`, { width: 0.48, height: 0.22, depth: 0.08 }, this.scene);
    vents.position.set(0, 1.72, 0.36);
    vents.material = dark;
    vents.parent = root;

    return root;
  }

  createLifeguardChair(name: string): TransformNode {
    const root = new TransformNode(name, this.scene);
    const white = this.mats.getSolid(this.scene, "lg_white", new Color3(0.92, 0.95, 0.97), 0.15, 0.35).material;
    const red = this.mats.getSolid(this.scene, "lg_red", new Color3(0.86, 0.22, 0.18), 0.08, 0.42).material;

    for (const [lx, lz] of [
      [-0.42, -0.42],
      [0.42, -0.42],
      [-0.42, 0.42],
      [0.42, 0.42],
    ]) {
      const post = MeshBuilder.CreateCylinder(`${name}_p_${lx}_${lz}`, { diameter: 0.07, height: 2.1, tessellation: 8 }, this.scene);
      post.position.set(lx!, 1.05, lz!);
      post.material = white;
      post.parent = root;
    }

    const seat = MeshBuilder.CreateBox(`${name}_seat`, { width: 0.92, height: 0.1, depth: 0.85 }, this.scene);
    seat.position.set(0, 2.05, 0);
    seat.material = red;
    seat.parent = root;

    const back = MeshBuilder.CreateBox(`${name}_back`, { width: 0.92, height: 0.65, depth: 0.1 }, this.scene);
    back.position.set(0, 2.4, -0.38);
    back.material = red;
    back.parent = root;

    for (let r = 0; r < 5; r++) {
      const rung = MeshBuilder.CreateCylinder(`${name}_r_${r}`, { diameter: 0.05, height: 0.84, tessellation: 8 }, this.scene);
      rung.rotation.z = Math.PI * 0.5;
      rung.position.set(0, 0.35 + r * 0.36, 0.42);
      rung.material = white;
      rung.parent = root;
    }
    return root;
  }

  createDuck37(name: string): TransformNode {
    const root = new TransformNode(name, this.scene);
    const yellow = this.mats.getSolid(this.scene, "duck_yellow", new Color3(0.98, 0.84, 0.12), 0.04, 0.28).material;
    const orange = this.mats.getSolid(this.scene, "duck_orange", new Color3(0.96, 0.42, 0.08), 0.04, 0.35).material;
    const black = this.mats.getSolid(this.scene, "duck_eye", new Color3(0.05, 0.05, 0.06), 0.1, 0.2).material;

    const body = MeshBuilder.CreateSphere(`${name}_body`, { diameterX: 0.24, diameterY: 0.18, diameterZ: 0.32, segments: 10 }, this.scene);
    body.position.y = 0.09;
    body.material = yellow;
    body.parent = root;

    const head = MeshBuilder.CreateSphere(`${name}_head`, { diameter: 0.16, segments: 10 }, this.scene);
    head.position.set(0, 0.21, 0.11);
    head.material = yellow;
    head.parent = root;

    const beak = MeshBuilder.CreateBox(`${name}_beak`, { width: 0.07, height: 0.04, depth: 0.09 }, this.scene);
    beak.position.set(0, 0.19, 0.21);
    beak.material = orange;
    beak.parent = root;

    for (const sx of [-0.045, 0.045]) {
      const eye = MeshBuilder.CreateSphere(`${name}_eye_${sx}`, { diameter: 0.025, segments: 6 }, this.scene);
      eye.position.set(sx, 0.24, 0.16);
      eye.material = black;
      eye.parent = root;
    }
    return root;
  }

  createPumpUnit(name: string): TransformNode {
    const root = new TransformNode(name, this.scene);
    const iron = this.mats.getSolid(this.scene, "pump_iron", new Color3(0.24, 0.34, 0.38), 0.65, 0.42).material;
    const brass = this.mats.getSolid(this.scene, "pump_brass", new Color3(0.76, 0.56, 0.24), 0.72, 0.35).material;
    const led = this.mats.emissive.get(this.scene, "pump_led", new Color3(0.25, 0.95, 0.65), 1.8);

    const base = MeshBuilder.CreateBox(`${name}_base`, { width: 1.0, height: 0.9, depth: 0.7 }, this.scene);
    base.position.y = 0.45;
    base.material = iron;
    base.parent = root;

    const drum = MeshBuilder.CreateCylinder(`${name}_drum`, { diameter: 0.58, height: 0.75, tessellation: 12 }, this.scene);
    drum.rotation.z = Math.PI * 0.5;
    drum.position.set(0, 1.05, 0);
    drum.material = brass;
    drum.parent = root;

    const lamp = MeshBuilder.CreateSphere(`${name}_led`, { diameter: 0.16, segments: 8 }, this.scene);
    lamp.position.set(0.35, 1.25, 0.28);
    lamp.material = led;
    lamp.parent = root;

    return root;
  }

  createValveWheel(name: string): TransformNode {
    const root = new TransformNode(name, this.scene);
    const red = this.mats.getSolid(this.scene, "valve_red", new Color3(0.86, 0.2, 0.14), 0.45, 0.38).material;
    const pipe = this.mats.getSolid(this.scene, "valve_pipe", new Color3(0.35, 0.38, 0.4), 0.6, 0.45).material;

    const stem = MeshBuilder.CreateCylinder(`${name}_stem`, { diameter: 0.14, height: 0.45, tessellation: 8 }, this.scene);
    stem.rotation.x = Math.PI * 0.5;
    stem.material = pipe;
    stem.parent = root;

    const wheel = MeshBuilder.CreateTorus(`${name}_wheel`, { diameter: 0.56, thickness: 0.07, tessellation: 16 }, this.scene);
    wheel.rotation.x = Math.PI * 0.5;
    wheel.position.z = 0.22;
    wheel.material = red;
    wheel.parent = root;

    return root;
  }

  createMagneticTape(name: string): TransformNode {
    const root = new TransformNode(name, this.scene);
    const shell = this.mats.getSolid(this.scene, "tape_shell", new Color3(0.14, 0.16, 0.18), 0.15, 0.45).material;
    const label = this.mats.emissive.get(this.scene, "tape_label", new Color3(0.32, 0.92, 0.88), 1.2);
    const box = MeshBuilder.CreateBox(`${name}_box`, { width: 0.32, height: 0.06, depth: 0.2 }, this.scene);
    box.material = shell;
    box.parent = root;
    const strip = MeshBuilder.CreateBox(`${name}_lbl`, { width: 0.24, height: 0.07, depth: 0.1 }, this.scene);
    strip.material = label;
    strip.parent = root;
    return root;
  }

  createRadio(name: string): TransformNode {
    const root = new TransformNode(name, this.scene);
    const body = this.mats.getSolid(this.scene, "radio_body", new Color3(0.2, 0.22, 0.24), 0.3, 0.5).material;
    const dial = this.mats.emissive.get(this.scene, "radio_dial", new Color3(0.95, 0.68, 0.22), 1.5);
    const box = MeshBuilder.CreateBox(`${name}_box`, { width: 0.46, height: 0.28, depth: 0.22 }, this.scene);
    box.material = body;
    box.parent = root;
    const screen = MeshBuilder.CreateBox(`${name}_dial`, { width: 0.24, height: 0.09, depth: 0.23 }, this.scene);
    screen.position.set(0.06, 0.04, 0);
    screen.material = dial;
    screen.parent = root;
    const ant = MeshBuilder.CreateCylinder(`${name}_ant`, { diameter: 0.018, height: 0.55, tessellation: 6 }, this.scene);
    ant.position.set(-0.18, 0.38, -0.05);
    ant.material = body;
    ant.parent = root;
    return root;
  }

  createTerminal(name: string): TransformNode {
    const root = new TransformNode(name, this.scene);
    const steel = this.mats.getSolid(this.scene, "term_steel", new Color3(0.22, 0.26, 0.3), 0.55, 0.4).material;
    const screenMat = this.mats.emissive.get(this.scene, "term_screen", new Color3(0.24, 0.94, 0.86), 1.6);

    const desk = MeshBuilder.CreateBox(`${name}_desk`, { width: 1.1, height: 1.05, depth: 0.65 }, this.scene);
    desk.position.y = 0.525;
    desk.material = steel;
    desk.parent = root;

    const monitor = MeshBuilder.CreateBox(`${name}_mon`, { width: 0.88, height: 0.55, depth: 0.14 }, this.scene);
    monitor.position.set(0, 1.32, -0.15);
    monitor.rotation.x = -0.18;
    monitor.material = steel;
    monitor.parent = root;

    const screen = MeshBuilder.CreateBox(`${name}_scr`, { width: 0.78, height: 0.44, depth: 0.04 }, this.scene);
    screen.position.set(0, 1.32, -0.07);
    screen.rotation.x = -0.18;
    screen.material = screenMat;
    screen.parent = root;

    return root;
  }
}
