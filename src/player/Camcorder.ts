import { SpotLight } from "@babylonjs/core/Lights/spotLight";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";
import { CONFIG } from "../config";
import { clamp } from "../core/assert";

/**
 * Le Caméscope-Scanner d'Anomalies :
 * - Lampe-caméra directionnelle (SpotLight unique, pas de lumières chevauchantes) ;
 * - Mode Viseur VHS / Analyse EMF ;
 * - Surcharge Flash (cooldown ou recharge aux bornes murales) ;
 * - Brouillage temporaire lors d'un faux positif ou piratage par L'Écho.
 */
export class Camcorder {
  readonly light: SpotLight;
  lightOn = true;
  vhsActive = false;
  battery = 100;
  flashCooldown = 0;
  flashCooldownMax = 35;
  jamTimer = 0;
  drainMul = 1.0;

  constructor(scene: Scene) {
    this.light = new SpotLight(
      "camcorder_spot",
      new Vector3(0, 1.6, 0),
      new Vector3(0, 0, 1),
      Math.PI * 0.36,
      18,
      scene,
    );
    this.light.diffuse = new Color3(0.88, 0.96, 1.0);
    this.light.specular = new Color3(0.45, 0.62, 0.68);
    this.light.intensity = 1.35;
    this.light.range = 22;
  }

  configure(flashCooldownMax: number, drainMul: number): void {
    this.flashCooldownMax = flashCooldownMax;
    this.drainMul = drainMul;
    this.battery = 100;
    this.flashCooldown = 0;
    this.jamTimer = 0;
    this.lightOn = true;
    this.vhsActive = false;
  }

  toggleLight(): void {
    if (this.battery <= 0.5) {
      this.lightOn = false;
      return;
    }
    this.lightOn = !this.lightOn;
  }

  triggerJam(seconds: number, batteryPenalty = 0): void {
    this.jamTimer = Math.max(this.jamTimer, seconds);
    this.battery = clamp(this.battery - batteryPenalty, 0, 100);
    if (this.battery <= 0.5) this.lightOn = false;
  }

  canFlash(): boolean {
    return this.flashCooldown <= 0 && this.jamTimer <= 0 && this.battery >= 15;
  }

  consumeFlash(): boolean {
    if (!this.canFlash()) return false;
    this.flashCooldown = this.flashCooldownMax;
    this.battery = clamp(this.battery - 15, 0, 100);
    return true;
  }

  recharge(dt: number): void {
    this.battery = clamp(this.battery + CONFIG.camcorder.batteryRechargePerSec * dt, 0, 100);
    this.flashCooldown = Math.max(0, this.flashCooldown - dt * 6);
  }

  update(dt: number, camPos: Vector3, camDir: Vector3): void {
    if (this.flashCooldown > 0) this.flashCooldown = Math.max(0, this.flashCooldown - dt);
    if (this.jamTimer > 0) this.jamTimer = Math.max(0, this.jamTimer - dt);

    if (this.lightOn && this.battery > 0) {
      this.battery = clamp(this.battery - CONFIG.camcorder.lightDrainPerSec * this.drainMul * dt, 0, 100);
      if (this.battery <= 0.1) this.lightOn = false;
    } else if (!this.lightOn && this.battery < 35) {
      // Légère récupération de secours pour éviter tout softlock dans le noir
      this.battery = clamp(this.battery + 1.2 * dt, 0, 35);
    }

    this.light.position.copyFrom(camPos);
    this.light.direction.copyFrom(camDir);

    if (!this.lightOn || this.jamTimer > 0) {
      this.light.intensity = this.jamTimer > 0 ? (Math.random() > 0.65 ? 1.1 : 0.04) : 0;
    } else {
      const lowFlicker = this.battery < 15 ? 0.55 + 0.45 * Math.sin(performance.now() * 0.04) : 1;
      this.light.intensity = (this.vhsActive ? 1.65 : 1.25) * lowFlicker;
    }
  }

  dispose(): void {
    this.light.dispose();
  }
}
