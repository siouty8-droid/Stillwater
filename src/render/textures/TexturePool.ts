import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Engine } from "@babylonjs/core/Engines/engine";
import type { Scene } from "@babylonjs/core/scene";
import type { GeneratedTextureSet, ProceduralTextureId } from "./TexCanvas";
import { dispatchTextureBuild, type WorkerRequest, type WorkerResponse } from "./TextureDispatch";

export interface PbrTextureTriple {
  albedo: RawTexture;
  normal: RawTexture;
  roughness: RawTexture;
}

interface PendingJob {
  req: WorkerRequest;
  resolve: (res: GeneratedTextureSet) => void;
  timer: number;
}

/**
 * Pool asynchrone utilisant un Web Worker avec bascule garantie (erreur ou timeout)
 * vers le thread principal afin qu'aucune promesse de chargement ne reste jamais bloquée.
 */
export class TexturePool {
  private worker: Worker | null = null;
  private reqCounter = 1;
  private pending = new Map<number, PendingJob>();

  constructor() {
    try {
      this.worker = new Worker(new URL("./texture.worker.ts", import.meta.url), { type: "module" });
      this.worker.onmessage = (ev: MessageEvent<WorkerResponse>) => {
        const d = ev.data;
        const job = this.pending.get(d.reqId);
        if (!job) return;
        window.clearTimeout(job.timer);
        this.pending.delete(d.reqId);
        job.resolve({
          size: d.size,
          albedo: new Uint8ClampedArray(d.albedo),
          normal: new Uint8ClampedArray(d.normal),
          roughness: new Uint8ClampedArray(d.roughness),
        });
      };
      this.worker.onerror = () => {
        this.fallbackAllPending();
      };
      this.worker.onmessageerror = () => {
        this.fallbackAllPending();
      };
    } catch {
      this.worker = null;
    }
  }

  private fallbackAllPending(): void {
    if (this.worker) {
      try {
        this.worker.terminate();
      } catch {
        // noop
      }
      this.worker = null;
    }
    const jobs = Array.from(this.pending.values());
    this.pending.clear();
    for (const job of jobs) {
      window.clearTimeout(job.timer);
      job.resolve(dispatchTextureBuild(job.req.id, job.req.size, job.req.seed));
    }
  }

  generate(id: ProceduralTextureId, size: number, seed: number): Promise<GeneratedTextureSet> {
    if (!this.worker) {
      return Promise.resolve(dispatchTextureBuild(id, size, seed));
    }
    const reqId = this.reqCounter++;
    const req: WorkerRequest = { reqId, id, size, seed };
    return new Promise<GeneratedTextureSet>((resolve) => {
      const timer = window.setTimeout(() => {
        // Si le worker tarde ou bloque, bascule transparente sur le thread principal
        const job = this.pending.get(reqId);
        if (!job) return;
        this.fallbackAllPending();
      }, 2500);
      this.pending.set(reqId, { req, resolve, timer });
      try {
        this.worker!.postMessage(req);
      } catch {
        this.fallbackAllPending();
      }
    });
  }

  dispose(): void {
    for (const job of this.pending.values()) {
      window.clearTimeout(job.timer);
    }
    this.pending.clear();
    if (this.worker) {
      try {
        this.worker.terminate();
      } catch {
        // noop
      }
      this.worker = null;
    }
  }
}

export class TextureCache {
  private cache = new Map<string, PbrTextureTriple>();
  private pool = new TexturePool();

  async getSet(
    scene: Scene,
    id: ProceduralTextureId,
    size = 256,
    seed = 42,
    uScale = 1,
    vScale = 1,
  ): Promise<PbrTextureTriple> {
    const key = `${id}:${size}:${seed}:${uScale}:${vScale}`;
    const existing = this.cache.get(key);
    if (existing) return existing;

    const data = await this.pool.generate(id, size, seed);
    const makeTex = (buf: Uint8ClampedArray, suffix: string, srgb: boolean): RawTexture => {
      const tex = RawTexture.CreateRGBATexture(
        buf,
        data.size,
        data.size,
        scene,
        true,
        false,
        Texture.TRILINEAR_SAMPLINGMODE,
        Engine.TEXTURETYPE_UNSIGNED_BYTE,
      );
      tex.name = `${id}_${suffix}`;
      tex.wrapU = Texture.WRAP_ADDRESSMODE;
      tex.wrapV = Texture.WRAP_ADDRESSMODE;
      tex.uScale = uScale;
      tex.vScale = vScale;
      tex.gammaSpace = srgb;
      tex.anisotropicFilteringLevel = 4;
      return tex;
    };

    const triple: PbrTextureTriple = {
      albedo: makeTex(data.albedo, "albedo", true),
      normal: makeTex(data.normal, "normal", false),
      roughness: makeTex(data.roughness, "rough", false),
    };
    this.cache.set(key, triple);
    return triple;
  }

  dispose(): void {
    for (const t of this.cache.values()) {
      t.albedo.dispose();
      t.normal.dispose();
      t.roughness.dispose();
    }
    this.cache.clear();
    this.pool.dispose();
  }
}
