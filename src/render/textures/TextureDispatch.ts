import { buildAnnexeTexture } from "./AnnexeTextures";
import { buildPoolTexture } from "./PoolTextures";
import { buildReservoirTexture } from "./ReservoirTextures";
import type { GeneratedTextureSet, ProceduralTextureId } from "./TexCanvas";

export function dispatchTextureBuild(id: ProceduralTextureId, size: number, seed: number): GeneratedTextureSet {
  switch (id) {
    case "pool_tile_white":
    case "pool_tile_teal":
    case "pool_floor_mosaic":
    case "pool_plaster":
    case "pool_locker_metal":
      return buildPoolTexture(id, size, seed);
    case "annexe_carpet_wet":
    case "annexe_wallpaper":
    case "annexe_ceiling_tile":
    case "annexe_pipe_metal":
      return buildAnnexeTexture(id, size, seed);
    default:
      return buildReservoirTexture(id, size, seed);
  }
}

export interface WorkerRequest {
  reqId: number;
  id: ProceduralTextureId;
  size: number;
  seed: number;
}

export interface WorkerResponse {
  reqId: number;
  id: ProceduralTextureId;
  size: number;
  albedo: ArrayBuffer;
  normal: ArrayBuffer;
  roughness: ArrayBuffer;
}
