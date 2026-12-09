import { generateOrganicSurface, type GeneratedTextureSet } from "./TexCanvas";

export function buildReservoirTexture(
  id:
    | "reservoir_concrete"
    | "reservoir_wet_concrete"
    | "reservoir_grate"
    | "reservoir_rust_metal"
    | "hazard_stripe"
    | "wood_bench"
    | "dark_rubber",
  size: number,
  seed: number,
): GeneratedTextureSet {
  switch (id) {
    case "reservoir_concrete":
      return generateOrganicSurface(size, [108, 114, 118], [64, 70, 74], seed + 211, 0.82, 6, 2.8, "concrete");
    case "reservoir_wet_concrete":
      return generateOrganicSurface(size, [72, 82, 86], [34, 42, 46], seed + 229, 0.36, 8, 3.0, "concrete");
    case "reservoir_grate":
      return generateOrganicSurface(size, [82, 88, 92], [38, 42, 46], seed + 251, 0.48, 8, 3.4, "metal");
    case "reservoir_rust_metal":
      return generateOrganicSurface(size, [94, 78, 68], [128, 68, 42], seed + 277, 0.56, 6, 2.6, "metal");
    case "hazard_stripe":
      return generateOrganicSurface(size, [218, 166, 36], [34, 34, 36], seed + 307, 0.52, 4, 1.2, "hazard");
    case "wood_bench":
      return generateOrganicSurface(size, [152, 112, 74], [108, 76, 48], seed + 331, 0.62, 6, 1.8, "wood");
    case "dark_rubber":
      return generateOrganicSurface(size, [42, 46, 50], [24, 28, 32], seed + 353, 0.72, 8, 1.4, "concrete");
  }
}
