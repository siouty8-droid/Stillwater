import type { Rng } from "../../core/Rng";
import type { LayoutGrid } from "../layout/LayoutGrid";
import type { PropSystem } from "../props/PropSystem";

export function dressAnnexe(grid: LayoutGrid, props: PropSystem, rng: Rng): void {
  const cs = grid.cellSize;
  const west = grid.roomsById.get("west_offices");
  if (west) {
    for (let i = 0; i < 2; i++) {
      const bench = props.track(props.kit.createBench(`annexe_desk_${i}`));
      bench.position.set((west.x + 1.5 + i * 1.4) * cs, west.floorY, (west.z + 2.0 + rng.range(-0.5, 0.5)) * cs);
    }
  }
}
