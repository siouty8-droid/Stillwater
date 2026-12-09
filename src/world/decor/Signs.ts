import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { Scene } from "@babylonjs/core/scene";
import type { MaterialLibrary } from "../../render/materials/MaterialLibrary";
import type { LayoutGrid } from "../layout/LayoutGrid";
import type { StratumTheme } from "../themes";
import { createSignPlate } from "./Decals";

/** Place des panneaux directionnels lisibles dans chaque salle principale. */
export function buildRoomSigns(
  scene: Scene,
  grid: LayoutGrid,
  theme: StratumTheme,
  mats: MaterialLibrary,
): AbstractMesh[] {
  const created: AbstractMesh[] = [];
  const cs = grid.cellSize;
  for (const room of grid.layout.rooms) {
    const cx = (room.x + room.w * 0.5) * cs;
    const cz = room.z * cs + 0.24;
    const plate = createSignPlate(
      scene,
      mats,
      `sign_${room.id}`,
      room.name.toUpperCase(),
      `SECTEUR ${room.id.toUpperCase()}`,
      theme.signBg,
      theme.signFg,
      theme.signAccent,
    );
    plate.position.set(cx, room.floorY + 2.55, cz);
    created.push(plate);
  }
  return created;
}
