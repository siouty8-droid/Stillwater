import { generateCeramicTile, generateOrganicSurface, type GeneratedTextureSet } from "./TexCanvas";

export function buildPoolTexture(
  id: "pool_tile_white" | "pool_tile_teal" | "pool_floor_mosaic" | "pool_plaster" | "pool_locker_metal",
  size: number,
  seed: number,
): GeneratedTextureSet {
  switch (id) {
    case "pool_tile_white":
      return generateCeramicTile(size, 6, [232, 239, 241], [176, 194, 198], seed + 11, 0.052, 0.22);
    case "pool_tile_teal":
      return generateCeramicTile(size, 6, [118, 196, 202], [72, 134, 142], seed + 23, 0.056, 0.2);
    case "pool_floor_mosaic":
      return generateCeramicTile(size, 10, [195, 224, 228], [134, 168, 174], seed + 37, 0.075, 0.18);
    case "pool_plaster":
      return generateOrganicSurface(size, [224, 232, 234], [192, 208, 212], seed + 53, 0.68, 6, 1.4, "concrete");
    case "pool_locker_metal":
      return generateOrganicSurface(size, [120, 152, 162], [86, 112, 122], seed + 71, 0.42, 6, 1.8, "metal");
  }
}
