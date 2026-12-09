import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";
import { CONFIG } from "../config";
import { DEBUG } from "../core/Debug";
import type { EventBus } from "../core/Events";
import type { Input } from "../core/Input";
import type { SettingsData } from "../core/Settings";
import { CharacterMover } from "../physics/CharacterMover";
import type { CollisionWorld } from "../physics/CollisionWorld";
import { WaterGlobals } from "../render/WaterPlugin";
import type { SoundDirector } from "../audio/SoundDirector";
import { BreathReserve } from "./BreathReserve";
import { CameraRig } from "./CameraRig";
import { Camcorder } from "./Camcorder";
import { Stamina } from "./Stamina";

export interface WaterSample {
  inWater: boolean;
  depth: number;
  surfaceY: number;
}

export class Player {
  readonly mover: CharacterMover;
  readonly rig: CameraRig;
  readonly camcorder: Camcorder;
  readonly stamina = new Stamina();
  readonly breath = new BreathReserve();
  controlEnabled = true;
  crouching = false;
  sprinting = false;
  submerged = false;
  inWater = false;
  waterDepth = 0;
  hidden = false;
  hiddenSpotId: string | null = null;
  wetTimer = 0;
  stillTimer = 0;
  private stepAccum = 0;
  private rippleAccum = 0;

  constructor(
    scene: Scene,
    startPos: Vector3,
    startYaw: number,
    private readonly events: EventBus,
    private readonly sound: SoundDirector,
  ) {
    this.mover = new CharacterMover(startPos);
    this.rig = new CameraRig(scene, startPos.add(new Vector3(0, CONFIG.player.eyeHeight, 0)));
    this.rig.setRotation(startYaw, 0);
    this.camcorder = new Camcorder(scene);
  }

  get position(): Vector3 {
    return this.mover.position;
  }

  get eyePosition(): Vector3 {
    return this.rig.camera.position;
  }

  teleport(pos: Vector3, yaw?: number): void {
    this.mover.teleport(pos);
    if (yaw !== undefined) this.rig.setRotation(yaw, 0);
  }

  update(
    dt: number,
    input: Input,
    settings: SettingsData,
    collision: CollisionWorld,
    sampleWater: (x: number, y: number, z: number) => WaterSample,
  ): void {
    if (!this.controlEnabled) {
      this.camcorder.update(dt, this.rig.camera.position, this.rig.getForwardVector());
      return;
    }

    // Rotation souris
    const { dx, dy } = input.consumeLook();
    const sens = 0.0022 * settings.mouseSensitivity;
    const inv = settings.invertY ? -1 : 1;
    this.rig.setRotation(this.rig.yaw + dx * sens, this.rig.pitch + dy * sens * inv);
    this.rig.lookingBehind = input.isDown("lookBehind");

    // Contrôles Caméscope
    if (input.wasPressed("flashlight")) {
      this.camcorder.toggleLight();
      this.sound.sfx.playUiClick();
    }
    if (settings.camcorderToggle) {
      if (input.wasPressed("camcorder")) {
        this.camcorder.vhsActive = !this.camcorder.vhsActive;
        this.sound.sfx.playCamcorderToggle(this.camcorder.vhsActive);
      }
    } else {
      const wantVhs = input.isDown("camcorder");
      if (wantVhs !== this.camcorder.vhsActive) {
        this.camcorder.vhsActive = wantVhs;
        this.sound.sfx.playCamcorderToggle(wantVhs);
      }
    }

    // Surcharge Flash
    if (input.wasPressed("flash") && this.camcorder.consumeFlash()) {
      this.events.emit("player:flash", { pos: this.eyePosition.clone() });
      this.events.emit("noise:emit", { pos: this.position.clone(), radius: 18, kind: "flash", priority: 2 });
    }

    // Caché dans un casier/cabine : pas de déplacement tant qu'on ne ressort pas
    if (this.hidden) {
      this.sprinting = false;
      this.stillTimer += dt;
      this.rig.update(dt, this.mover.position, CONFIG.player.eyeHeight * 0.92, 0, settings.fovDeg, this.camcorder.vhsActive, false);
      this.camcorder.update(dt, this.rig.camera.position, this.rig.getForwardVector());
      return;
    }

    // Échantillonnage de l'eau à la position courante
    const ws = sampleWater(this.mover.position.x, this.mover.position.y, this.mover.position.z);
    this.inWater = ws.inWater;
    this.waterDepth = ws.depth;
    if (ws.inWater) this.wetTimer = 14;
    else if (this.wetTimer > 0) this.wetTimer = Math.max(0, this.wetTimer - dt);

    // Accroupi / Plongée
    const wantCrouch = input.isDown("crouch");
    if (wantCrouch) {
      this.crouching = true;
    } else if (this.crouching && this.mover.canStandUp(collision, CONFIG.player.height)) {
      this.crouching = false;
    }
    this.mover.height = this.crouching ? CONFIG.player.crouchHeight : CONFIG.player.height;

    const targetEye = this.crouching ? CONFIG.player.crouchEyeHeight : CONFIG.player.eyeHeight;
    const nowSubmerged = ws.inWater && this.mover.position.y + targetEye < ws.surfaceY - 0.04;
    if (nowSubmerged !== this.submerged) {
      this.submerged = nowSubmerged;
      this.events.emit("player:submerged", { submerged: nowSubmerged });
      this.sound.sfx.playSplash(0.8);
    }

    // Apnée
    const drowned = this.breath.update(dt, this.submerged);
    if (drowned && !DEBUG.godMode) {
      this.events.emit("player:killed", { killer: "Apnée", reason: "Votre souffle s'est épuisé sous la surface." });
      return;
    }

    // Direction de déplacement
    let fwd = 0;
    let strafe = 0;
    if (input.isDown("forward")) fwd += 1;
    if (input.isDown("backward")) fwd -= 1;
    if (input.isDown("right")) strafe += 1;
    if (input.isDown("left")) strafe -= 1;

    const len = Math.hypot(fwd, strafe);
    if (len > 0) {
      fwd /= len;
      strafe /= len;
      this.stillTimer = 0;
    } else {
      this.stillTimer += dt;
    }

    const wantSprint = input.isDown("sprint") && fwd > 0.1 && !this.crouching && !this.submerged;
    this.sprinting = wantSprint && !this.stamina.exhausted && len > 0;
    this.stamina.update(dt, this.sprinting, this.inWater);

    let speed: number = CONFIG.player.walkSpeed;
    if (this.submerged) speed = CONFIG.player.swimSpeed;
    else if (this.crouching) speed = CONFIG.player.crouchSpeed;
    else if (this.sprinting) speed = CONFIG.player.sprintSpeed;

    if (this.inWater && !this.submerged) {
      speed *= this.sprinting ? CONFIG.player.waterSprintMul : CONFIG.player.waterWalkMul;
    }
    if (DEBUG.noclip) speed *= 2.4;

    const sinY = Math.sin(this.rig.yaw);
    const cosY = Math.cos(this.rig.yaw);
    const vx = (sinY * fwd + cosY * strafe) * speed;
    const vz = (cosY * fwd - sinY * strafe) * speed;

    // Saut ou remontée en nage
    if (input.wasPressed("jump") && this.mover.grounded && !this.crouching) {
      this.mover.velocity.y = CONFIG.player.jumpSpeed;
      this.mover.grounded = false;
    } else if (DEBUG.noclip) {
      this.mover.velocity.y = (input.isDown("jump") ? 6 : 0) - (input.isDown("crouch") ? 6 : 0);
    } else if (this.inWater && ws.depth > 1.0 && input.isDown("jump")) {
      this.mover.velocity.y = 2.6;
    }

    this.mover.move(collision, vx, vz, dt, DEBUG.noclip, this.inWater && ws.depth > 0.9);

    const horizSpeed = len > 0 ? speed : 0;
    if (horizSpeed > 0.3 && (this.mover.grounded || this.inWater)) {
      this.stepAccum += dt * (this.sprinting ? 2.7 : this.crouching ? 1.2 : 1.9);
      if (this.stepAccum >= 1) {
        this.stepAccum = 0;
        this.sound.sfx.playFootstep(this.inWater, this.sprinting);
        const radius = this.inWater
          ? this.sprinting
            ? 24
            : this.crouching
              ? 6
              : 15
          : this.sprinting
            ? 14
            : this.crouching
              ? 2
              : 6;
        this.events.emit("noise:emit", {
          pos: this.position.clone(),
          radius,
          kind: this.inWater ? "splash" : this.sprinting ? "sprint" : "footstep",
          priority: this.inWater && this.sprinting ? 3 : 1,
        });
      }

      if (this.inWater) {
        this.rippleAccum += dt;
        if (this.rippleAccum >= 0.45) {
          this.rippleAccum = 0;
          WaterGlobals.addRipple(this.position.x, this.position.z, this.sprinting ? 1.15 : 0.65);
        }
      }
    }

    this.rig.update(dt, this.mover.position, targetEye, horizSpeed, settings.fovDeg, this.camcorder.vhsActive, this.sprinting);
    this.camcorder.update(dt, this.rig.camera.position, this.rig.getForwardVector());
  }

  dispose(): void {
    this.camcorder.dispose();
  }
}
