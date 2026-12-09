import { dispatchTextureBuild, type WorkerRequest, type WorkerResponse } from "./TextureDispatch";

self.onmessage = (ev: MessageEvent<WorkerRequest>) => {
  const { reqId, id, size, seed } = ev.data;
  const res = dispatchTextureBuild(id, size, seed);
  const msg: WorkerResponse = {
    reqId,
    id,
    size: res.size,
    albedo: res.albedo.buffer as ArrayBuffer,
    normal: res.normal.buffer as ArrayBuffer,
    roughness: res.roughness.buffer as ArrayBuffer,
  };
  (self as unknown as { postMessage: (m: unknown, t: Transferable[]) => void }).postMessage(msg, [
    msg.albedo,
    msg.normal,
    msg.roughness,
  ]);
};
