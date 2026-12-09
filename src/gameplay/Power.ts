import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { GameplayContext } from "./Context";
import type { InteractionSystem } from "./Interaction";

interface BreakerUnit {
  id: string;
  zone: string;
  slots: number[];
  tripped: boolean;
  pos: Vector3;
}

/**
 * Disjoncteurs muraux : certaines zones peuvent subir des coupures (spontanées ou provoquées
 * par La Colonne Nulle). Réarmer le panneau rallume les néons et aide à figer La Colonne Nulle.
 */
export class PowerSystem {
  private units: BreakerUnit[] = [];
  private tripCooldown = 48;

  constructor(
    private readonly ctx: GameplayContext,
    private readonly interactions: InteractionSystem,
  ) {
    this.buildBreakers();
  }

  private buildBreakers(): void {
    const { scene, world, events, sound, lightAnimator } = this.ctx;
    for (const poi of world.grid.layout.pois) {
      if (poi.kind !== "breaker") continue;
      const box = MeshBuilder.CreateBox(`breaker_${poi.id}`, { width: 0.52, height: 0.78, depth: 0.2 }, scene);
      box.position.set(poi.x, poi.y, poi.z);
      box.rotation.y = poi.yaw;
      box.material = world.materials.getSolid(scene, "breaker_steel", new Color3(0.32, 0.36, 0.38), 0.55, 0.45).material;
      box.isPickable = false;

      const slots = poi.meta === "west" ? [1, 3, 4, 9] : [2, 5, 6, 8];
      const unit: BreakerUnit = {
        id: poi.id,
        zone: poi.meta ?? "west",
        slots,
        tripped: false,
        pos: new Vector3(poi.x, poi.y, poi.z),
      };
      this.units.push(unit);

      this.interactions.register({
        id: `int_${poi.id}`,
        position: unit.pos,
        radius: 2.6,
        enabled: true,
        getPrompt: () => (unit.tripped ? `Réarmer le Disjoncteur (${unit.zone.toUpperCase()})` : "Disjoncteur armé (courant nominal)"),
        onInteract: () => {
          if (!unit.tripped) return;
          unit.tripped = false;
          for (const s of unit.slots) lightAnimator.clearSlotOverride(s);
          sound.sfx.playUiClick();
          events.emit("breaker:restored", { breakerId: unit.id, zoneId: unit.zone });
          events.emit("hud:toast", { text: `Éclairage rétabli dans le secteur ${unit.zone.toUpperCase()}`, tone: "ok" });
        },
      });
    }
  }

  tripZone(zone: string): void {
    const u = this.units.find((b) => b.zone === zone);
    if (!u || u.tripped) return;
    u.tripped = true;
    for (const s of u.slots) this.ctx.lightAnimator.setSlotOverride(s, 0.05);
    this.ctx.events.emit("hud:toast", { text: `Coupure de courant — Secteur ${zone.toUpperCase()} !`, tone: "warn" });
  }

  isSlotDark(slot: number): boolean {
    if (this.ctx.modifiers.blackout) return true;
    for (const u of this.units) {
      if (u.tripped && u.slots.includes(slot)) return true;
    }
    return false;
  }

  update(dt: number): void {
    if (this.ctx.modifiers.blackout) return;
    this.tripCooldown -= dt;
    if (this.tripCooldown <= 0) {
      this.tripCooldown = this.ctx.stratum === "annexe" ? 55 : 95;
      const candidate = this.units.find((u) => !u.tripped);
      if (candidate && this.ctx.rng.chance(this.ctx.stratum === "annexe" ? 0.65 : 0.35)) {
        this.tripZone(candidate.zone);
      }
    }
  }
}
