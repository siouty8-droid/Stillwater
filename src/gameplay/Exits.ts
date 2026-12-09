import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { EndingId } from "../core/Events";
import type { AnomaliesSystem } from "./Anomalies";
import type { AnomalyScanner } from "./AnomalyScanner";
import type { GameplayContext } from "./Context";
import { GAMEPLAY_RULES } from "./data/rules";
import type { ElevatorSystem } from "./Elevator";
import type { InteractionSystem } from "./Interaction";
import type { Inventory } from "./Inventory";
import type { ValvesSystem } from "./Valves";

/**
 * Gère les 5 fins complètes et distinctes de STILLWATER :
 * 1. PROTOCOLE CONFORME : 100% anomalies -> appel ascenseur 15s -> embarquement.
 * 2. BRÈCHE DE CONFINEMENT : levier monte-charge d'urgence (>=50% anomalies OU >8:00) avec >=1 anomalie active.
 * 3. DRAINAGE TOTAL : 3 vannes ouvertes -> trappe du Collecteur de Drainage Sec.
 * 4. STRATE -1 (L'ABYSSE) : 4 Bandes Magnétiques + Anomalie #0 purgée -> Trappe Descendante.
 * 5. EFFACEMENT (Vraie Fin) : 100% anomalies + 0 faux positif + 0 piratage Écho + saisie du Code 4 chiffres sur le Terminal du Noyau -> ascenseur.
 */
export class ExitsSystem {
  coreResetArmed = false;
  echoHackCount = 0;
  private triggered = false;
  private onOpenCodePad: ((expectedCode: string, onSuccess: () => void) => void) | null = null;
  private unsub: () => void;

  constructor(
    private readonly ctx: GameplayContext,
    private readonly anomalies: AnomaliesSystem,
    private readonly scanner: AnomalyScanner,
    private readonly inventory: Inventory,
    private readonly valves: ValvesSystem,
    private readonly elevator: ElevatorSystem,
    private readonly interactions: InteractionSystem,
    private readonly getRunTimeSec: () => number,
  ) {
    this.unsub = this.ctx.events.on("entity:echoHack", ({ count }) => {
      this.echoHackCount = count;
    });
    this.registerExits();
  }

  dispose(): void {
    this.unsub();
  }

  setCodePadHandler(cb: (expectedCode: string, onSuccess: () => void) => void): void {
    this.onOpenCodePad = cb;
  }

  private triggerEnding(ending: EndingId): void {
    if (this.triggered) return;
    this.triggered = true;
    this.ctx.events.emit("exit:triggered", { ending });
  }

  private registerExits(): void {
    const { scene, world, events, sound, resetCode } = this.ctx;
    const expectedCode = resetCode.join("");

    for (const poi of world.grid.layout.pois) {
      // FIN 1 & FIN 5 : Panneau d'ascenseur principal
      if (poi.kind === "elevator_panel") {
        this.interactions.register({
          id: "exit_elevator",
          position: new Vector3(poi.x, poi.y, poi.z),
          radius: 2.8,
          enabled: true,
          getPrompt: () => {
            if (!this.anomalies.allRequiredPurged) {
              return `Ascenseur verrouillé (${this.anomalies.purgedCount}/${this.anomalies.totalRequired} anomalies purgées)`;
            }
            if (this.elevator.state === "idle") {
              return this.coreResetArmed
                ? "Appeler l'Ascenseur — PROTOCOLE EFFACEMENT PRÊT (15s)"
                : "Appeler l'Ascenseur Principal (alarme 15s)";
            }
            if (this.elevator.state === "calling") {
              return `Ascenseur en approche (${Math.ceil(this.elevator.countdown)}s)...`;
            }
            return this.coreResetArmed
              ? "EMBARQUER — DÉCLENCHER EFFACEMENT (VRAIE FIN)"
              : "EMBARQUER — EXTRACTION PROTOCOLE CONFORME (FIN 1)";
          },
          onInteract: () => {
            if (!this.anomalies.allRequiredPurged) {
              events.emit("hud:toast", {
                text: `Purgez toutes les anomalies avant d'appeler l'ascenseur (${this.anomalies.purgedCount}/${this.anomalies.totalRequired})`,
                tone: "warn",
              });
              return;
            }
            if (this.elevator.state === "idle") {
              this.elevator.call();
            } else if (this.elevator.state === "arrived") {
              this.triggerEnding(this.coreResetArmed ? "erasure" : "protocol");
            }
          },
        });
      }

      // FIN 2 : Levier d'évacuation d'urgence (Monte-Charge)
      if (poi.kind === "emergency_lever") {
        const lever = MeshBuilder.CreateBox("emerg_lever_mesh", { width: 0.45, height: 0.65, depth: 0.2 }, scene);
        lever.position.set(poi.x, poi.y, poi.z);
        lever.material = world.materials.emissive.get(scene, "emerg_amber", new Color3(0.98, 0.38, 0.12), 1.6);
        lever.isPickable = false;

        this.interactions.register({
          id: "exit_emergency",
          position: new Vector3(poi.x, poi.y, poi.z),
          radius: 2.8,
          enabled: true,
          getPrompt: () => {
            const unlocked =
              this.anomalies.purgeRatio >= GAMEPLAY_RULES.emergencyMinPurgeRatio ||
              this.getRunTimeSec() >= this.ctx.difficulty.criticalAt;
            if (!unlocked) {
              return `Évacuation d'Urgence verrouillée (≥50% anomalies ou 8:00 requis)`;
            }
            if (this.anomalies.allRequiredPurged) {
              return "Toutes les anomalies sont purgées — utilisez l'Ascenseur Principal";
            }
            return "TIRER LE LEVIER D'URGENCE — BRÈCHE DE CONFINEMENT (FIN 2)";
          },
          onInteract: () => {
            const unlocked =
              this.anomalies.purgeRatio >= GAMEPLAY_RULES.emergencyMinPurgeRatio ||
              this.getRunTimeSec() >= this.ctx.difficulty.criticalAt;
            if (!unlocked) {
              events.emit("hud:toast", { text: "Débloqué à ≥50% d'anomalies purgées ou en alerte critique (8:00)", tone: "warn" });
              return;
            }
            if (this.anomalies.allRequiredPurged) {
              events.emit("hud:toast", { text: "Strate stabilisée : évacuez par l'Ascenseur Principal !", tone: "info" });
              return;
            }
            sound.sfx.playAlarmPulse();
            this.triggerEnding("breach");
          },
        });
      }

      // FIN 3 : Trappe de Drainage Sec
      if (poi.kind === "drainage_hatch") {
        const hatch = MeshBuilder.CreateCylinder("drainage_hatch_mesh", { diameter: 1.5, height: 0.16, tessellation: 16 }, scene);
        hatch.position.set(poi.x, poi.y, poi.z);
        hatch.material = world.materials.getSolid(scene, "hatch_metal", new Color3(0.32, 0.42, 0.44), 0.7, 0.35).material;
        hatch.isPickable = false;

        this.interactions.register({
          id: "exit_drainage",
          position: new Vector3(poi.x, poi.y + 0.5, poi.z),
          radius: 3.0,
          enabled: true,
          getPrompt: () =>
            this.valves.allOpened
              ? "FRANCHIR LE TUNNEL DE DRAINAGE SEC (FIN 3)"
              : `Grille de Drainage noyée (${this.valves.openedCount}/${GAMEPLAY_RULES.valveRequiredCount} vannes ouvertes)`,
          onInteract: () => {
            if (!this.valves.allOpened) {
              events.emit("hud:toast", {
                text: `Ouvrez les 3 Vannes de Pression avec la Clé de Vanne (${this.valves.openedCount}/3)`,
                tone: "warn",
              });
              return;
            }
            this.triggerEnding("drainage");
          },
        });
      }

      // FIN 4 : Trappe Submergée / Escalier Descendant vers Strate -1
      if (poi.kind === "abyss_hatch") {
        const hatch = MeshBuilder.CreateBox("abyss_hatch_mesh", { width: 1.5, height: 0.18, depth: 1.5 }, scene);
        hatch.position.set(poi.x, poi.y, poi.z);
        hatch.material = world.materials.emissive.get(scene, "abyss_violet", new Color3(0.56, 0.24, 0.96), 1.4);
        hatch.isPickable = false;

        this.interactions.register({
          id: "exit_abyss",
          position: new Vector3(poi.x, poi.y + 0.6, poi.z),
          radius: 3.0,
          enabled: true,
          getPrompt: () => {
            const tapesOk = this.inventory.tapesCollected.size >= GAMEPLAY_RULES.tapesRequiredCount;
            const zeroOk = this.anomalies.anomalyZeroPurged;
            if (tapesOk && zeroOk) return "DESCENDRE VERS LA STRATE -1 : L'ABYSSE (FIN 4)";
            return `Trappe Abyssale scellée (Bandes ${this.inventory.tapesCollected.size}/4, Anomalie #0 : ${zeroOk ? "OK" : "active"})`;
          },
          onInteract: () => {
            if (this.inventory.tapesCollected.size < GAMEPLAY_RULES.tapesRequiredCount || !this.anomalies.anomalyZeroPurged) {
              events.emit("hud:toast", {
                text: "Collectez les 4 Bandes de l'Architecte ET purgez l'Anomalie Hors-Liste #0 !",
                tone: "warn",
              });
              return;
            }
            this.triggerEnding("abyss");
          },
        });
      }

      // FIN 5 : Terminal du Noyau (Code 4 chiffres + 100% + 0 Faux Positif + 0 Piratage Écho)
      if (poi.kind === "core_terminal") {
        const term = world.props.track(world.props.kit.createTerminal("core_terminal_mesh"));
        term.position.set(poi.x, poi.y - 1.15, poi.z);
        term.rotation.y = poi.yaw;

        this.interactions.register({
          id: "core_terminal",
          position: new Vector3(poi.x, poi.y, poi.z),
          radius: 2.9,
          enabled: true,
          getPrompt: () => {
            if (this.coreResetArmed) return "PROTOCOLE EFFACEMENT ARMÉ — Rejoignez l'Ascenseur Principal !";
            if (this.scanner.state.falsePositives > 0) return "Terminal verrouillé : Faux Positif détecté dans cette run";
            if (this.echoHackCount > 0) return "Terminal verrouillé : Piratage de L'Écho détecté dans cette run";
            if (!this.anomalies.allRequiredPurged) {
              return `Terminal du Noyau (Purgez 100% des anomalies d'abord — Code connu : ${this.inventory.formattedCode})`;
            }
            return `Saisir le Code de Réinitialisation du Noyau (Indices : ${this.inventory.formattedCode})`;
          },
          onInteract: () => {
            if (this.coreResetArmed) {
              events.emit("hud:toast", { text: "Protocole Effacement armé ! Montez dans l'Ascenseur Principal.", tone: "ok" });
              return;
            }
            if (this.scanner.state.falsePositives > 0 || this.echoHackCount > 0) {
              events.emit("hud:toast", {
                text: "Conditions Vraie Fin non remplies (0 faux positif et 0 piratage Écho requis).",
                tone: "danger",
              });
              return;
            }
            if (!this.anomalies.allRequiredPurged) {
              events.emit("hud:toast", { text: "Purgez d'abord 100% des anomalies de la Strate.", tone: "warn" });
              return;
            }
            if (this.onOpenCodePad) {
              this.onOpenCodePad(expectedCode, () => {
                this.coreResetArmed = true;
                sound.sfx.playPurgeSuccess();
                events.emit("hud:toast", {
                  text: "CODE VALIDÉ ! Protocole EFFACEMENT armé — Rejoignez l'Ascenseur Principal !",
                  tone: "ok",
                });
              });
            }
          },
        });
      }
    }
  }
}
