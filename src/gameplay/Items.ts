import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { createCodeDecal } from "../world/decor/Decals";
import type { GameplayContext } from "./Context";
import { ARCHITECT_TAPES } from "./data/tapes";
import type { InteractionSystem } from "./Interaction";
import type { Inventory } from "./Inventory";

/**
 * Place dans la Strate :
 * - La Clé de Vanne (Fin 3) ;
 * - Les 4 Bandes Magnétiques de l'Architecte (Fin 4) ;
 * - Les 3 gravures murales du Code (indices 0, 1, 2) pour la Fin 5 (le 4e est via Radio 104.7) ;
 * - Les bornes murales de recharge Caméscope/Flash.
 */
export class ItemsSystem {
  private animatedMeshes: Array<{ node: { rotation: Vector3 }; baseY: number }> = [];

  constructor(
    private readonly ctx: GameplayContext,
    private readonly inventory: Inventory,
    private readonly interactions: InteractionSystem,
  ) {
    this.spawnAll();
  }

  private spawnAll(): void {
    const { scene, world, events, sound, resetCode } = this.ctx;
    const kit = world.props.kit;

    for (const poi of world.grid.layout.pois) {
      if (poi.kind === "valve_key") {
        const keyMesh = MeshBuilder.CreateBox("item_valve_key", { width: 0.44, height: 0.12, depth: 0.18 }, scene);
        keyMesh.position.set(poi.x, poi.y, poi.z);
        keyMesh.material = world.materials.emissive.get(scene, "key_brass", new Color3(0.96, 0.78, 0.24), 1.4);
        keyMesh.isPickable = false;
        this.animatedMeshes.push({ node: keyMesh, baseY: poi.y });

        const inter = this.interactions.register({
          id: poi.id,
          position: new Vector3(poi.x, poi.y, poi.z),
          radius: 2.5,
          enabled: true,
          getPrompt: () => (this.inventory.hasValveKey ? null : "Prendre la Clé de Vanne Hydraulique"),
          onInteract: () => {
            this.inventory.hasValveKey = true;
            keyMesh.setEnabled(false);
            inter.enabled = false;
            sound.sfx.playUiClick();
            events.emit("hud:toast", { text: "Clé de Vanne récupérée (Fin 3 : ouvrez les 3 vannes)", tone: "ok" });
          },
        });
      } else if (poi.kind === "tape_spot") {
        const idx = Number(poi.meta ?? "0");
        const tapeDef = ARCHITECT_TAPES[idx]!;
        const node = world.props.track(kit.createMagneticTape(`tape_${idx}`));
        node.position.set(poi.x, poi.y, poi.z);
        node.rotation.y = poi.yaw;
        this.animatedMeshes.push({ node, baseY: poi.y });

        const inter = this.interactions.register({
          id: poi.id,
          position: new Vector3(poi.x, poi.y, poi.z),
          radius: 2.6,
          enabled: true,
          getPrompt: () => `Collecter ${tapeDef.code} (Bande de l'Architecte)`,
          onInteract: () => {
            if (!this.inventory.addTape(idx)) return;
            node.setEnabled(false);
            inter.enabled = false;
            sound.sfx.playUiClick();
            events.emit("tape:collected", { tapeIndex: idx, totalCollected: this.inventory.tapesCollected.size });
            events.emit("hud:toast", {
              text: `${tapeDef.title} (${this.inventory.tapesCollected.size}/4) — Voir Carnet [Tab]`,
              tone: "info",
            });
          },
        });
      } else if (poi.kind === "code_spot") {
        const idx = Number(poi.meta ?? "0");
        const digit = resetCode[idx] ?? 0;
        const decal = createCodeDecal(scene, world.materials, `code_decal_${idx}`, `NOYAU #${idx + 1}`, digit);
        decal.position.set(poi.x, poi.y, poi.z);
        decal.rotation.y = poi.yaw;

        this.interactions.register({
          id: poi.id,
          position: new Vector3(poi.x, poi.y, poi.z),
          radius: 3.1,
          enabled: true,
          getPrompt: () =>
            this.inventory.discoveredCodeDigits[idx] === null
              ? `Noter l'indice du Noyau #${idx + 1} (${digit})`
              : `Indice Noyau #${idx + 1} : ${digit} (noté)`,
          onInteract: () => {
            if (this.inventory.recordCodeDigit(idx, digit)) {
              sound.sfx.playUiClick();
              events.emit("code:digitFound", { index: idx, digit, source: "gravure" });
              events.emit("hud:toast", {
                text: `Code Noyau #${idx + 1} = ${digit} (${this.inventory.formattedCode})`,
                tone: "ok",
              });
            }
          },
        });
      } else if (poi.kind === "recharge_station") {
        const box = MeshBuilder.CreateBox(`recharge_${poi.id}`, { width: 0.45, height: 0.72, depth: 0.22 }, scene);
        box.position.set(poi.x, poi.y, poi.z);
        box.rotation.y = poi.yaw;
        box.material = world.materials.emissive.get(scene, "recharge_cyan", new Color3(0.18, 0.88, 0.96), 1.2);
        box.isPickable = false;

        this.interactions.register({
          id: poi.id,
          position: new Vector3(poi.x, poi.y, poi.z),
          radius: 2.6,
          enabled: true,
          getPrompt: () =>
            this.ctx.player.camcorder.battery < 98 || this.ctx.player.camcorder.flashCooldown > 1
              ? "Recharger Batterie & Condensateur Flash (maintenir)"
              : "Batterie & Flash à 100%",
          onInteract: () => {
            this.ctx.player.camcorder.recharge(0.6);
            sound.sfx.playUiClick();
          },
          onHold: (dt) => {
            this.ctx.player.camcorder.recharge(dt);
          },
        });
      }
    }
  }

  update(dt: number): void {
    for (const a of this.animatedMeshes) {
      a.node.rotation.y += dt * 1.1;
    }
  }
}
