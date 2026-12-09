import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CONFIG } from "../config";
import { DEBUG } from "../core/Debug";
import type { Gameplay } from "../gameplay/Gameplay";
import type { BuiltEntityModel } from "./EntityModels";
import type { Navigation } from "./Navigation";

export type EntityState = "patrol" | "investigate" | "chase" | "stunned";

export abstract class EntityBase {
  readonly id: string;
  readonly displayName: string;
  position: Vector3;
  yaw = 0;
  state: EntityState = "patrol";
  stunTimer = 0;
  protected path: Vector3[] = [];
  protected pathIdx = 0;
  protected repathTimer = 0;
  protected animTime = 0;
  protected wasChasing = false;
  protected tellTimer = 0;

  constructor(
    id: string,
    displayName: string,
    startPos: Vector3,
    protected readonly model: BuiltEntityModel,
    protected readonly nav: Navigation,
    protected readonly gameplay: Gameplay,
  ) {
    this.id = id;
    this.displayName = displayName;
    this.position = startPos.clone();
    this.model.root.position.copyFrom(this.position);
  }

  stun(seconds = CONFIG.camcorder.flashStunDuration): void {
    this.stunTimer = Math.max(this.stunTimer, seconds);
    this.state = "stunned";
    this.gameplay.ctx.events.emit("entity:stunned", { entityId: this.id });
  }

  protected setTarget(dest: Vector3): void {
    this.path = this.nav.computePath(this.position, dest);
    this.pathIdx = this.path.length > 1 ? 1 : 0;
  }

  protected followPath(dt: number, speed: number): number {
    if (this.path.length === 0 || this.pathIdx >= this.path.length) return 0;
    const wp = this.path[this.pathIdx]!;
    const delta = new Vector3(wp.x - this.position.x, 0, wp.z - this.position.z);
    const dist = delta.length();
    if (dist < 0.45) {
      this.pathIdx++;
      return 0;
    }
    const step = Math.min(dist, speed * dt);
    const dir = delta.scale(1 / dist);
    this.position.x += dir.x * step;
    this.position.z += dir.z * step;
    // Aligner Y sur le sol de la salle
    const cell = this.gameplay.ctx.world.grid.worldToCell(this.position.x, this.position.z);
    if (cell && cell.roomId) {
      this.position.y += (cell.floorY - this.position.y) * Math.min(1, dt * 8);
    }
    this.yaw = Math.atan2(dir.x, dir.z);
    this.model.root.position.copyFrom(this.position);
    this.model.root.rotation.y = this.yaw;
    return speed;
  }

  protected pickPatrolPoint(preferFlooded: boolean): Vector3 {
    const rooms = this.gameplay.ctx.world.grid.layout.rooms;
    const pool = preferFlooded ? rooms.filter((r) => r.flooded) : rooms;
    const list = pool.length > 0 ? pool : rooms;
    const r = this.gameplay.ctx.rng.pick(list);
    const cs = this.gameplay.ctx.world.grid.cellSize;
    return new Vector3((r.x + r.w * 0.5) * cs, r.floorY, (r.z + r.h * 0.5) * cs);
  }

  protected checkKillPlayer(killDist = 1.25): boolean {
    const { player, events } = this.gameplay.ctx;
    if (DEBUG.godMode || player.hidden || !player.controlEnabled) return false;
    const d = this.position.subtract(player.position).length();
    if (d <= killDist) {
      events.emit("player:killed", {
        killer: this.displayName,
        reason: `${this.displayName} vous a rattrapé dans le complexe.`,
      });
      return true;
    }
    return false;
  }

  protected updateChaseEvents(chasingNow: boolean): void {
    if (chasingNow && !this.wasChasing) {
      this.wasChasing = true;
      this.gameplay.ctx.events.emit("entity:chaseStarted", { entityId: this.id });
    } else if (!chasingNow && this.wasChasing) {
      this.wasChasing = false;
      this.gameplay.ctx.events.emit("entity:chaseEscaped", { entityId: this.id });
    }
  }

  abstract update(dt: number): void;

  dispose(): void {
    this.model.root.dispose();
  }
}
