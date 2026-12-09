import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { Scene } from "@babylonjs/core/scene";
import type { MaterialLibrary } from "../../render/materials/MaterialLibrary";
import type { LayoutGrid } from "../layout/LayoutGrid";
import type { StratumTheme } from "../themes";
import { createSignPlate } from "./Decals";

/** Place des panneaux signalétiques suspendus au plafond par tiges métalliques dans chaque salle. */
export function buildRoomSigns(
  scene: Scene,
  grid: LayoutGrid,
  theme: StratumTheme,
  mats: MaterialLibrary,
): AbstractMesh[] {
  const created: AbstractMesh[] = [];
  const cs = grid.cellSize;
  const rodMat = mats.getSolid(scene, "sign_rod_metal", new Color3(0.45, 0.54, 0.58), 0.72, 0.35).material;

  for (const room of grid.layout.rooms) {
    const cx = (room.x + room.w * 0.5) * cs;
    const cz = (room.z + 0.35) * cs;
    const signY = Math.min(room.ceilingY - 0.62, room.floorY + 2.85);
    const plate = createSignPlate(
      scene,
      mats,
      `sign_${room.id}`,
      room.name.toUpperCase(),
      `SECTEUR ${room.id.toUpperCase()}`,
      theme.signBg,
      theme.signFg,
      theme.signAccent,
      1.95,
      0.66,
    );
    plate.position.set(cx, signY, cz);
    created.push(plate);

    // Deux tiges verticales reliant le panneau au plafond (plus aucun panneau flottant dans le vide)
    const rodH = Math.max(0.15, room.ceilingY - (signY + 0.33));
    for (const sx of [-0.72, 0.72]) {
      const rod = MeshBuilder.CreateCylinder(
        `sign_rod_${room.id}_${sx}`,
        { diameter: 0.035, height: rodH, tessellation: 6 },
        scene,
      );
      rod.position.set(cx + sx, signY + 0.33 + rodH * 0.5, cz);
      rod.material = rodMat;
      rod.isPickable = false;
      created.push(rod);
    }
  }
  return created;
}
