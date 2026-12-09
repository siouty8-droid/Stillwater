import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { Scene } from "@babylonjs/core/scene";
import type { StratumId } from "../../config";
import type { Rng } from "../../core/Rng";
import type { MaterialLibrary } from "../../render/materials/MaterialLibrary";
import type { LayoutGrid } from "../layout/LayoutGrid";
import type { PropSystem } from "../props/PropSystem";
import type { StratumTheme } from "../themes";
import { RoomDresser } from "./RoomDresser";
import { buildRoomSigns } from "./Signs";

export class Decorator {
  private readonly dresser = new RoomDresser();

  decorate(
    scene: Scene,
    stratum: StratumId,
    grid: LayoutGrid,
    theme: StratumTheme,
    mats: MaterialLibrary,
    props: PropSystem,
    rng: Rng,
  ): AbstractMesh[] {
    this.dresser.dress(stratum, grid, props, rng);
    return buildRoomSigns(scene, grid, theme, mats);
  }
}
