import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CollisionMask, makeBox } from "../physics/Collider";
import { createSignPlate } from "../world/decor/Decals";
import type { BuiltDoorSlot } from "../world/builder/DoorFrameBuilder";
import type { GameplayContext } from "./Context";
import type { InteractionSystem } from "./Interaction";

export interface DoorState {
  id: string;
  slot: BuiltDoorSlot;
  pivot: TransformNode;
  open: boolean;
  angle: number;
  colliderId: string;
  /** Compteur d'interactions pour la Porte 404 (Easter Egg). */
  clicks404: number;
  door404Timer: number;
  vanished: boolean;
  hall404Node?: TransformNode;
}

export class DoorsSystem {
  readonly doors: DoorState[] = [];

  constructor(
    private readonly ctx: GameplayContext,
    private readonly interactions: InteractionSystem,
  ) {
    this.buildDoors();
  }

  private buildDoors(): void {
    const { scene, world, events, sound } = this.ctx;
    const stdMat = world.materials.getSolid(scene, "door_std", new Color3(0.76, 0.84, 0.86), 0.15, 0.45).material;
    const fireMat = world.materials.getSolid(scene, "door_fire", new Color3(0.74, 0.24, 0.2), 0.35, 0.4).material;
    const emergMat = world.materials.getSolid(scene, "door_emerg", new Color3(0.84, 0.56, 0.16), 0.35, 0.4).material;

    for (const slot of world.doorSlots) {
      const pivot = new TransformNode(`door_pivot_${slot.def.id}`, scene);
      const halfW = slot.width * 0.5;
      const hx = slot.alongX ? slot.cx - halfW : slot.cx;
      const hz = slot.alongX ? slot.cz : slot.cz - halfW;
      pivot.position.set(hx, slot.cy, hz);

      const leaf = MeshBuilder.CreateBox(
        `door_leaf_${slot.def.id}`,
        { width: slot.alongX ? slot.width : 0.1, height: slot.height, depth: slot.alongX ? 0.1 : slot.width },
        scene,
      );
      leaf.position.set(slot.alongX ? halfW : 0, slot.height * 0.5, slot.alongX ? 0 : halfW);
      leaf.material =
        slot.def.kind === "fire" ? fireMat : slot.def.kind === "locked_emergency" ? emergMat : stdMat;
      leaf.parent = pivot;
      leaf.isPickable = false;

      if (slot.def.kind === "door404") {
        const plate = createSignPlate(scene, world.materials, "plate_404", "404", "ACCÈS NON RÉPERTORIÉ", "#261f0e", "#ffeb8a", "#ffd147", 0.72, 0.34);
        plate.position.set(slot.alongX ? halfW : 0.08, 1.78, slot.alongX ? 0.08 : halfW);
        if (!slot.alongX) plate.rotation.y = Math.PI * 0.5;
        plate.parent = pivot;
      }

      const colId = `col_door_${slot.def.id}`;
      world.collision.add(
        makeBox(
          colId,
          slot.cx,
          slot.cy + slot.height * 0.5,
          slot.cz,
          slot.alongX ? slot.width : 0.26,
          slot.height,
          slot.alongX ? 0.26 : slot.width,
          CollisionMask.DOOR | CollisionMask.NAV,
          slot.def.kind,
        ),
      );

      const state: DoorState = {
        id: slot.def.id,
        slot,
        pivot,
        open: false,
        angle: 0,
        colliderId: colId,
        clicks404: 0,
        door404Timer: 0,
        vanished: false,
      };

      if (slot.def.kind === "door404") {
        // Vrai faux couloir jaune infini creux visible 2.5s derrière la Porte 404 (côté -X des vestiaires)
        const hall = new TransformNode("hall_404", scene);
        hall.position.set(slot.cx - 4.2, slot.cy, slot.cz);
        const wallY = world.materials.emissive.get(scene, "hall404_wall", new Color3(0.92, 0.84, 0.42), 1.0);
        const floorY = world.materials.emissive.get(scene, "hall404_floor", new Color3(0.68, 0.58, 0.28), 0.85);
        const neonY = world.materials.emissive.get(scene, "hall404_neon", new Color3(1.0, 0.98, 0.78), 2.2);

        const fl = MeshBuilder.CreateBox("h404_fl", { width: 8.4, height: 0.1, depth: 2.2 }, scene);
        fl.position.y = 0.02;
        fl.material = floorY;
        fl.parent = hall;
        const cl = MeshBuilder.CreateBox("h404_cl", { width: 8.4, height: 0.1, depth: 2.2 }, scene);
        cl.position.y = 2.65;
        cl.material = wallY;
        cl.parent = hall;
        for (const sz of [-1.05, 1.05]) {
          const sw = MeshBuilder.CreateBox(`h404_w_${sz}`, { width: 8.4, height: 2.7, depth: 0.12 }, scene);
          sw.position.set(0, 1.35, sz);
          sw.material = wallY;
          sw.parent = hall;
        }
        for (let i = 0; i < 3; i++) {
          const strip = MeshBuilder.CreateBox(`h404_n_${i}`, { width: 1.4, height: 0.08, depth: 0.3 }, scene);
          strip.position.set(2.2 - i * 2.5, 2.55, 0);
          strip.material = neonY;
          strip.parent = hall;
        }
        hall.setEnabled(false);
        state.hall404Node = hall;
      }

      this.doors.push(state);

      this.interactions.register({
        id: `int_${slot.def.id}`,
        position: new Vector3(slot.cx, slot.cy + 1.25, slot.cz),
        radius: 2.7,
        enabled: true,
        getPrompt: () => {
          if (state.vanished) return null;
          if (slot.def.kind === "door404") {
            return state.clicks404 < 2 ? `Frapper à la Porte 404 (${state.clicks404 + 1}/3)` : "Ouvrir la Porte 404";
          }
          if (slot.def.kind === "fire") {
            return state.open ? "Fermer la Porte Coupe-Feu" : "Ouvrir la Porte Coupe-Feu";
          }
          return state.open ? "Fermer la porte" : "Ouvrir la porte";
        },
        onInteract: () => {
          if (state.vanished) return;
          if (slot.def.kind === "door404") {
            state.clicks404++;
            sound.sfx.playDoor(true);
            if (state.clicks404 >= 3) {
              state.open = true;
              state.door404Timer = 2.5;
              state.hall404Node?.setEnabled(true);
              events.emit("easter:triggered", { id: "door404" });
              events.emit("hud:toast", { text: "PORTE 404 — Mauvais Étage...", tone: "warn" });
            } else {
              events.emit("hud:toast", { text: "Quelque chose bourdonne derrière la porte 404...", tone: "info" });
            }
            return;
          }

          state.open = !state.open;
          world.collision.setEnabled(state.colliderId, !state.open);
          sound.sfx.playDoor(state.open);
          events.emit("noise:emit", {
            pos: new Vector3(slot.cx, slot.cy + 1, slot.cz),
            radius: 12,
            kind: "door",
            priority: 1,
          });
        },
      });
    }
  }

  /** Vérifie si une porte coupe-feu fermée bloque une entité entre deux points. */
  isBlockedByFireDoor(from: Vector3, to: Vector3): boolean {
    for (const d of this.doors) {
      if (d.slot.def.kind !== "fire" || d.open) continue;
      const mid = new Vector3(d.slot.cx, d.slot.cy + 1, d.slot.cz);
      const distA = from.subtract(mid).length();
      const distB = to.subtract(mid).length();
      if (distA < 2.2 || distB < 2.2) return true;
    }
    return false;
  }

  update(dt: number): void {
    for (const d of this.doors) {
      if (d.door404Timer > 0) {
        d.door404Timer -= dt;
        if (d.door404Timer <= 0) {
          d.open = false;
          d.vanished = true;
          d.pivot.setEnabled(false);
          d.hall404Node?.setEnabled(false);
          this.ctx.sound.sfx.playDoor(false);
        }
      }
      const targetAngle = d.open ? Math.PI * 0.48 : 0;
      d.angle += (targetAngle - d.angle) * Math.min(1, dt * 8);
      d.pivot.rotation.y = d.angle;
    }
  }
}
