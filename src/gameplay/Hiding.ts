import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { GAMEPLAY_RULES } from "./data/rules";
import type { GameplayContext } from "./Context";
import type { InteractionSystem } from "./Interaction";

export interface HidingSpot {
  id: string;
  roomId: string;
  insidePos: Vector3;
  exitPos: Vector3;
  yaw: number;
  uses: number;
}

export class HidingSystem {
  readonly spots: HidingSpot[] = [];
  private activeSpot: HidingSpot | null = null;
  private roomUseCount = new Map<string, number>();

  constructor(
    private readonly ctx: GameplayContext,
    private readonly interactions: InteractionSystem,
  ) {
    this.buildSpots();
  }

  private buildSpots(): void {
    const { world, player, sound, events } = this.ctx;
    const kit = world.props.kit;

    for (const poi of world.grid.layout.pois) {
      if (poi.kind !== "hiding_locker" && poi.kind !== "hiding_shower") continue;

      const node = world.props.track(kit.createLocker(`hide_mesh_${poi.id}`));
      node.position.set(poi.x, poi.y, poi.z);
      node.rotation.y = poi.yaw;

      const fwd = new Vector3(Math.sin(poi.yaw), 0, Math.cos(poi.yaw));
      const spot: HidingSpot = {
        id: poi.id,
        roomId: poi.roomId,
        insidePos: new Vector3(poi.x, poi.y, poi.z),
        exitPos: new Vector3(poi.x + fwd.x * 1.15, poi.y, poi.z + fwd.z * 1.15),
        yaw: poi.yaw,
        uses: 0,
      };
      this.spots.push(spot);

      this.interactions.register({
        id: `int_${poi.id}`,
        position: new Vector3(poi.x, poi.y + 1.2, poi.z),
        radius: 2.5,
        enabled: true,
        getPrompt: () => {
          if (player.hidden) {
            return player.hiddenSpotId === spot.id ? "Sortir de la cachette" : null;
          }
          return poi.kind === "hiding_shower" ? "Se cacher dans la cabine de douche" : "Se cacher dans le casier";
        },
        onInteract: () => {
          if (player.hidden && this.activeSpot) {
            this.exitHiding();
          } else {
            this.enterHiding(spot);
            const count = (this.roomUseCount.get(spot.roomId) ?? 0) + 1;
            this.roomUseCount.set(spot.roomId, count);
            if (count >= GAMEPLAY_RULES.hidingCampPenaltyThreshold) {
              events.emit("hud:toast", { text: "Les entités surveillent cette zone — changez de cachette !", tone: "warn" });
              events.emit("noise:emit", { pos: spot.insidePos.clone(), radius: 22, kind: "door", priority: 2 });
            }
          }
          sound.sfx.playDoor(player.hidden);
        },
      });
    }
  }

  enterHiding(spot: HidingSpot): void {
    this.activeSpot = spot;
    spot.uses++;
    this.ctx.player.hidden = true;
    this.ctx.player.hiddenSpotId = spot.id;
    this.ctx.player.teleport(spot.insidePos, spot.yaw);
  }

  exitHiding(): void {
    if (!this.activeSpot) return;
    const exit = this.activeSpot.exitPos;
    this.activeSpot = null;
    this.ctx.player.hidden = false;
    this.ctx.player.hiddenSpotId = null;
    this.ctx.player.teleport(exit);
  }

  isRoomOverused(roomId: string): boolean {
    return (this.roomUseCount.get(roomId) ?? 0) >= GAMEPLAY_RULES.hidingCampPenaltyThreshold;
  }
}
