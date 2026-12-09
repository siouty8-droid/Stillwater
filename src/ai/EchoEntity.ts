import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { GAMEPLAY_RULES } from "../gameplay/data/rules";
import type { Gameplay } from "../gameplay/Gameplay";
import { animateEcho } from "./EntityAnimator";
import { EntityBase } from "./EntityBase";
import { buildEchoModel } from "./EntityModels";
import type { Navigation } from "./Navigation";

/**
 * L'ÉCHO (The Mimic) — Parasite Acoustique & Optique :
 * - Se déplace silencieusement vers les salles adjacentes au joueur et génère de faux indices audio ;
 * - Si le joueur le fixe à travers le viseur VHS > 1.2s, il pirate le caméscope et lance une charge rapide ;
 * - Contre-attaque immédiatement si le joueur purge par erreur une de ses fausses anomalies pièges.
 */
export class EchoEntity extends EntityBase {
  private mimicCooldown = 14;
  private stareTimer = 0;
  private chargeTimer = 0;
  private hackCount = 0;
  private unsubTrap: () => void;

  constructor(startPos: Vector3, nav: Navigation, gameplay: Gameplay) {
    super("echo", "L'Écho", startPos, buildEchoModel(gameplay.ctx.scene, gameplay.ctx.world.materials), nav, gameplay);
    this.setTarget(this.pickPatrolPoint(false));

    this.unsubTrap = gameplay.ctx.events.on("anomaly:echoTrap", ({ pos }) => {
      if (this.stunTimer > 0) return;
      this.position.copyFrom(pos.add(new Vector3(1.5, 0, 1.5)));
      this.state = "chase";
      this.chargeTimer = 6.5;
      this.hackCount++;
      gameplay.ctx.events.emit("entity:echoHack", { count: this.hackCount });
      gameplay.ctx.sound.sfx.playEntityTell("echo");
      this.setTarget(gameplay.ctx.player.position);
    });
  }

  override dispose(): void {
    this.unsubTrap();
    super.dispose();
  }

  override update(dt: number): void {
    this.animTime += dt;
    const { player, world, difficulty, sound, events, postFx } = this.gameplay.ctx;

    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      this.stareTimer = 0;
      animateEcho(this.model, this.animTime, false, true);
      this.updateChaseEvents(false);
      return;
    }

    const toMe = this.position.add(new Vector3(0, 1.4, 0)).subtract(player.eyePosition);
    const dist = toMe.length();
    const lookDot = dist > 0.1 ? Vector3.Dot(toMe.scale(1 / dist), player.rig.getForwardVector()) : 0;
    const hasLos = dist < 16 && world.collision.hasLineOfSight(player.eyePosition, this.position.add(new Vector3(0, 1.4, 0)));

    // Piratage VHS si le joueur regarde L'Écho au travers du viseur > 1.2s
    if (!player.hidden && player.camcorder.vhsActive && hasLos && lookDot > 0.85) {
      this.stareTimer += dt;
      postFx.distortion = Math.max(postFx.distortion, 0.35 + (this.stareTimer / GAMEPLAY_RULES.echoHackStareSec) * 0.55);
      if (this.stareTimer >= GAMEPLAY_RULES.echoHackStareSec) {
        this.stareTimer = 0;
        this.hackCount++;
        player.camcorder.triggerJam(2.6, 15);
        this.state = "chase";
        this.chargeTimer = 5.5;
        sound.sfx.playEntityTell("echo");
        events.emit("entity:echoHack", { count: this.hackCount });
        events.emit("entity:spottedPlayer", { entityId: this.id });
        events.emit("hud:toast", { text: "L'ÉCHO PIRATE VOTRE CAMÉSCOPE ! Détournez le regard ou Flash !", tone: "danger" });
      }
    } else {
      this.stareTimer = Math.max(0, this.stareTimer - dt * 1.5);
    }

    // Faux indices sonores quand L'Écho rôde à proximité
    this.mimicCooldown -= dt;
    if (this.mimicCooldown <= 0 && dist < 24 && this.state !== "chase") {
      this.mimicCooldown = this.gameplay.ctx.rng.range(12, 22);
      if (this.gameplay.ctx.rng.chance(0.5)) sound.sfx.playDoor(true);
      else sound.sfx.playSplash(0.6);
    }

    this.repathTimer -= dt;
    if (this.state === "chase") {
      this.chargeTimer -= dt;
      if (this.repathTimer <= 0 && !player.hidden) {
        this.setTarget(player.position);
        this.repathTimer = 0.4;
      }
      if (this.chargeTimer <= 0 || player.hidden) {
        this.state = "patrol";
        this.setTarget(this.pickPatrolPoint(false));
      }
    } else {
      if (this.repathTimer <= 0) {
        const noise = this.gameplay.noise.loudestNear(this.position, difficulty.hearingMul);
        if (noise) {
          this.state = "investigate";
          this.setTarget(noise.pos);
          this.repathTimer = 1.6;
        } else if (this.pathIdx >= this.path.length) {
          this.state = "patrol";
          this.setTarget(this.pickPatrolPoint(false));
          this.repathTimer = 1.5;
        }
      }
    }

    const baseSpeed = this.state === "chase" ? 5.9 : this.state === "investigate" ? 3.5 : 2.65;
    this.followPath(dt, baseSpeed * difficulty.entitySpeedMul);
    animateEcho(this.model, this.animTime, this.state === "chase", false);
    this.updateChaseEvents(this.state === "chase");
    this.checkKillPlayer(1.25);
  }
}
