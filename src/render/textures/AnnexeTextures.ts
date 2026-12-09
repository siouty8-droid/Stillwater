import { generateOrganicSurface, type GeneratedTextureSet } from "./TexCanvas";

export function buildAnnexeTexture(
  id: "annexe_carpet_wet" | "annexe_wallpaper" | "annexe_ceiling_tile" | "annexe_pipe_metal",
  size: number,
  seed: number,
): GeneratedTextureSet {
  switch (id) {
    case "annexe_carpet_wet":
      return generateOrganicSurface(size, [156, 138, 86], [88, 76, 44], seed + 101, 0.86, 6, 2.2, "carpet");
    case "annexe_wallpaper":
      return generateOrganicSurface(size, [186, 174, 114], [124, 114, 72], seed + 127, 0.78, 5, 1.6, "wallpaper");
    case "annexe_ceiling_tile":
      return generateOrganicSurface(size, [196, 192, 168], [116, 108, 84], seed + 149, 0.88, 6, 2.4, "ceiling");
    case "annexe_pipe_metal":
      return generateOrganicSurface(size, [106, 112, 108], [134, 86, 56], seed + 173, 0.44, 6, 2.0, "metal");
  }
}
