import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CONFIG } from "../config";
import type { GameplayContext } from "./Context";
import type { InteractionSystem } from "./Interaction";
import type { WaterSystem } from "./WaterSystem";

interface PumpUnit {
  id: string;
  targetRoomId: string;
  pos: Vector3;
  active: boolean;
  done: boolean;
  timer: number;
  noiseTick: number;
}

/**
 * Pompes de vidange : vident un bassin en 15s (vitesse restaurée + affaiblissement du Sillage),
 * mais génèrent un vacarme industriel attirant toutes les entités proches.
 */
export class PumpsSystem {
  private units: PumpUnit[] = [];

  constructor(
    private readonly ctx: GameplayContext,
    private readonly water: WaterSystem,
    private readonly interactions: InteractionSystem,
  ) {
    this.buildPumps();
  }

  private buildPumps(): void {
    const { world, events } = this.ctx;
    for (const poi of world.grid.layout.pois) {
      if (poi.kind !== "pump") continue;
      const node = world.props.track(world.props.kit.createPumpUnit(`pump_${poi.id}`));
      node.position.set(poi.x, poi.y - 1.15, poi.z);
      node.rotation.y = poi.yaw;

      const unit: PumpUnit = {
        id: poi.id,
        targetRoomId: poi.meta || "main_pool",
        pos: new Vector3(poi.x, poi.y, poi.z),
        active: false,
        done: false,
        timer: 0,
        noiseTick: 0,
      };
      this.units.push(unit);

      this.interactions.register({
        id: `int_${poi.id}`,
        position: unit.pos,
        radius: 2.7,
        enabled: true,
        getPrompt: () => {
          if (unit.done) return "Bassin déjà vidangé";
          if (unit.active) return `Pompe en marche (${Math.ceil(unit.timer)}s — vacarme !)`;
          return `Activer la Pompe de Vidange (${unit.targetRoomId})`;
        },
        onInteract: () => {
          if (unit.active || unit.done) return;
          unit.active = true;
          unit.timer = CONFIG.gameplay.pumpDuration;
          this.water.drainRoom(unit.targetRoomId);
          events.emit("pump:activated", { pumpId: unit.id, zoneId: unit.targetRoomId });
          events.emit("hud:toast", {
            text: `Pompe lancée — vidange en cours (vacarme 15s, attention aux entités !)`,
            tone: "warn",
          });
        },
      });
    }
  }

  update(dt: number): void {
    for (const u of this.units) {
      if (!u.active) continue;
      u.timer -= dt;
      u.noiseTick -= dt;
      if (u.noiseTick <= 0) {
        u.noiseTick = 1.6;
        this.ctx.events.emit("noise:emit", {
          pos: u.pos.clone(),
          radius: CONFIG.gameplay.pumpNoiseRadius,
          kind: "pump",
          priority: 4,
        });
      }
      if (u.timer <= 0) {
        u.active = false;
        u.done = true;
        this.ctx.events.emit("hud:toast", { text: `Vidange terminée (${u.targetRoomId})`, tone: "ok" });
      }
    }
  }

  get drainedPumpsCount(): number {
    return this.units.filter((u) => u.done || u.active).length;
  }
}
