import type { BuiltEntityModel } from "./EntityModels";

export function animateRipple(model: BuiltEntityModel, t: number, speed: number, stunned: boolean): void {
  const core = model.parts[0];
  if (core) {
    core.scaling.y = 0.85 + Math.sin(t * (stunned ? 16 : 4.2)) * 0.18;
    core.scaling.z = 1.0 + Math.min(0.28, speed * 0.05);
  }
  for (let i = 1; i <= 3; i++) {
    const ring = model.parts[i];
    if (!ring) continue;
    const phase = ((t * 0.9 + i * 0.33) % 1);
    const s = 0.7 + phase * 0.95;
    ring.scaling.set(s, 1, s);
  }
  for (let i = 4; i < model.parts.length; i++) {
    const b = model.parts[i]!;
    b.position.y = 0.25 + ((t * 0.8 + i * 0.27) % 0.9);
  }
}

export function animateEcho(model: BuiltEntityModel, t: number, hunting: boolean, stunned: boolean): void {
  const sphere = model.parts[0];
  const eye = model.parts[1];
  const rate = stunned ? 14 : hunting ? 4.8 : 1.7;
  if (sphere) {
    sphere.rotation.x = t * rate;
    sphere.rotation.y = t * rate * 0.7;
  }
  if (eye) {
    const pulse = 0.9 + Math.sin(t * (hunting ? 12 : 4)) * 0.22;
    eye.scaling.setAll(pulse);
  }
  for (let i = 2; i < model.parts.length; i++) {
    const shard = model.parts[i]!;
    const a = t * (hunting ? 2.4 : 0.85) + (i * Math.PI * 2) / 10;
    const rad = hunting ? 0.95 : 0.72;
    shard.position.x = Math.cos(a) * rad;
    shard.position.z = Math.sin(a) * rad;
    shard.position.y = 1.2 + Math.sin(t * 2.5 + i) * 0.32;
    shard.rotation.y = -a;
  }
}

export function animateColumn(model: BuiltEntityModel, t: number, hunting: boolean, frozen: boolean): void {
  const slit = model.parts[1];
  if (slit) {
    // Fente lumineuse visible seulement en chasse / mouvement actif
    slit.setEnabled(hunting && !frozen);
    slit.scaling.x = 0.8 + Math.sin(t * 9) * 0.3;
  }
}
