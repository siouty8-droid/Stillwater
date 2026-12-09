import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { Rng } from "../../core/Rng";
import type { LayoutGrid } from "../layout/LayoutGrid";
import type { PropSystem } from "../props/PropSystem";

export function dressPoolrooms(grid: LayoutGrid, props: PropSystem, rng: Rng): void {
  const cs = grid.cellSize;
  const main = grid.roomsById.get("main_pool");
  if (main) {
    // Bouées flottantes décoratives dans le Grand Bassin
    const colors = [new Color3(0.95, 0.36, 0.18), new Color3(0.22, 0.78, 0.92), new Color3(0.96, 0.78, 0.18)];
    for (let i = 0; i < 4; i++) {
      const b = props.track(props.kit.createBuoy(`decor_buoy_${i}`, colors[i % colors.length]!));
      b.position.set(
        (main.x + 1.2 + rng.range(0, main.w - 2.4)) * cs,
        main.waterSurfaceY + 0.05,
        (main.z + 1.2 + rng.range(0, main.h - 2.4)) * cs,
      );
      b.rotation.y = rng.range(0, Math.PI * 2);
    }
  }

  const lockers = grid.roomsById.get("lockers");
  if (lockers) {
    const bench = props.track(props.kit.createBench("lockers_bench"));
    bench.position.set((lockers.x + 1.1) * cs, lockers.floorY, (lockers.z + 2.5) * cs);
    bench.rotation.y = Math.PI * 0.5;
  }
}
