import type { GameplayContext } from "../gameplay/Context";
import { WaterGlobals } from "../render/WaterPlugin";
import type { Director, Script } from "./Director";

/**
 * Cinématiques d'intro dédiées (10–12s) pour chacune des 3 Strates.
 * Le chrono de run démarre à la frame exacte où finalize() rend la main au joueur.
 */
export function buildIntroScript(ctx: GameplayContext, director: Director): Script {
  const spawn = ctx.world.grid.layout.pois.find((p) => p.kind === "player_spawn");
  const sx = spawn?.x ?? 34;
  const sy = (spawn?.y ?? 0) + 1.62;
  const sz = spawn?.z ?? 8;

  if (ctx.stratum === "poolrooms") {
    return {
      fadeIn: 0.9,
      fadeOut: 0.5,
      shots: [
        {
          dur: 4.2,
          stamp: "REC ●  STRATE I // LES BASSINS",
          lightOn: false,
          keys: [
            { t: 0, pos: [sx, sy + 0.1, sz - 0.8], look: [sx, sy - 0.1, sz + 8], fov: 72 },
            { t: 4.2, pos: [sx, sy, sz + 0.2], look: [sx, sy - 0.15, sz + 14], fov: 78 },
          ],
          events: [
            [0.2, () => director.shake(0.04)],
            [2.4, () => ctx.sound.sfx.playDoor(true)],
          ],
          lines: [
            [0.5, "system", "Descente terminée. Ouverture du sas — Strate I : Les Bassins.", 2.8],
          ],
        },
        {
          dur: 4.5,
          stamp: "REC ●  CAMÉSCOPE-SCANNER ACTIF",
          lightOn: true,
          keys: [
            { t: 0, pos: [sx - 2, sy + 1.4, sz + 10], look: [sx + 1, sy - 0.5, sz + 22], fov: 84 },
            { t: 4.5, pos: [sx + 2.5, sy + 1.1, sz + 15], look: [sx - 1, sy - 0.8, sz + 24], fov: 80 },
          ],
          events: [
            [1.6, () => {
              ctx.sound.sfx.playSplash(0.95);
              WaterGlobals.addRipple(sx, sz + 22, 1.5);
            }],
          ],
          lines: [
            [0.4, "inspector", "Anomalies détectées dans le secteur aquatique. Activation du viseur VHS.", 3.2],
            [2.4, "system", "Alerte acoustique : mouvement détecté sous une arche lointaine.", 2.2],
          ],
        },
        {
          dur: 2.3,
          stamp: "AUDIT EN COURS — 10:00",
          lightOn: true,
          keys: [
            { t: 0, pos: [sx, sy + 0.2, sz - 0.4], look: [sx, sy - 0.05, sz + 8], fov: 76 },
            { t: 2.3, pos: [sx, sy, sz], look: [sx, sy, sz + 6], fov: 82 },
          ],
        },
      ],
      finalize: () => {
        ctx.player.teleport(ctx.player.position, 0);
        ctx.player.camcorder.lightOn = true;
        ctx.player.controlEnabled = true;
      },
    };
  }

  if (ctx.stratum === "annexe") {
    return {
      fadeIn: 0.9,
      fadeOut: 0.5,
      shots: [
        {
          dur: 5.0,
          stamp: "REC ●  STRATE II // L'ANNEXE HUMIDE",
          lightOn: true,
          keys: [
            { t: 0, pos: [sx, sy, sz - 0.5], look: [sx, sy - 0.2, sz + 12], fov: 74 },
            { t: 5.0, pos: [sx + 4, sy + 0.1, sz + 9], look: [sx - 6, sy - 0.2, sz + 14], fov: 80 },
          ],
          events: [
            [1.4, () => { ctx.postFx.distortion = 0.55; ctx.sound.sfx.playEntityTell("echo"); }],
          ],
          lines: [
            [0.5, "system", "Strate II : L'Annexe Humide. Réseau électrique instable — 50 Hz critique.", 3.4],
          ],
        },
        {
          dur: 5.0,
          stamp: "REC ●  PRÉSENCE : L'ÉCHO & LA COLONNE NULLE",
          lightOn: true,
          keys: [
            { t: 0, pos: [sx - 3, sy + 0.4, sz + 12], look: [sx + 2, sy, sz + 4], fov: 78 },
            { t: 5.0, pos: [sx, sy, sz], look: [sx, sy, sz + 6], fov: 82 },
          ],
          lines: [
            [0.5, "inspector", "La moquette est gorgée d'eau. Ne jamais détourner les yeux dans le noir...", 3.2],
          ],
        },
      ],
      finalize: () => {
        ctx.player.teleport(ctx.player.position, 0);
        ctx.player.camcorder.lightOn = true;
        ctx.player.controlEnabled = true;
      },
    };
  }

  // Strate III — Le Réservoir
  return {
    fadeIn: 0.9,
    fadeOut: 0.5,
    shots: [
      {
        dur: 5.4,
        stamp: "REC ●  STRATE III // LE RÉSERVOIR",
        lightOn: true,
        keys: [
          { t: 0, pos: [sx, sy + 0.5, sz], look: [sx, sy - 1.4, sz + 18], fov: 78 },
          { t: 5.4, pos: [sx + 5, sy + 0.6, sz + 10], look: [sx - 2, sy - 1.8, sz + 24], fov: 85 },
        ],
        events: [
          [1.8, () => ctx.sound.sfx.playUndertowSiren()],
        ],
        lines: [
          [0.4, "system", "Strate III : Le Réservoir. Pression hydraulique extrême — risque de Déferlante.", 3.6],
        ],
      },
      {
        dur: 4.8,
        stamp: "REC ●  SURVEILLEZ LES PASSERELLES HAUTES",
        lightOn: true,
        keys: [
          { t: 0, pos: [sx - 4, sy + 0.4, sz + 8], look: [sx, sy - 0.6, sz + 18], fov: 80 },
          { t: 4.8, pos: [sx, sy, sz], look: [sx, sy, sz + 6], fov: 82 },
        ],
        lines: [
          [0.5, "inspector", "Eau noire opaque en contrebas. Audit enclenché.", 3.0],
        ],
      },
    ],
    finalize: () => {
      ctx.player.teleport(ctx.player.position, 0);
      ctx.player.camcorder.lightOn = true;
      ctx.player.controlEnabled = true;
    },
  };
}
