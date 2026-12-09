import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { StratumId } from "../config";
import type { ProceduralTextureId } from "../render/textures/TexCanvas";
import type { WaterLook } from "../render/WaterPlugin";

export interface StratumTheme {
  wallTex: ProceduralTextureId;
  wallAccentTex: ProceduralTextureId;
  floorTex: ProceduralTextureId;
  basinFloorTex: ProceduralTextureId;
  ceilingTex: ProceduralTextureId;
  pillarTex: ProceduralTextureId;
  metalTex: ProceduralTextureId;
  ambientRgb: [number, number, number];
  lightRgb: [number, number, number];
  accentLightRgb: [number, number, number];
  water: WaterLook;
  signBg: string;
  signFg: string;
  signAccent: string;
  neonColor: Color3;
}

export function getStratumTheme(stratum: StratumId, dreamSeed = false): StratumTheme {
  if (dreamSeed) {
    return {
      wallTex: "pool_tile_white",
      wallAccentTex: "pool_tile_teal",
      floorTex: "pool_floor_mosaic",
      basinFloorTex: "pool_tile_teal",
      ceilingTex: "pool_plaster",
      pillarTex: "pool_tile_white",
      metalTex: "pool_locker_metal",
      ambientRgb: [0.20, 0.20, 0.28],
      lightRgb: [0.78, 0.72, 0.88],
      accentLightRgb: [0.44, 0.86, 0.92],
      water: { alpha: 0.56, ripple: 0.85, tint: [0.35, 0.86, 0.96], murkiness: 0.05 },
      signBg: "#1b1634",
      signFg: "#f5e8ff",
      signAccent: "#78f5ec",
      neonColor: new Color3(0.84, 0.92, 1.0),
    };
  }

  switch (stratum) {
    case "poolrooms":
      return {
        wallTex: "pool_tile_white",
        wallAccentTex: "pool_tile_teal",
        floorTex: "pool_floor_mosaic",
        basinFloorTex: "pool_tile_teal",
        ceilingTex: "pool_plaster",
        pillarTex: "pool_tile_white",
        metalTex: "pool_locker_metal",
        ambientRgb: [0.16, 0.21, 0.24],
        lightRgb: [0.76, 0.84, 0.88],
        accentLightRgb: [0.36, 0.80, 0.86],
        water: { alpha: 0.62, ripple: 1.0, tint: [0.14, 0.64, 0.72], murkiness: 0.14 },
        signBg: "#0d2a33",
        signFg: "#e6fbfc",
        signAccent: "#3be3d6",
        neonColor: new Color3(0.84, 0.96, 1.0),
      };
    case "annexe":
      return {
        wallTex: "annexe_wallpaper",
        wallAccentTex: "pool_tile_teal",
        floorTex: "annexe_carpet_wet",
        basinFloorTex: "reservoir_wet_concrete",
        ceilingTex: "annexe_ceiling_tile",
        pillarTex: "annexe_pipe_metal",
        metalTex: "annexe_pipe_metal",
        ambientRgb: [0.22, 0.20, 0.12],
        lightRgb: [0.98, 0.90, 0.58],
        accentLightRgb: [0.68, 0.82, 0.42],
        water: { alpha: 0.72, ripple: 0.9, tint: [0.22, 0.28, 0.20], murkiness: 0.42 },
        signBg: "#262312",
        signFg: "#f7f0c6",
        signAccent: "#e5c14c",
        neonColor: new Color3(1.0, 0.92, 0.64),
      };
    case "reservoir":
      return {
        wallTex: "reservoir_concrete",
        wallAccentTex: "reservoir_wet_concrete",
        floorTex: "reservoir_grate",
        basinFloorTex: "reservoir_wet_concrete",
        ceilingTex: "reservoir_concrete",
        pillarTex: "reservoir_wet_concrete",
        metalTex: "reservoir_rust_metal",
        ambientRgb: [0.11, 0.14, 0.16],
        lightRgb: [0.92, 0.66, 0.42],
        accentLightRgb: [1.0, 0.36, 0.18],
        water: { alpha: 0.86, ripple: 1.25, tint: [0.04, 0.08, 0.10], murkiness: 0.88 },
        signBg: "#1b1412",
        signFg: "#ffe5d4",
        signAccent: "#ff6b38",
        neonColor: new Color3(1.0, 0.68, 0.38),
      };
  }
}
