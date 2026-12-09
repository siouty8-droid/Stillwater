import { fbm2, hash2 } from "./noise";

export interface GeneratedTextureSet {
  size: number;
  albedo: Uint8ClampedArray;
  normal: Uint8ClampedArray;
  roughness: Uint8ClampedArray;
}

export type ProceduralTextureId =
  | "pool_tile_white"
  | "pool_tile_teal"
  | "pool_floor_mosaic"
  | "pool_plaster"
  | "pool_locker_metal"
  | "annexe_carpet_wet"
  | "annexe_wallpaper"
  | "annexe_ceiling_tile"
  | "annexe_pipe_metal"
  | "reservoir_concrete"
  | "reservoir_wet_concrete"
  | "reservoir_grate"
  | "reservoir_rust_metal"
  | "hazard_stripe"
  | "wood_bench"
  | "dark_rubber";

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/** Calcule une normal map tangente à partir d'une heightmap tileable [0..1]. */
export function heightToNormal(height: Float32Array, size: number, strength: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(size * size * 4);
  const at = (x: number, y: number) => height[((y + size) % size) * size + ((x + size) % size)]!;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      nx *= inv;
      ny *= inv;
      nz *= inv;
      const idx = (y * size + x) * 4;
      out[idx] = clampByte((nx * 0.5 + 0.5) * 255);
      out[idx + 1] = clampByte((ny * 0.5 + 0.5) * 255);
      out[idx + 2] = clampByte((nz * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  return out;
}

export function generateCeramicTile(
  size: number,
  tiles: number,
  baseRgb: [number, number, number],
  groutRgb: [number, number, number],
  seed: number,
  groutWidth = 0.055,
  gloss = 0.24,
): GeneratedTextureSet {
  const albedo = new Uint8ClampedArray(size * size * 4);
  const rough = new Uint8ClampedArray(size * size * 4);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * tiles;
      const v = (y / size) * tiles;
      const tx = Math.floor(u);
      const ty = Math.floor(v);
      const fx = u - tx;
      const fy = v - ty;

      const edgeDist = Math.min(fx, 1 - fx, fy, 1 - fy);
      const isGrout = edgeDist < groutWidth;
      const bevel = Math.min(1, Math.max(0, (edgeDist - groutWidth) / 0.06));
      const tileVar = (hash2(tx, ty, seed) - 0.5) * 14;
      const grime = fbm2((x / size) * 4, (y / size) * 4, 4, 3, seed + 17);
      const waterStain = Math.max(0, grime - 0.58) * 32;

      const idx = (y * size + x) * 4;
      if (isGrout) {
        const gNoise = (grime - 0.5) * 24;
        albedo[idx] = clampByte(groutRgb[0] + gNoise - waterStain * 0.4);
        albedo[idx + 1] = clampByte(groutRgb[1] + gNoise - waterStain * 0.3);
        albedo[idx + 2] = clampByte(groutRgb[2] + gNoise - waterStain * 0.25);
        albedo[idx + 3] = 255;
        height[y * size + x] = 0.15;
        const rv = clampByte(225);
        rough[idx] = rv;
        rough[idx + 1] = rv;
        rough[idx + 2] = rv;
        rough[idx + 3] = 255;
      } else {
        const subtleWave = (fbm2((x / size) * 8, (y / size) * 8, 8, 2, seed + 51) - 0.5) * 8;
        albedo[idx] = clampByte(baseRgb[0] + tileVar + subtleWave - waterStain * 0.35);
        albedo[idx + 1] = clampByte(baseRgb[1] + tileVar + subtleWave - waterStain * 0.2);
        albedo[idx + 2] = clampByte(baseRgb[2] + tileVar + subtleWave - waterStain * 0.15);
        albedo[idx + 3] = 255;
        height[y * size + x] = 0.55 + bevel * 0.4 + subtleWave * 0.008;
        const rv = clampByte((gloss + (1 - bevel) * 0.18 + grime * 0.14) * 255);
        rough[idx] = rv;
        rough[idx + 1] = rv;
        rough[idx + 2] = rv;
        rough[idx + 3] = 255;
      }
    }
  }

  return { size, albedo, normal: heightToNormal(height, size, 3.2), roughness: rough };
}

export function generateOrganicSurface(
  size: number,
  baseRgb: [number, number, number],
  accentRgb: [number, number, number],
  seed: number,
  roughBase: number,
  detailFreq: number,
  normalStrength: number,
  pattern: "carpet" | "wallpaper" | "ceiling" | "concrete" | "metal" | "hazard" | "wood",
): GeneratedTextureSet {
  const albedo = new Uint8ClampedArray(size * size * 4);
  const rough = new Uint8ClampedArray(size * size * 4);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = x / size;
      const ny = y / size;
      const n1 = fbm2(nx * detailFreq, ny * detailFreq, detailFreq, 4, seed);
      const n2 = fbm2(nx * (detailFreq * 2), ny * (detailFreq * 2), detailFreq * 2, 3, seed + 131);
      let mixT = n1;
      let h = n1 * 0.6 + n2 * 0.4;
      let rVal = roughBase + (n2 - 0.5) * 0.18;

      if (pattern === "carpet") {
        const weave = ((x & 1) ^ (y & 1)) * 0.08 + Math.sin(nx * 96) * 0.04;
        const wetPatch = Math.max(0, n1 - 0.52) * 1.8;
        mixT = Math.min(1, n1 * 0.6 + wetPatch * 0.5);
        h = 0.45 + weave + n2 * 0.35;
        rVal = Math.max(0.28, roughBase - wetPatch * 0.48);
      } else if (pattern === "wallpaper") {
        const stripe = Math.abs(Math.sin(nx * Math.PI * 12));
        const damp = Math.max(0, 1 - ny * 1.6) * n1 * 0.7;
        mixT = stripe * 0.35 + damp * 0.65;
        h = 0.5 + stripe * 0.15 + n2 * 0.2;
      } else if (pattern === "ceiling") {
        const gx = (nx * 2) % 1;
        const gy = (ny * 2) % 1;
        const grid = gx < 0.035 || gx > 0.965 || gy < 0.035 || gy > 0.965;
        const stain = Math.max(0, n1 - 0.58) * 1.9;
        mixT = grid ? 0.9 : stain;
        h = grid ? 0.2 : 0.72 + (n2 - 0.5) * 0.25;
        rVal = grid ? 0.45 : roughBase;
      } else if (pattern === "concrete") {
        const formLine = Math.abs(((ny * 4) % 1) - 0.5) > 0.47 ? 0.28 : 0;
        const drip = Math.max(0, fbm2(nx * 12, ny * 2, 12, 3, seed + 33) - 0.55) * 1.5;
        mixT = Math.min(1, n1 * 0.55 + drip * 0.45 + formLine);
        h = 0.5 + n2 * 0.35 - formLine * 0.6;
        rVal = Math.max(0.22, roughBase - drip * 0.35);
      } else if (pattern === "metal") {
        const brush = fbm2(nx * 4, ny * 24, 24, 2, seed + 7);
        const rust = Math.max(0, n1 - 0.62) * 2.2;
        mixT = Math.min(1, rust + brush * 0.2);
        h = 0.6 + brush * 0.2 - rust * 0.25;
        rVal = Math.min(0.95, roughBase + rust * 0.45);
      } else if (pattern === "hazard") {
        const band = ((nx + ny) * 8) % 1;
        mixT = band < 0.5 ? 0.05 + n2 * 0.15 : 0.85 + n2 * 0.12;
        h = 0.5 + n2 * 0.2;
      } else if (pattern === "wood") {
        const grain = Math.sin(ny * 28 + n1 * 8) * 0.5 + 0.5;
        mixT = grain * 0.6 + n2 * 0.4;
        h = 0.5 + grain * 0.25;
      }

      const idx = (y * size + x) * 4;
      albedo[idx] = clampByte(baseRgb[0] + (accentRgb[0] - baseRgb[0]) * mixT);
      albedo[idx + 1] = clampByte(baseRgb[1] + (accentRgb[1] - baseRgb[1]) * mixT);
      albedo[idx + 2] = clampByte(baseRgb[2] + (accentRgb[2] - baseRgb[2]) * mixT);
      albedo[idx + 3] = 255;
      height[y * size + x] = h;
      const rb = clampByte(Math.min(1, Math.max(0.08, rVal)) * 255);
      rough[idx] = rb;
      rough[idx + 1] = rb;
      rough[idx + 2] = rb;
      rough[idx + 3] = 255;
    }
  }

  return { size, albedo, normal: heightToNormal(height, size, normalStrength), roughness: rough };
}
