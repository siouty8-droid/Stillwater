import type { Input } from "../core/Input";
import { AnomaliesSystem } from "./Anomalies";
import { AnomalyScanner } from "./AnomalyScanner";
import type { GameplayContext } from "./Context";
import { DoorsSystem } from "./Doors";
import { EasterEggsSystem } from "./EasterEggs";
import { ElevatorSystem } from "./Elevator";
import { ExitsSystem } from "./Exits";
import { HidingSystem } from "./Hiding";
import { InteractionSystem } from "./Interaction";
import { Inventory } from "./Inventory";
import { ItemsSystem } from "./Items";
import { Journal } from "./Journal";
import { NoiseSystem } from "./Noise";
import { PowerSystem } from "./Power";
import { PumpsSystem } from "./Pumps";
import { ScareEvents } from "./ScareEvents";
import { ValvesSystem } from "./Valves";
import { WaterSystem } from "./WaterSystem";

/**
 * Orchestrateur principal du Gameplay d'une Strate.
 */
export class Gameplay {
  readonly noise: NoiseSystem;
  readonly water: WaterSystem;
  readonly interactions = new InteractionSystem();
  readonly inventory = new Inventory();
  readonly items: ItemsSystem;
  readonly doors: DoorsSystem;
  readonly hiding: HidingSystem;
  readonly pumps: PumpsSystem;
  readonly valves: ValvesSystem;
  readonly power: PowerSystem;
  readonly elevator: ElevatorSystem;
  readonly anomalies: AnomaliesSystem;
  readonly scanner: AnomalyScanner;
  readonly easterEggs: EasterEggsSystem;
  readonly exits: ExitsSystem;
  readonly journal = new Journal();
  readonly scares: ScareEvents;
  private unsubFlash: () => void;

  constructor(
    readonly ctx: GameplayContext,
    getRunTimeSec: () => number,
  ) {
    this.noise = new NoiseSystem(ctx.events);
    this.water = new WaterSystem(ctx.world, ctx.modifiers.flood);
    this.items = new ItemsSystem(ctx, this.inventory, this.interactions);
    this.doors = new DoorsSystem(ctx, this.interactions);
    this.hiding = new HidingSystem(ctx, this.interactions);
    this.pumps = new PumpsSystem(ctx, this.water, this.interactions);
    this.valves = new ValvesSystem(ctx, this.inventory, this.water, this.interactions);
    this.power = new PowerSystem(ctx, this.interactions);
    this.elevator = new ElevatorSystem(ctx);
    this.anomalies = new AnomaliesSystem(ctx);
    this.scanner = new AnomalyScanner(ctx, this.anomalies);
    this.easterEggs = new EasterEggsSystem(ctx, this.inventory, this.interactions);
    this.exits = new ExitsSystem(
      ctx,
      this.anomalies,
      this.scanner,
      this.inventory,
      this.valves,
      this.elevator,
      this.interactions,
      getRunTimeSec,
    );
    this.scares = new ScareEvents(ctx);

    this.unsubFlash = ctx.events.on("player:flash", ({ pos }) => {
      this.anomalies.handleFlash(pos, 13.5);
    });
  }

  dispose(): void {
    this.unsubFlash();
    this.noise.dispose();
    this.exits.dispose();
    this.interactions.clear();
  }

  update(dt: number, input: Input): void {
    const { player, world } = this.ctx;
    this.noise.update(dt);
    this.water.update(dt);
    this.items.update(dt);
    this.doors.update(dt);
    this.pumps.update(dt);
    this.power.update(dt);
    this.elevator.update(dt);
    this.anomalies.update(dt);
    this.easterEggs.update(dt);
    this.scares.update(dt);

    if (!player.controlEnabled) return;

    // Mise à jour des interactions en vue
    this.interactions.update(player.eyePosition, player.rig.getForwardVector(), world.collision);

    const focused = this.interactions.focused;
    if (focused) {
      if (input.wasPressed("interact")) {
        focused.onInteract();
      } else if (focused.onHold && input.isDown("interact")) {
        focused.onHold(dt);
      }
    }

    // Scanner / Purge d'anomalies
    this.scanner.update(dt, input, Boolean(focused));
  }
}
