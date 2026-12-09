import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CONFIG } from "../config";
import type { GameplayContext } from "./Context";

/**
 * Ascenseur Principal (Fin 1 & Fin 5) :
 * - Une fois 100% des anomalies purgées, appeler l'ascenseur lance une alarme tendue de 15s ;
 * - À 0s les portes s'ouvrent : entrer dans la cabine valide la fin (Protocole Conforme ou Effacement).
 */
export class ElevatorSystem {
  panelPos = Vector3.Zero();
  cabinPos = Vector3.Zero();
  state: "idle" | "calling" | "arrived" = "idle";
  countdown: number = CONFIG.gameplay.elevatorAlarmDuration;
  private alarmTick = 0;

  constructor(private readonly ctx: GameplayContext) {
    const poi = ctx.world.grid.layout.pois.find((p) => p.kind === "elevator_panel");
    if (poi) {
      this.panelPos.set(poi.x, poi.y, poi.z);
      this.cabinPos.set(poi.x, poi.y - 1.15, poi.z + 1.2);
      const panel = MeshBuilder.CreateBox("elevator_panel_mesh", { width: 0.42, height: 0.62, depth: 0.14 }, ctx.scene);
      panel.position.copyFrom(this.panelPos);
      panel.material = ctx.world.materials.emissive.get(ctx.scene, "elev_led", new Color3(0.24, 0.96, 0.72), 1.5);
      panel.isPickable = false;
    }
  }

  call(): void {
    if (this.state !== "idle") return;
    this.state = "calling";
    this.countdown = CONFIG.gameplay.elevatorAlarmDuration;
    this.alarmTick = 0;
    this.ctx.events.emit("hud:toast", {
      text: `ASCENSEUR APPELÉ — Arrivée dans ${CONFIG.gameplay.elevatorAlarmDuration}s ! Tenez bon !`,
      tone: "danger",
    });
    this.ctx.events.emit("split:recorded", { label: "Ascenseur appelé", timeSec: -1 });
  }

  update(dt: number): void {
    if (this.state !== "calling") return;
    this.countdown -= dt;
    this.alarmTick -= dt;
    if (this.alarmTick <= 0) {
      this.alarmTick = 2.0;
      this.ctx.sound.sfx.playAlarmPulse();
      this.ctx.events.emit("elevator:alarm", { remaining: Math.max(0, this.countdown) });
      this.ctx.events.emit("noise:emit", {
        pos: this.panelPos.clone(),
        radius: 42,
        kind: "alarm",
        priority: 5,
      });
    }
    if (this.countdown <= 0) {
      this.countdown = 0;
      this.state = "arrived";
      this.ctx.sound.sfx.playPurgeSuccess();
      this.ctx.events.emit("hud:toast", {
        text: "ASCENSEUR ARRIVÉ ! Interagissez avec le panneau pour évacuer !",
        tone: "ok",
      });
    }
  }
}
