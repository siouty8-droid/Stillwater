import type { LayoutGrid } from "./LayoutGrid";

/** Rendu ASCII de diagnostic pour vérifier la connectivité d'une Strate. */
export function layoutToAscii(grid: LayoutGrid): string {
  const lines: string[] = [];
  for (let z = 0; z < grid.depth; z++) {
    let row = "";
    for (let x = 0; x < grid.width; x++) {
      const c = grid.get(x, z);
      if (!c || !c.roomId) row += " ";
      else if (c.flooded) row += "~";
      else row += "#";
    }
    lines.push(row);
  }
  return lines.join("\n");
}
