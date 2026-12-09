import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { AiSystem } from "../ai/AiSystem";
import type { Gameplay } from "../gameplay/Gameplay";
import { RoutePlanner, type RouteAuditResult } from "./RoutePlanner";

/**
 * Autopilot / Audit Bot :
 * - Vérifie automatiquement au chargement qu'aucun softlock n'existe sur la seed ;
 * - Peut être activé en mode débug (`STILLWATER.runAudit()`) pour guider la caméra
 *   d'anomalie en anomalie afin de valider la faisabilité complète d'une Strate.
 */
export class Autopilot {
  active = false;
  lastAudit: RouteAuditResult | null = null;
  private waypoints: Vector3[] = [];
  private wpIdx = 0;

  audit(gameplay: Gameplay, ai: AiSystem): RouteAuditResult {
    this.lastAudit = RoutePlanner.auditSeed(gameplay.ctx.world.grid, ai.nav);
    return this.lastAudit;
  }

  toggle(gameplay: Gameplay, ai: AiSystem): boolean {
    this.active = !this.active;
    if (this.active) {
      this.pickNextTarget(gameplay, ai);
    }
    return this.active;
  }

  private pickNextTarget(gameplay: Gameplay, ai: AiSystem): void {
    const nextAnom = gameplay.anomalies.list.find((a) => !a.purged && !a.type.isTrap && !a.type.isZero);
    const goal = nextAnom ? nextAnom.pos : gameplay.elevator.panelPos;
    this.waypoints = ai.nav.computePath(gameplay.ctx.player.position, goal);
    this.wpIdx = this.waypoints.length > 1 ? 1 : 0;
  }

  update(dt: number, gameplay: Gameplay, ai: AiSystem): void {
    if (!this.active) return;
    if (this.wpIdx >= this.waypoints.length) {
      const anom = gameplay.anomalies.list.find(
        (a) => !a.purged && !a.type.isTrap && !a.type.isZero && a.pos.subtract(gameplay.ctx.player.position).length() < 4,
      );
      if (anom) {
        gameplay.anomalies.purge(anom);
      }
      this.pickNextTarget(gameplay, ai);
      return;
    }

    const wp = this.waypoints[this.wpIdx]!;
    const player = gameplay.ctx.player;
    const delta = new Vector3(wp.x - player.position.x, 0, wp.z - player.position.z);
    const dist = delta.length();
    if (dist < 0.7) {
      this.wpIdx++;
      return;
    }
    const dir = delta.scale(1 / dist);
    player.rig.setRotation(Math.atan2(dir.x, dir.z), 0);
    player.mover.move(gameplay.ctx.world.collision, dir.x * 5.2, dir.z * 5.2, dt, false, false);
  }
}
