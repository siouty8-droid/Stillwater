import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { GAMEPLAY_RULES } from "./data/rules";
import type { GameplayContext } from "./Context";
import type { InteractionSystem } from "./Interaction";
import type { Inventory } from "./Inventory";
import type { WaterSystem } from "./WaterSystem";

interface ValveUnit {
  id: string;
  pos: Vector3;
  opened: boolean;
  node: { rotation: Vector3 };
}

/**
 * 3 Vannes de Pression ouvrables avec la Clé de Vanne :
 * ouvrir les 3 vidange totalement la Strate et déverrouille le Tunnel de Drainage Sec (Fin 3).
 */
export class ValvesSystem {
  readonly units: ValveUnit[] = [];
  openedCount = 0;

  constructor(
    private readonly ctx: GameplayContext,
    private readonly inventory: Inventory,
    private readonly water: WaterSystem,
    private readonly interactions: InteractionSystem,
  ) {
    this.buildValves();
  }

  private buildValves(): void {
    const { world, events } = this.ctx;
    for (const poi of world.grid.layout.pois) {
      if (poi.kind !== "valve") continue;
      const node = world.props.track(world.props.kit.createValveWheel(`valve_${poi.id}`));
      node.position.set(poi.x, poi.y, poi.z);
      node.rotation.y = poi.yaw;

      const unit: ValveUnit = {
        id: poi.id,
        pos: new Vector3(poi.x, poi.y, poi.z),
        opened: false,
        node,
      };
      this.units.push(unit);

      this.interactions.register({
        id: `int_${poi.id}`,
        position: unit.pos,
        radius: 2.8,
        enabled: true,
        getPrompt: () => {
          if (unit.opened) return "Vanne de Pression ouverte";
          if (!this.inventory.hasValveKey) return "Vanne bloquée — Clé de Vanne requise";
          return `Ouvrir la Vanne de Pression (${this.openedCount}/${GAMEPLAY_RULES.valveRequiredCount})`;
        },
        onInteract: () => {
          if (unit.opened) return;
          if (!this.inventory.hasValveKey) {
            events.emit("hud:toast", { text: "Trouvez d'abord la Clé de Vanne Hydraulique", tone: "warn" });
            return;
          }
          unit.opened = true;
          this.openedCount++;
          unit.node.rotation.z += Math.PI * 1.5;
          events.emit("valve:opened", {
            valveId: unit.id,
            openedCount: this.openedCount,
            totalCount: GAMEPLAY_RULES.valveRequiredCount,
          });
          events.emit("noise:emit", { pos: unit.pos.clone(), radius: 22, kind: "valve", priority: 2 });

          if (this.openedCount >= GAMEPLAY_RULES.valveRequiredCount) {
            this.water.drainAll();
            events.emit("hud:toast", {
              text: "DRAINAGE TOTAL ACTIVÉ ! La trappe du Collecteur de Drainage est déverrouillée (Fin 3)",
              tone: "ok",
            });
          } else {
            events.emit("hud:toast", {
              text: `Vanne ouverte (${this.openedCount}/${GAMEPLAY_RULES.valveRequiredCount})`,
              tone: "info",
            });
          }
        },
      });
    }
  }

  get allOpened(): boolean {
    return this.openedCount >= GAMEPLAY_RULES.valveRequiredCount;
  }
}
