import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { Rng } from "../../core/Rng";
import type { LayoutGrid } from "../layout/LayoutGrid";
import type { PropSystem } from "../props/PropSystem";

export function dressReservoir(grid: LayoutGrid, props: PropSystem, rng: Rng): void {
  const cs = grid.cellSize;
  const main = grid.roomsById.get("main_reservoir");
  if (main) {
    for (let i = 0; i < 3; i++) {
      const b = props.track(props.kit.createBuoy(`res_buoy_${i}`, new Color3(0.95, 0.52, 0.14)));
      b.position.set(
        (main.x + 1.5 + rng.range(0, main.w - 3.0)) * cs,
        main.waterSurfaceY + 0.05,
        (main.z + 1.5 + rng.range(0, main.h - 3.0)) * cs,
      );
    }
  }
}
