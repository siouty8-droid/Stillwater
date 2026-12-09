import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Gameplay } from "../gameplay/Gameplay";
import { animateColumn } from "./EntityAnimator";
import { EntityBase } from "./EntityBase";
import { buildColumnModel } from "./EntityModels";
import type { Navigation } from "./Navigation";

/**
 * LA COLONNE NULLE (The Null Column) — Stalker Architectural de Ligne de Vue :
 * - Ne bouge QUE hors du champ de vision du joueur OU dans l'obscurité complète (disjoncteur coupé / blackout) ;
 * - Se fige instantanément comme un pilier de soutien lorsqu'elle est regardée sous une lumière active ;
 * - Peut être bloquée derrière une porte coupe-feu fermée ;
 * - Provoque des chutes de tension locales en approchant.
 */
export class ColumnEntity extends EntityBase {
  private powerDrainCooldown = 28;
  private isFrozenBySight = false;

  constructor(startPos: Vector3, nav: Navigation, gameplay: Gameplay) {
    super("column", "La Colonne Nulle", startPos, buildColumnModel(gameplay.ctx.scene, gameplay.ctx.world.materials), nav, gameplay);
    this.setTarget(gameplay.ctx.player.position);
  }

  override update(dt: number): void {
    this.animTime += dt;
    const { player, world, difficulty, sound, events } = this.gameplay.ctx;

    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      animateColumn(this.model, this.animTime, false, true);
      this.updateChaseEvents(false);
      return;
    }

    const headPos = this.position.add(new Vector3(0, 1.8, 0));
    const toCol = headPos.subtract(player.eyePosition);
    const dist = toCol.length();
    const lookDot = dist > 0.1 ? Vector3.Dot(toCol.scale(1 / dist), player.rig.getForwardVector()) : 1;
    const hasLos = dist < 24 && world.collision.hasLineOfSight(player.eyePosition, headPos);

    const myRoom = world.grid.roomAtWorld(this.position.x, this.position.z);
    const roomDark = myRoom ? this.gameplay.power.isSlotDark(myRoom.lightSlot) : false;
    const illuminatedByLamp = player.camcorder.lightOn && lookDot > 0.72 && dist < 18 && hasLos;
    const isLit = !roomDark || illuminatedByLamp;

    // Figée uniquement si le joueur la voit ET qu'elle est éclairée
    const observed = !player.hidden && hasLos && lookDot > 0.56 && isLit;
    if (observed && !this.isFrozenBySight && dist < 14) {
      sound.sfx.playEntityTell("column");
    }
    this.isFrozenBySight = observed;

    // Chute de tension électrique si proche et active
    this.powerDrainCooldown -= dt;
    if (!observed && dist < 12 && this.powerDrainCooldown <= 0) {
      this.powerDrainCooldown = 36;
      const zone = this.position.x < world.grid.width * world.grid.cellSize * 0.5 ? "west" : "east";
      this.gameplay.power.tripZone(zone);
    }

    if (observed) {
      animateColumn(this.model, this.animTime, true, true);
      this.updateChaseEvents(false);
      return;
    }

    // Bloquée si une porte coupe-feu fermée se trouve juste devant elle
    if (this.path[this.pathIdx] && this.gameplay.doors.isBlockedByFireDoor(this.position, this.path[this.pathIdx]!)) {
      animateColumn(this.model, this.animTime, false, true);
      this.updateChaseEvents(false);
      return;
    }

    this.repathTimer -= dt;
    if (this.repathTimer <= 0) {
      if (!player.hidden && dist < 26) {
        if (this.state !== "chase") {
          events.emit("entity:spottedPlayer", { entityId: this.id });
        }
        this.state = "chase";
        this.setTarget(player.position);
        this.repathTimer = 0.6;
      } else {
        this.state = "patrol";
        this.setTarget(this.pickPatrolPoint(false));
        this.repathTimer = 2.0;
      }
    }

    const speed = (this.state === "chase" ? 5.25 : 2.8) * difficulty.entitySpeedMul;
    this.followPath(dt, speed);
    animateColumn(this.model, this.animTime, this.state === "chase", false);
    this.updateChaseEvents(this.state === "chase" && dist < 12);
    this.checkKillPlayer(1.22);
  }
}
