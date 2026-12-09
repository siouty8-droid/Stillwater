import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import type { EndingId } from "../core/Events";
import type { GameplayContext } from "../gameplay/Context";
import { BakeGlobals } from "../render/BakedLightPlugin";
import { WaterGlobals } from "../render/WaterPlugin";
import type { Director, Script } from "./Director";

/**
 * Les 5 cinématiques de fin complètes (12–15s chacune) avec effets dédiés.
 */
export function buildEndingScript(ending: EndingId, ctx: GameplayContext, director: Director): Script {
  const px = ctx.player.position.x;
  const py = ctx.player.position.y + 1.55;
  const pz = ctx.player.position.z;

  switch (ending) {
    // FIN 1 — PROTOCOLE CONFORME (12s)
    case "protocol":
      return {
        fadeIn: 0.4,
        fadeOut: 1.0,
        shots: [
          {
            dur: 6.0,
            stamp: "ASCENSEUR PRINCIPAL // MONTÉE EN COURS",
            lightOn: false,
            keys: [
              { t: 0, pos: [px, py, pz], look: [px, py, pz + 6], fov: 78 },
              { t: 6.0, pos: [px, py + 0.15, pz - 0.5], look: [px, py - 0.2, pz + 4], fov: 72 },
            ],
            events: [
              [0.3, () => { ctx.sound.sfx.playDoor(false); director.shake(0.06); }],
              [3.2, () => ctx.sound.sfx.playPurgeSuccess()],
            ],
            lines: [
              [0.6, "system", "Portes scellées in extremis. Panneau : « STRATE STABILISÉE ».", 3.0],
              [3.6, "inspector", "Toutes les anomalies purgées. Remontée vers la surface...", 2.4],
            ],
          },
          {
            dur: 6.0,
            stamp: "STRATE STABILISÉE // CONNEXION...",
            lightOn: false,
            keys: [
              { t: 0, pos: [px, py, pz], look: [px, py - 1.35, pz + 1.1], fov: 66 },
              { t: 6.0, pos: [px, py - 0.35, pz + 0.2], look: [px, py - 1.55, pz + 1.2], fov: 56 },
            ],
            events: [
              [1.8, () => { BakeGlobals.intensity = 0.05; ctx.sound.sfx.playEntityTell("ripple"); }],
              [2.4, () => { BakeGlobals.intensity = 1.05; WaterGlobals.addRipple(px, pz + 1.2, 1.8); }],
            ],
            lines: [
              [2.6, "inspector", "Attendez... d'où vient cette onde dans la flaque au sol ?", 3.0],
            ],
          },
        ],
        finalize: () => {
          BakeGlobals.intensity = 1.0;
        },
      };

    // FIN 2 — BRÈCHE DE CONFINEMENT (12s)
    case "breach":
      return {
        fadeIn: 0.3,
        fadeOut: 1.0,
        shots: [
          {
            dur: 6.0,
            stamp: "ALERTE ROUGE // ÉVACUATION D'URGENCE",
            lightOn: true,
            walkBob: 0.05,
            keys: [
              { t: 0, pos: [px, py, pz], look: [px, py, pz - 4], fov: 88 },
              { t: 6.0, pos: [px, py + 0.1, pz - 2.4], look: [px, py + 0.1, pz + 8], fov: 92 },
            ],
            events: [
              [0.2, () => { BakeGlobals.lockdown = 1; ctx.sound.sfx.playAlarmPulse(); director.shake(0.14); }],
              [2.8, () => { ctx.sound.sfx.playAlarmPulse(); ctx.postFx.distortion = 0.65; }],
            ],
            lines: [
              [0.5, "system", "DÉVERROUILLAGE D'URGENCE — ANOMALIES ACTIVES NON CONTENUES !", 3.2],
            ],
          },
          {
            dur: 6.0,
            stamp: "SECTEUR COMPROMIS // PERTE SIGNAL VHS",
            lightOn: false,
            keys: [
              { t: 0, pos: [px, py, pz - 2.4], look: [px, py, pz + 10], fov: 85 },
              { t: 6.0, pos: [px, py - 0.1, pz - 3.6], look: [px, py, pz + 12], fov: 72 },
            ],
            update: (t) => {
              ctx.postFx.distortion = Math.min(1, 0.35 + t * 0.14);
            },
            events: [
              [1.2, () => { ctx.sound.sfx.playEntityTell("echo"); director.shake(0.12); }],
            ],
            lines: [
              [1.0, "inspector", "Les grilles de quarantaine cèdent derrière moi !", 3.5],
            ],
          },
        ],
        finalize: () => {
          BakeGlobals.lockdown = 0;
          ctx.postFx.distortion = 0;
        },
      };

    // FIN 3 — DRAINAGE TOTAL (14s)
    case "drainage":
      return {
        fadeIn: 0.4,
        fadeOut: 1.0,
        shots: [
          {
            dur: 7.0,
            stamp: "DRAINAGE TOTAL // VIDANGE EN COURS",
            lightOn: true,
            keys: [
              { t: 0, pos: [px, py + 1.2, pz - 4], look: [px, py - 1.2, pz + 2], fov: 84 },
              { t: 7.0, pos: [px, py + 0.4, pz - 1.5], look: [px, py - 1.6, pz + 1], fov: 76 },
            ],
            events: [
              [0.2, () => { ctx.sound.sfx.playPumpStart(); director.shake(0.12); }],
              [3.4, () => ctx.sound.sfx.playSplash(1.3)],
            ],
            lines: [
              [0.6, "system", "Ouverture des trois vannes confirmée. Vidange totale du complexe.", 3.2],
              [4.0, "inspector", "Sous les carreaux... une architecture entière s'étend dans le vide.", 2.8],
            ],
          },
          {
            dur: 7.0,
            stamp: "TUNNEL DE DRAINAGE SEC // SORTIE EXTÉRIEURE",
            lightOn: true,
            walkBob: 0.035,
            keys: [
              { t: 0, pos: [px, py - 0.2, pz], look: [px, py - 0.2, pz + 10], fov: 78 },
              { t: 7.0, pos: [px, py - 0.2, pz + 4.5], look: [px, py + 0.4, pz + 18], fov: 82 },
            ],
            lines: [
              [1.2, "inspector", "De l'air frais... de la pluie véritable. Je suis dehors.", 4.0],
            ],
          },
        ],
        finalize: () => {},
      };

    // FIN 4 — STRATE -1 : L'ABYSSE (14s)
    case "abyss":
      return {
        fadeIn: 0.4,
        fadeOut: 1.2,
        shots: [
          {
            dur: 6.5,
            stamp: "DESCENTE // ESCALIER CARRELÉ INFINI",
            lightOn: true,
            walkBob: 0.04,
            keys: [
              { t: 0, pos: [px, py, pz], look: [px, py - 2.2, pz + 4], fov: 78 },
              { t: 6.5, pos: [px, py - 2.6, pz + 2.8], look: [px, py - 5.5, pz + 10], fov: 88 },
            ],
            events: [
              [0.5, () => ctx.sound.sfx.playEntityTell("column")],
            ],
            lines: [
              [0.8, "architect", "« Vous n'avez pas cherché à remonter. Vous avez écouté les quatre bandes. »", 3.6],
            ],
          },
          {
            dur: 7.5,
            stamp: "STRATE -01 // PROFONDEUR : INCONNUE",
            lightOn: false,
            keys: [
              { t: 0, pos: [px, py - 2.6, pz + 3.0], look: [px, py - 1.0, pz + 22], fov: 94 },
              { t: 7.5, pos: [px, py - 1.2, pz + 6.0], look: [px, py + 1.2, pz + 34], fov: 102 },
            ],
            events: [
              [0.4, () => ctx.sound.ambience.playZenPad(0.1)],
            ],
            lines: [
              [1.0, "system", "STRATE -01 // PROFONDEUR : INCONNUE. Bassins suspendus détectés.", 3.5],
              [4.6, "architect", "« Bienvenue là où l'eau ne touche jamais le fond. »", 2.8],
            ],
          },
        ],
        finalize: () => {},
      };

    // FIN 5 — EFFACEMENT (VRAIE FIN — 15s)
    case "erasure":
      return {
        fadeIn: 0.3,
        fadeOut: 1.4,
        fadeColor: "#fff8eb",
        shots: [
          {
            dur: 7.5,
            stamp: "NOYAU RÉINITIALISÉ // PROTOCOLE EFFACEMENT",
            lightOn: false,
            keys: [
              { t: 0, pos: [px, py, pz], look: [px, py + 0.2, pz + 12], fov: 80 },
              { t: 7.5, pos: [px, py + 0.8, pz + 2.5], look: [px, py + 0.6, pz + 18], fov: 90 },
            ],
            update: (t) => {
              BakeGlobals.dissolve = Math.min(1, t / 6.8);
              if (t > 6.2) ctx.postFx.flashWhite = Math.min(1, (t - 6.2) / 1.2);
            },
            events: [
              [0.3, () => ctx.sound.sfx.playPurgeSuccess()],
              [4.2, () => ctx.sound.sfx.playFlashBang()],
            ],
            lines: [
              [0.5, "system", "Code accepté. Extinction en cascade des strates liminales...", 3.2],
              [3.8, "system", "Dissolution de la géométrie anormale — 100% de précision validée.", 3.0],
            ],
          },
          {
            dur: 7.5,
            stamp: "06:42 // LUMIÈRE MATINALE — SIGNAL PROPRE",
            lightOn: false,
            keys: [
              { t: 0, pos: [px, py + 0.4, pz + 3], look: [px + 4, py + 0.6, pz + 14], fov: 76 },
              { t: 7.5, pos: [px + 1.2, py + 0.5, pz + 4.5], look: [px + 6, py + 1.0, pz + 16], fov: 72 },
            ],
            events: [
              [0.1, () => {
                BakeGlobals.dissolve = 0;
                ctx.postFx.vhsAmount = 0;
                ctx.postFx.distortion = 0;
                ctx.postFx.flashWhite = 0.7;
                ctx.scene.clearColor = new Color4(0.98, 0.86, 0.68, 1);
                ctx.scene.fogColor = new Color3(0.96, 0.84, 0.66);
                ctx.scene.fogDensity = 0.008;
                ctx.sound.ambience.playZenPad(0.11);
              }],
            ],
            lines: [
              [1.2, "inspector", "Plus aucun parasite. Plus aucun grésillement. Juste un bassin vide au lever du jour.", 4.5],
            ],
          },
        ],
        finalize: () => {
          BakeGlobals.dissolve = 0;
          ctx.postFx.flashWhite = 0;
        },
      };
  }
}
