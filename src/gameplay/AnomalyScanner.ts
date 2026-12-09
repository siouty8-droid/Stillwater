import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CONFIG } from "../config";
import type { Input } from "../core/Input";
import type { ActiveAnomaly, AnomaliesSystem } from "./Anomalies";
import type { GameplayContext } from "./Context";

export interface ScannerState {
  target: ActiveAnomaly | null;
  emfValue: number;
  doublePeak: boolean;
  purgeProgress: number;
  diagnosticText: string;
  falsePositives: number;
}

/**
 * Scanner-Purgeur du Caméscope :
 * - Détecte les anomalies dans le viseur (cône + ligne de vue) ;
 * - Calcule la signature EMF (simple pic pour vraie anomalie, DOUBLE-PIC irrégulier pour Piège Écho) ;
 * - Purge en maintenant `interact` (1.4s) dans le viseur VHS ;
 * - Déclenche une Résonance (Faux Positif : vacarme, -25% batterie, brouillage VHS 3s) si purgé sur un décor normal !
 */
export class AnomalyScanner {
  state: ScannerState = {
    target: null,
    emfValue: 0.08,
    doublePeak: false,
    purgeProgress: 0,
    diagnosticText: "SIGNAL NOMINAL",
    falsePositives: 0,
  };

  private tickAccum = 0;
  private falsePositiveHold = 0;

  constructor(
    private readonly ctx: GameplayContext,
    private readonly anomalies: AnomaliesSystem,
  ) {}

  update(dt: number, input: Input, hasInteractFocus: boolean): void {
    const { player, world, events, sound, postFx, modifiers } = this.ctx;
    const eye = player.eyePosition;
    const dir = player.rig.getForwardVector();
    const vhs = player.camcorder.vhsActive;

    // 1. Recherche de l'anomalie la plus proche dans l'axe de visée
    let best: ActiveAnomaly | null = null;
    let bestScore = -1;
    let nearestDist = 999;

    for (const a of this.anomalies.list) {
      if (a.purged) continue;
      const to = a.pos.subtract(eye);
      const dist = to.length();
      if (dist < nearestDist) nearestDist = dist;
      if (dist > CONFIG.camcorder.scanRange || dist < 0.1) continue;
      const dot = Vector3.Dot(to.scale(1 / dist), dir);
      if (dot < 0.80) continue;
      if (!world.collision.hasLineOfSight(eye, a.pos, 1 /* CollisionMask.WORLD */, 0.5)) continue;
      const score = dot * 2 - dist / CONFIG.camcorder.scanRange;
      if (score > bestScore) {
        bestScore = score;
        best = a;
      }
    }

    this.state.target = best;
    const proximityEmf = Math.max(0.06, Math.min(0.65, 1 - nearestDist / 16));
    this.state.emfValue = best ? best.type.emfLevel : proximityEmf;
    this.state.doublePeak = Boolean(best?.type.isTrap);

    if (best && !best.discovered && vhs) {
      best.discovered = true;
      events.emit("anomaly:discovered", { typeId: best.type.id });
    }

    if (best) {
      if (modifiers.nakedEye) {
        this.state.diagnosticText = `DISTORSION DÉTECTÉE (${best.type.familyLabel.toUpperCase()})`;
      } else if (best.type.isTrap) {
        this.state.diagnosticText = `⚠ DOUBLE-PIC EMF — NE PAS PURGER ! (${best.type.name})`;
      } else {
        this.state.diagnosticText = `ANOMALIE : ${best.type.name.toUpperCase()} — [MAINTENIR PURGE]`;
      }
    } else if (nearestDist < 9) {
      this.state.diagnosticText = "ANOMALIE PROCHE DANS LE SECTEUR...";
    } else {
      this.state.diagnosticText = "SIGNAL NOMINAL";
    }

    // 2. Maintien de la purge (actif uniquement en mode Viseur VHS et si aucun objet interactif prioritaire)
    const holdingPurge = vhs && input.isDown("interact") && !hasInteractFocus && player.camcorder.jamTimer <= 0;

    if (holdingPurge && best) {
      this.falsePositiveHold = 0;
      this.state.purgeProgress = Math.min(1, this.state.purgeProgress + dt / CONFIG.camcorder.purgeDuration);
      this.tickAccum += dt;
      if (this.tickAccum >= 0.22) {
        this.tickAccum = 0;
        sound.sfx.playPurgeTick(this.state.purgeProgress);
      }

      if (this.state.purgeProgress >= 1) {
        this.state.purgeProgress = 0;
        if (best.type.isTrap) {
          // Piège de L'Écho déclenché !
          this.anomalies.dispelTrap(best);
          player.camcorder.triggerJam(3.2, 20);
          postFx.distortion = 1.0;
          events.emit("anomaly:echoTrap", { pos: best.pos.clone() });
          events.emit("noise:emit", { pos: player.position.clone(), radius: 36, kind: "falsePositive", priority: 5 });
          events.emit("hud:toast", { text: "PIÈGE DE L'ÉCHO ! Contre-attaque en cours !", tone: "danger" });
        } else {
          this.anomalies.purge(best);
          postFx.flashWhite = 0.55;
          events.emit("hud:toast", {
            text: best.type.isZero
              ? "ANOMALIE #0 STABILISÉE !"
              : `Anomalie purgée : ${best.type.name} (${this.anomalies.purgedCount}/${this.anomalies.totalRequired})`,
            tone: "ok",
          });
        }
      }
    } else if (holdingPurge && !best) {
      // Tentative de purge dans le vide / objet normal -> Faux Positif après 0.85s
      this.state.purgeProgress = Math.min(1, this.falsePositiveHold / 0.85);
      this.falsePositiveHold += dt;
      this.tickAccum += dt;
      if (this.tickAccum >= 0.24) {
        this.tickAccum = 0;
        sound.sfx.playPurgeTick(0.25);
      }
      if (this.falsePositiveHold >= 0.85) {
        this.falsePositiveHold = 0;
        this.state.purgeProgress = 0;
        this.triggerFalsePositive();
      }
    } else {
      this.state.purgeProgress = Math.max(0, this.state.purgeProgress - dt * 2.5);
      this.falsePositiveHold = 0;
    }
  }

  private triggerFalsePositive(): void {
    const { player, events, postFx } = this.ctx;
    this.state.falsePositives++;
    player.camcorder.triggerJam(
      CONFIG.camcorder.falsePositiveJamDuration,
      CONFIG.camcorder.falsePositiveBatteryPenalty,
    );
    postFx.distortion = 0.95;
    player.rig.addShake(0.18);
    events.emit("anomaly:falsePositive", { count: this.state.falsePositives });
    events.emit("noise:emit", {
      pos: player.position.clone(),
      radius: CONFIG.camcorder.falsePositiveNoiseRadius,
      kind: "falsePositive",
      priority: 5,
    });
    events.emit("hud:toast", {
      text: "FAUX POSITIF ! Résonance sonore (-25% batterie, VHS brouillé 3s)",
      tone: "danger",
    });
  }
}
