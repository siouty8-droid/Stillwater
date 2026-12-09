import { UniversalCamera } from "@babylonjs/core/Cameras/universalCamera";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";
import { CONFIG } from "../config";
import { clamp } from "../core/assert";

const DEG = Math.PI / 180;

export class CameraRig {
  readonly camera: UniversalCamera;
  yaw = 0;
  pitch = 0;
  overridden = false;
  lookingBehind = false;
  private bobPhase = 0;
  private currentEyeHeight: number = CONFIG.player.eyeHeight;
  private currentFovDeg: number = CONFIG.render.baseFovDeg;
  private shakeAmp = 0;

  constructor(scene: Scene, startPos: Vector3) {
    this.camera = new UniversalCamera("player_cam", startPos.clone(), scene);
    this.camera.minZ = 0.08;
    this.camera.maxZ = 120;
    this.camera.fov = CONFIG.render.baseFovDeg * DEG;
    this.camera.inputs.clear();
    scene.activeCamera = this.camera;
  }

  setRotation(yaw: number, pitch: number): void {
    this.yaw = yaw;
    this.pitch = clamp(pitch, -1.42, 1.42);
  }

  addShake(amp: number): void {
    this.shakeAmp = Math.max(this.shakeAmp, amp);
  }

  getForwardVector(): Vector3 {
    const effYaw = this.lookingBehind ? this.yaw + Math.PI : this.yaw;
    const cp = Math.cos(this.pitch);
    return new Vector3(Math.sin(effYaw) * cp, -Math.sin(this.pitch), Math.cos(effYaw) * cp).normalize();
  }

  update(
    dt: number,
    feetPos: Vector3,
    targetEyeHeight: number,
    moveSpeed: number,
    baseFovDeg: number,
    vhsActive: boolean,
    sprinting: boolean,
  ): void {
    if (this.overridden) return;

    this.currentEyeHeight += (targetEyeHeight - this.currentEyeHeight) * Math.min(1, dt * 11);
    const targetFov = vhsActive
      ? CONFIG.render.vhsFovDeg
      : baseFovDeg + (sprinting ? CONFIG.render.sprintFovBonusDeg : 0);
    this.currentFovDeg += (targetFov - this.currentFovDeg) * Math.min(1, dt * 8);
    this.camera.fov = this.currentFovDeg * DEG;

    if (moveSpeed > 0.35) {
      this.bobPhase += dt * (4.5 + moveSpeed * 1.15);
    }
    const bobAmp = moveSpeed > 0.35 ? Math.min(0.055, moveSpeed * 0.008) : 0.004;
    const bobY = Math.sin(this.bobPhase * 2) * bobAmp;
    const bobX = Math.cos(this.bobPhase) * bobAmp * 0.6;

    let sx = 0;
    let sy = 0;
    if (this.shakeAmp > 0.001) {
      sx = (Math.random() - 0.5) * this.shakeAmp;
      sy = (Math.random() - 0.5) * this.shakeAmp;
      this.shakeAmp = Math.max(0, this.shakeAmp - dt * 1.8);
    }

    const effYaw = this.lookingBehind ? this.yaw + Math.PI : this.yaw;
    const rightX = Math.cos(effYaw);
    const rightZ = -Math.sin(effYaw);

    this.camera.position.set(
      feetPos.x + rightX * bobX + sx,
      feetPos.y + this.currentEyeHeight + bobY + sy,
      feetPos.z + rightZ * bobX,
    );
    this.camera.rotation.set(this.pitch, effYaw, 0);
  }
}
