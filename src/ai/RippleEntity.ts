import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Gameplay } from "../gameplay/Gameplay";
import { WaterGlobals } from "../render/WaterPlugin";
import { animateRipple } from "./EntityAnimator";
import { EntityBase } from "./EntityBase";
import { buildRippleModel } from "./EntityModels";
import type { Navigation } from "./Navigation";
import type { WetTracks } from "./WetTracks";

/**
 * LE SILLAGE (The Ripple) — Prédateur Aquatique & Acoustique :
 * - Patrouille prioritairement dans les bassins inondés ;
 * - Chasse au bruit (éclaboussures, pompes, faux positifs) et piste les traces mouillées fraîches ;
 * - Génère des anneaux de vagues, dépose des traces mouillées sur le sec, et fait grésiller le néon local ;
 * - Fortement affaibli/ralenti hors de l'eau (vidanger les bassins via les pompes est un contre-jeu majeur).
 */
export class RippleEntity extends EntityBase {
  private rippleEmit = 0;
  private lastRoomSlot = -1;
  private chaseTimer = 0;

  constructor(
    startPos: Vector3,
    nav: Navigation,
    gameplay: Gameplay,
    private readonly wetTracks: WetTracks,
  ) {
    super("ripple", "Le Sillage", startPos, buildRippleModel(gameplay.ctx.scene, gameplay.ctx.world.materials), nav, gameplay);
    this.setTarget(this.pickPatrolPoint(true));
  }

  override update(dt: number): void {
    this.animTime += dt;
    const { player, world, difficulty, sound, events, lightAnimator } = this.gameplay.ctx;

    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      animateRipple(this.model, this.animTime, 0, true);
      this.updateChaseEvents(false);
      return;
    }

    // Fait grésiller le néon au-dessus de sa position courante
    const curRoom = world.grid.roomAtWorld(this.position.x, this.position.z);
    if (curRoom && curRoom.lightSlot !== this.lastRoomSlot) {
      if (this.lastRoomSlot > 0) lightAnimator.clearSlotOverride(this.lastRoomSlot);
      this.lastRoomSlot = curRoom.lightSlot;
    }
    if (this.lastRoomSlot > 0 && !this.gameplay.power.isSlotDark(this.lastRoomSlot)) {
      lightAnimator.setSlotOverride(this.lastRoomSlot, 0.35 + 0.6 * Math.abs(Math.sin(this.animTime * 28)));
    }

    const myWater = this.gameplay.water.sampleAt(this.position.x, this.position.y, this.position.z);
    const inWater = myWater.inWater;

    // Rides visibles sur l'eau ou empreintes mouillées sur le sec
    this.rippleEmit += dt;
    if (this.rippleEmit >= 0.55) {
      this.rippleEmit = 0;
      if (inWater) WaterGlobals.addRipple(this.position.x, this.position.z, 1.15);
      else this.wetTracks.addTrack(this.position, this.yaw, "ripple");
    }

    // Détection visuelle courte (brise si le joueur plonge sous l'eau ou se cache)
    const distToPlayer = this.position.subtract(player.position).length();
    const canSeePlayer =
      !player.hidden &&
      !player.submerged &&
      distToPlayer < (player.camcorder.lightOn ? 11.5 : 6.5) &&
      world.collision.hasLineOfSight(
        this.position.add(new Vector3(0, 1.0, 0)),
        player.eyePosition,
      );

    this.repathTimer -= dt;
    if (canSeePlayer) {
      if (this.state !== "chase") {
        sound.sfx.playEntityTell("ripple");
        events.emit("entity:spottedPlayer", { entityId: this.id });
      }
      this.state = "chase";
      this.chaseTimer = 5.5;
      if (this.repathTimer <= 0) {
        this.setTarget(player.position);
        this.repathTimer = 0.45;
      }
    } else if (this.state === "chase") {
      this.chaseTimer -= dt;
      if (this.chaseTimer <= 0) {
        this.state = "patrol";
        this.setTarget(this.pickPatrolPoint(true));
      }
    }

    // Détection auditive & pistage des traces mouillées fraîches
    if (this.state !== "chase" && this.repathTimer <= 0) {
      const noise = this.gameplay.noise.loudestNear(this.position, difficulty.hearingMul * 1.15);
      if (noise) {
        this.state = "investigate";
        this.setTarget(noise.pos);
        this.repathTimer = 1.2;
      } else {
        const track = this.wetTracks.freshestPlayerTrackNear(this.position, 14);
        if (track) {
          this.state = "investigate";
          this.setTarget(track.pos);
          this.repathTimer = 1.4;
        }
      }
    }

    if (this.pathIdx >= this.path.length) {
      this.state = "patrol";
      this.setTarget(this.pickPatrolPoint(true));
    }

    // Vitesse : rapide dans l'eau, fortement pénalisé sur le sec (contre-jeu des pompes !)
    const baseSpeed = this.state === "chase" ? 5.65 : this.state === "investigate" ? 4.2 : 2.95;
    const terrainMul = inWater ? 1.12 : 0.56;
    const speed = baseSpeed * terrainMul * difficulty.entitySpeedMul;
    const moved = this.followPath(dt, speed);

    animateRipple(this.model, this.animTime, moved, false);
    this.updateChaseEvents(this.state === "chase");
    this.checkKillPlayer(1.22);
  }
}
