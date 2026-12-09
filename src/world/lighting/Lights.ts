import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { Scene } from "@babylonjs/core/scene";
import type { LayoutGrid } from "../layout/LayoutGrid";
import type { StratumTheme } from "../themes";
import type { MaterialLibrary } from "../../render/materials/MaterialLibrary";
import type { BakedPointLight } from "./LightBaker";

/**
 * Place les luminaires (néons de plafond, puits zénithaux, projecteurs ambre)
 * et retourne la liste des sources lumineuses pour le LightBaker.
 */
export function generateStratumLights(
  scene: Scene,
  grid: LayoutGrid,
  theme: StratumTheme,
  mats: MaterialLibrary,
): { lights: BakedPointLight[]; fixtureMeshes: AbstractMesh[] } {
  const lights: BakedPointLight[] = [];
  const fixtureMeshes: AbstractMesh[] = [];
  const neonMat = mats.emissive.get(scene, "stratum_neon", theme.neonColor, 1.9);
  const skyMat = mats.emissive.get(scene, "stratum_skylight", theme.neonColor, 2.5);
  const cs = grid.cellSize;

  for (const room of grid.layout.rooms) {
    const cx = (room.x + room.w * 0.5) * cs;
    const cz = (room.z + room.h * 0.5) * cs;
    const y = room.ceilingY - 0.14;

    if (room.skylight) {
      // Grand puits de lumière zénithale au plafond
      const panel = MeshBuilder.CreateBox(
        `skylight_${room.id}`,
        { width: Math.max(2.0, room.w * cs * 0.45), height: 0.12, depth: Math.max(2.0, room.h * cs * 0.45) },
        scene,
      );
      panel.position.set(cx, room.ceilingY - 0.04, cz);
      panel.material = skyMat;
      panel.isPickable = false;
      fixtureMeshes.push(panel);

      lights.push({
        x: cx,
        y: room.ceilingY - 0.5,
        z: cz,
        r: theme.lightRgb[0] * 1.15,
        g: theme.lightRgb[1] * 1.15,
        b: theme.lightRgb[2] * 1.15,
        radius: Math.max(room.w, room.h) * cs * 0.85,
        slot: room.lightSlot,
      });
    } else {
      // Tubes néons répartis régulièrement dans la salle
      const stepX = Math.max(1, Math.floor(room.w / 2));
      const stepZ = Math.max(1, Math.floor(room.h / 2));
      for (let gz = room.z; gz < room.z + room.h; gz += stepZ) {
        for (let gx = room.x; gx < room.x + room.w; gx += stepX) {
          const lx = (gx + 0.5) * cs;
          const lz = (gz + 0.5) * cs;
          const tube = MeshBuilder.CreateBox(`neon_${room.id}_${gx}_${gz}`, { width: 1.5, height: 0.08, depth: 0.22 }, scene);
          tube.position.set(lx, y, lz);
          tube.material = neonMat;
          tube.isPickable = false;
          fixtureMeshes.push(tube);

          const isAccent = room.kind === "emergency_exit" || room.kind === "control_core";
          const col = isAccent ? theme.accentLightRgb : theme.lightRgb;
          lights.push({
            x: lx,
            y: y - 0.3,
            z: lz,
            r: col[0] * 0.85,
            g: col[1] * 0.85,
            b: col[2] * 0.85,
            radius: 10.5,
            slot: room.lightSlot,
          });
        }
      }
    }
  }

  return { lights, fixtureMeshes };
}
