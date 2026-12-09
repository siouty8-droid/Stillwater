import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CONFIG } from "../config";
import type { GameplayContext } from "./Context";
import type { InteractionSystem } from "./Interaction";
import type { Inventory } from "./Inventory";

/**
 * Implémente les 6 Easter Eggs jouables de STILLWATER :
 * 1. Le Canard #37 (POUIC géant réverbéré qui rameute les entités à 35m -> badge "Couic Fatal")
 * 2. La Porte 404 (gérée dans Doors.ts -> badge "Mauvais Étage")
 * 3. La Radio 104.7 (Morse synthétisé + 4e chiffre du Code du Noyau -> badge "Fréquence Fantôme")
 * 4. La Seed Secrète LEVEL37 / SUBLIMITY (déclenchée dès le début de run -> badge "Rêve Lucide")
 * 5. Le Reflet Retardé (miroir vestiaires : ombre floue avec 0.5s de retard -> badge "Décalage")
 * 6. La Chaise du Maître-Nageur (immobile 15s sans lampe -> mélodie zen + badge "Fin de Service")
 */
export class EasterEggsSystem {
  private duckTriggered = false;
  private radioTriggered = false;
  private mirrorTriggered = false;
  private mirrorDelay = -1;
  private mirrorShadow: { setEnabled: (v: boolean) => void } | null = null;
  private mirrorPos = Vector3.Zero();

  private lifeguardPos = Vector3.Zero();
  private onLifeguardChair = false;
  private zenTimer = 0;
  private zenTriggered = false;
  private lastLightState = true;

  constructor(
    private readonly ctx: GameplayContext,
    private readonly inventory: Inventory,
    private readonly interactions: InteractionSystem,
  ) {
    this.setupAll();
  }

  private setupAll(): void {
    const { scene, world, events, sound, resetCode, dreamSeed } = this.ctx;
    const kit = world.props.kit;

    // 4. Seed secrète LEVEL37 / SUBLIMITY
    if (dreamSeed) {
      setTimeout(() => {
        events.emit("easter:triggered", { id: "dreamSeed" });
        events.emit("hud:toast", { text: "SEED ONIRIQUE ACTIVE — Variante Pastel Cristalline", tone: "ok" });
      }, 900);
    }

    for (const poi of world.grid.layout.pois) {
      // 1. Le Canard #37
      if (poi.kind === "duck_spot") {
        const duck = world.props.track(kit.createDuck37("easter_duck_37"));
        duck.position.set(poi.x, poi.y, poi.z);
        duck.rotation.y = poi.yaw;

        this.interactions.register({
          id: "int_duck_37",
          position: new Vector3(poi.x, poi.y, poi.z),
          radius: 2.8,
          enabled: true,
          getPrompt: () => (this.duckTriggered ? "Scanner à nouveau le Canard #37 (POUIC !)" : "Scanner le Canard #37"),
          onInteract: () => {
            sound.sfx.playDuckSqueak();
            events.emit("noise:emit", {
              pos: new Vector3(poi.x, poi.y, poi.z),
              radius: CONFIG.gameplay.duckNoiseRadius,
              kind: "duck",
              priority: 5,
            });
            if (!this.duckTriggered) {
              this.duckTriggered = true;
              events.emit("easter:triggered", { id: "duck37" });
            }
            events.emit("hud:toast", { text: "POUIC !! Tout le complexe vient de l'entendre !", tone: "danger" });
          },
        });
      }

      // 3. La Radio 104.7 (fournit le 4e chiffre du code : index 3)
      if (poi.kind === "radio_1047") {
        const radio = world.props.track(kit.createRadio("easter_radio_1047"));
        radio.position.set(poi.x, poi.y, poi.z);
        radio.rotation.y = poi.yaw;

        this.interactions.register({
          id: "int_radio_1047",
          position: new Vector3(poi.x, poi.y, poi.z),
          radius: 2.8,
          enabled: true,
          getPrompt: () => "Allumer la Radio de Secours (104.7 MHz)",
          onInteract: () => {
            const digit = resetCode[3];
            sound.sfx.playRadioMorse(digit);
            this.inventory.recordCodeDigit(3, digit);
            events.emit("code:digitFound", { index: 3, digit, source: "radio_1047" });
            events.emit("noise:emit", { pos: new Vector3(poi.x, poi.y, poi.z), radius: 14, kind: "radio", priority: 2 });
            if (!this.radioTriggered) {
              this.radioTriggered = true;
              events.emit("easter:triggered", { id: "radio1047" });
            }
            events.emit("hud:toast", {
              text: `RADIO 104.7 [MORSE] : « ...chiffre final du Noyau #4 = ${digit}... »`,
              tone: "ok",
            });
          },
        });
      }

      // 5. Le Reflet Retardé (Miroir des vestiaires)
      if (poi.kind === "mirror_spot") {
        this.mirrorPos.set(poi.x, poi.y, poi.z);
        const mirrorMat = world.materials.getSolid(scene, "mirror_glass", new Color3(0.68, 0.84, 0.88), 0.92, 0.08).material;
        const pane = MeshBuilder.CreateBox("easter_mirror", { width: 0.08, height: 1.5, depth: 1.8 }, scene);
        pane.position.copyFrom(this.mirrorPos);
        pane.material = mirrorMat;
        pane.isPickable = false;

        const shadowMat = world.materials.getSolid(scene, "mirror_shadow", new Color3(0.03, 0.05, 0.07), 0.1, 0.9, { alpha: 0.65 }).material;
        const shadow = MeshBuilder.CreateCylinder("mirror_delayed_shadow", { height: 1.35, diameter: 0.42, tessellation: 10 }, scene);
        shadow.position.set(poi.x - 0.12, poi.y - 0.1, poi.z);
        shadow.material = shadowMat;
        shadow.setEnabled(false);
        shadow.isPickable = false;
        this.mirrorShadow = shadow;
      }

      // 6. La Chaise du Maître-Nageur (Pause Zen 15s sans lampe)
      if (poi.kind === "lifeguard_chair") {
        this.lifeguardPos.set(poi.x, poi.y, poi.z);
        const chair = world.props.track(kit.createLifeguardChair("easter_lifeguard"));
        chair.position.set(poi.x, poi.y, poi.z);
        chair.rotation.y = poi.yaw;

        this.interactions.register({
          id: "int_lifeguard_chair",
          position: new Vector3(poi.x, poi.y + 1.4, poi.z),
          radius: 3.0,
          enabled: true,
          getPrompt: () =>
            this.onLifeguardChair
              ? "Descendre de la Chaise du Maître-Nageur"
              : "Grimper sur la Chaise du Maître-Nageur",
          onInteract: () => {
            if (this.onLifeguardChair) {
              this.onLifeguardChair = false;
              this.zenTimer = 0;
              this.ctx.player.teleport(new Vector3(poi.x + 1.2, poi.y, poi.z + 1.2));
            } else {
              this.onLifeguardChair = true;
              this.zenTimer = 0;
              this.ctx.player.teleport(new Vector3(poi.x, poi.y + 2.1, poi.z), poi.yaw);
              events.emit("hud:toast", {
                text: "Sur la chaise haute... Coupez la lampe et restez immobile 15s pour souffler.",
                tone: "info",
              });
            }
          },
        });
      }
    }
  }

  update(dt: number): void {
    const { player, events, sound } = this.ctx;

    // 5. Détection du Reflet Retardé (allumer la lampe devant le miroir)
    if (!this.mirrorTriggered && this.mirrorPos.lengthSquared() > 1) {
      const dist = player.eyePosition.subtract(this.mirrorPos).length();
      const turnedOn = player.camcorder.lightOn && !this.lastLightState;
      if (dist < 3.6 && turnedOn && this.mirrorDelay < 0) {
        this.mirrorDelay = 0.5;
      }
      if (this.mirrorDelay >= 0) {
        this.mirrorDelay -= dt;
        if (this.mirrorDelay <= 0) {
          this.mirrorTriggered = true;
          this.mirrorDelay = -1;
          this.mirrorShadow?.setEnabled(true);
          sound.sfx.playEntityTell("column");
          events.emit("easter:triggered", { id: "delayedMirror" });
          events.emit("hud:toast", { text: "Votre reflet vient de réagir avec 0,5s de retard...", tone: "warn" });
          setTimeout(() => this.mirrorShadow?.setEnabled(false), 1800);
        }
      }
    }
    this.lastLightState = player.camcorder.lightOn;

    // 6. Chaise du Maître-Nageur : 15s immobile sans lampe
    if (this.onLifeguardChair && !this.zenTriggered) {
      const dist = Math.hypot(player.position.x - this.lifeguardPos.x, player.position.z - this.lifeguardPos.z);
      if (dist > 1.8) {
        this.onLifeguardChair = false;
        this.zenTimer = 0;
      } else if (!player.camcorder.lightOn && player.stillTimer > 0.4) {
        this.zenTimer += dt;
        if (this.zenTimer >= CONFIG.gameplay.lifeguardZenSeconds) {
          this.zenTriggered = true;
          sound.ambience.playZenPad(0.11);
          events.emit("easter:triggered", { id: "lifeguardZen" });
          events.emit("hud:toast", { text: "FIN DE SERVICE — Pause Zen accomplie !", tone: "ok" });
        }
      } else {
        this.zenTimer = Math.max(0, this.zenTimer - dt);
      }
    }
  }
}
