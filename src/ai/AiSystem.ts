import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CONFIG } from "../config";
import { DEBUG } from "../core/Debug";
import type { Gameplay } from "../gameplay/Gameplay";
import { ColumnEntity } from "./ColumnEntity";
import { EchoEntity } from "./EchoEntity";
import type { EntityBase } from "./EntityBase";
import { Navigation } from "./Navigation";
import { RippleEntity } from "./RippleEntity";
import { UndertowEvent } from "./UndertowEvent";
import { WetTracks } from "./WetTracks";

/**
 * Orchestre la navigation Recast/Detour, les entités actives par Strate (ou toutes en Double Menace),
 * WetTracks, Flash Stun, et La Déferlante.
 */
export class AiSystem {
  readonly nav: Navigation;
  readonly wetTracks: WetTracks;
  readonly undertow: UndertowEvent;
  readonly entities: EntityBase[] = [];
  nearestDist = 999;
  private unsubFlash: () => void;

  constructor(private readonly gameplay: Gameplay) {
    this.nav = new Navigation(gameplay.ctx.world, gameplay.ctx.world.collision);
    this.wetTracks = new WetTracks(gameplay.ctx.scene, gameplay.ctx.world.materials);
    this.undertow = new UndertowEvent(gameplay);

    this.unsubFlash = gameplay.ctx.events.on("player:flash", ({ pos }) => {
      for (const e of this.entities) {
        if (e.position.subtract(pos).length() <= CONFIG.camcorder.flashRange) {
          e.stun(CONFIG.camcorder.flashStunDuration);
        }
      }
    });
  }

  async init(): Promise<void> {
    await this.nav.build(this.gameplay.ctx.scene);
    this.spawnEntities();
  }

  private spawnEntities(): void {
    const { stratum, modifiers, world } = this.gameplay.ctx;
    const spawns = world.grid.layout.pois.filter((p) => p.kind === "entity_spawn");
    const posAt = (idx: number): Vector3 => {
      const s = spawns[idx % spawns.length];
      return s ? new Vector3(s.x, s.y, s.z) : new Vector3(24, 0, 24);
    };

    const wantRipple = modifiers.doubleThreat || stratum === "poolrooms" || stratum === "reservoir";
    const wantEcho = modifiers.doubleThreat || stratum === "poolrooms" || stratum === "annexe";
    const wantColumn = modifiers.doubleThreat || stratum === "annexe" || stratum === "reservoir";

    if (wantRipple) {
      this.entities.push(new RippleEntity(posAt(0), this.nav, this.gameplay, this.wetTracks));
    }
    if (wantEcho) {
      this.entities.push(new EchoEntity(posAt(1), this.nav, this.gameplay));
    }
    if (wantColumn) {
      this.entities.push(new ColumnEntity(posAt(2), this.nav, this.gameplay));
    }
  }

  update(dt: number): void {
    const { player, sound, postFx } = this.gameplay.ctx;

    // Traces mouillées laissées par le joueur en sortant d'un bassin
    if (player.wetTimer > 0 && !player.inWater && !player.hidden) {
      this.wetTracks.addTrack(player.position, player.rig.yaw, "player");
    }
    this.wetTracks.update(dt);
    this.undertow.update(dt);

    if (DEBUG.freezeEntities || !player.controlEnabled) return;

    let minDist = 999;
    for (const e of this.entities) {
      e.update(dt);
      const d = e.position.subtract(player.position).length();
      if (d < minDist) minDist = d;
    }
    this.nearestDist = minDist;

    const tension = Math.max(0, Math.min(1, 1 - (minDist - 3) / 14));
    sound.ambience.setTension(tension);
    const breathDanger = player.submerged && player.breath.ratio < 0.35 ? 1 - player.breath.ratio / 0.35 : 0;
    postFx.dangerVignette = Math.max(tension * 0.72, breathDanger * 0.85);
  }

  dispose(): void {
    this.unsubFlash();
    for (const e of this.entities) e.dispose();
    this.entities.length = 0;
    this.wetTracks.dispose();
    this.nav.dispose();
  }
}
