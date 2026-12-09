import type { StratumId } from "../../config";
import type { Rng } from "../../core/Rng";
import type { LayoutGrid } from "../layout/LayoutGrid";
import type { PropSystem } from "../props/PropSystem";
import { dressAnnexe } from "./AnnexeRecipes";
import { dressPoolrooms } from "./PoolRecipes";
import { dressReservoir } from "./ReservoirRecipes";

export class RoomDresser {
  dress(stratum: StratumId, grid: LayoutGrid, props: PropSystem, rng: Rng): void {
    switch (stratum) {
      case "poolrooms":
        dressPoolrooms(grid, props, rng);
        break;
      case "annexe":
        dressAnnexe(grid, props, rng);
        break;
      case "reservoir":
        dressReservoir(grid, props, rng);
        break;
    }
  }
}
