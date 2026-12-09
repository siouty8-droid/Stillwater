import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Navigation } from "../ai/Navigation";
import type { LayoutGrid } from "../world/layout/LayoutGrid";

export interface RouteAuditResult {
  valid: boolean;
  checkedCount: number;
  unreachableIds: string[];
}

/**
 * Vérifie que chaque POI critique d'une seed (anomalies, vannes, clé, bandes magnétiques,
 * terminal, ascenseur, sorties) dispose d'un chemin valide depuis le spawn joueur.
 */
export class RoutePlanner {
  static auditSeed(grid: LayoutGrid, nav: Navigation): RouteAuditResult {
    const spawn = grid.layout.pois.find((p) => p.kind === "player_spawn");
    if (!spawn) return { valid: false, checkedCount: 0, unreachableIds: ["player_spawn"] };
    const origin = new Vector3(spawn.x, spawn.y, spawn.z);

    const criticalKinds = new Set([
      "elevator_panel",
      "emergency_lever",
      "core_terminal",
      "drainage_hatch",
      "abyss_hatch",
      "valve_key",
      "valve",
      "tape_spot",
      "anomaly_zero_spot",
      "radio_1047",
      "anomaly_spot",
    ]);

    const unreachable: string[] = [];
    let checked = 0;

    for (const poi of grid.layout.pois) {
      if (!criticalKinds.has(poi.kind)) continue;
      checked++;
      const target = new Vector3(poi.x, poi.y, poi.z);
      const path = nav.gridFallbackPath(origin, target);
      if (path.length < 2) {
        unreachable.push(poi.id);
      }
    }

    return { valid: unreachable.length === 0, checkedCount: checked, unreachableIds: unreachable };
  }
}
