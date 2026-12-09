import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CONFIG } from "../config";
import type { Input } from "../core/Input";
import type { Player } from "../player/Player";
import type { CinemaOverlay, VoiceId } from "./CinemaOverlay";

export type V3 = [number, number, number];

export interface CamKey {
  t: number;
  pos: V3;
  look: V3;
  fov?: number;
}

export interface Shot {
  dur: number;
  keys: CamKey[];
  lines?: Array<[number, VoiceId, string, number?]>;
  events?: Array<[number, () => void]>;
  update?: (t: number, dt: number) => void;
  walkBob?: number;
  lightOn?: boolean;
  stamp?: string;
}

export interface Script {
  shots: Shot[];
  finalize: () => void;
  fadeIn?: number;
  fadeOut?: number;
  fadeColor?: string;
}

const DEG = Math.PI / 180;

function catmullRom(p0: number, p1: number, p2: number, p3: number, u: number): number {
  const u2 = u * u;
  const u3 = u2 * u;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * u +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * u3)
  );
}

/**
 * Réalisateur de cinématiques courtes (10-15s) avec interpolation Catmull-Rom,
 * FOV dynamique, balancement de marche, répliques, événements synchronisés et skip maintenu.
 */
export class Director {
  active = false;
  private script: Script | null = null;
  private t = 0;
  private total = 0;
  private shotStarts: number[] = [];
  private firedLines = new Set<string>();
  private firedEvents = new Set<string>();
  private skipHeld = 0;
  private onDone: (() => void) | null = null;
  private shakeAmp = 0;
  private baseFov = 82 * DEG;
  private subtitlesEnabled = true;

  constructor(
    private readonly overlay: CinemaOverlay,
    private readonly player: Player,
  ) {}

  play(script: Script, onDone: () => void, skipKeyLabel: string, subtitles = true): void {
    this.script = script;
    this.onDone = onDone;
    this.subtitlesEnabled = subtitles;
    this.t = 0;
    this.total = script.shots.reduce((acc, s) => acc + s.dur, 0);
    this.shotStarts = [];
    let acc = 0;
    for (const s of script.shots) {
      this.shotStarts.push(acc);
      acc += s.dur;
    }
    this.firedLines.clear();
    this.firedEvents.clear();
    this.skipHeld = 0;
    this.shakeAmp = 0;
    this.active = true;
    this.baseFov = this.player.rig.camera.fov;
    this.player.rig.overridden = true;
    this.player.controlEnabled = false;
    this.overlay.reset(skipKeyLabel);
  }

  shake(amp: number): void {
    this.shakeAmp = Math.max(this.shakeAmp, amp);
  }

  update(dt: number, input: Input, rawDt = dt): void {
    const sc = this.script;
    if (!this.active || !sc) return;

    this.overlay.update(dt);

    if (input.isDown("skip")) {
      this.skipHeld += Math.min(0.25, rawDt);
      this.overlay.setSkipProgress(this.skipHeld / CONFIG.input.skipHold);
      if (this.skipHeld >= CONFIG.input.skipHold) {
        this.finish();
        return;
      }
    } else if (this.skipHeld > 0) {
      this.skipHeld = 0;
      this.overlay.setSkipProgress(0);
    }

    this.t += dt;
    if (this.t >= this.total) {
      this.finish();
      return;
    }

    let idx = this.shotStarts.length - 1;
    while (idx > 0 && this.shotStarts[idx]! > this.t) idx--;
    const shot = sc.shots[idx]!;
    const localT = this.t - this.shotStarts[idx]!;

    if (shot.stamp !== undefined) {
      this.overlay.setStamp(shot.stamp);
    }

    // Déclencher lignes et événements
    sc.shots.forEach((s, si) => {
      const start = this.shotStarts[si]!;
      if (start > this.t) return;
      s.lines?.forEach(([at, voice, text, hold], li) => {
        const key = `${si}:${li}`;
        if (!this.firedLines.has(key) && this.t >= start + at) {
          this.firedLines.add(key);
          this.overlay.showLine(voice, text, hold ?? 3.0, this.subtitlesEnabled);
        }
      });
      s.events?.forEach(([at, fn], ei) => {
        const key = `${si}:${ei}`;
        if (!this.firedEvents.has(key) && this.t >= start + at) {
          this.firedEvents.add(key);
          fn();
        }
      });
    });

    shot.update?.(localT, dt);
    if (shot.lightOn !== undefined) {
      this.player.camcorder.lightOn = shot.lightOn;
    }

    // Interpolation caméra Catmull-Rom
    const keys = shot.keys;
    if (keys.length > 0) {
      let k = 0;
      while (k + 1 < keys.length && keys[k + 1]!.t <= localT) k++;
      const k0 = keys[Math.max(0, k - 1)]!;
      const k1 = keys[k]!;
      const k2 = keys[Math.min(keys.length - 1, k + 1)]!;
      const k3 = keys[Math.min(keys.length - 1, k + 2)]!;
      const span = Math.max(1e-4, k2.t - k1.t);
      const u = Math.max(0, Math.min(1, (localT - k1.t) / span));

      const px = catmullRom(k0.pos[0], k1.pos[0], k2.pos[0], k3.pos[0], u);
      const py = catmullRom(k0.pos[1], k1.pos[1], k2.pos[1], k3.pos[1], u);
      const pz = catmullRom(k0.pos[2], k1.pos[2], k2.pos[2], k3.pos[2], u);

      const lx = catmullRom(k0.look[0], k1.look[0], k2.look[0], k3.look[0], u);
      const ly = catmullRom(k0.look[1], k1.look[1], k2.look[1], k3.look[1], u);
      const lz = catmullRom(k0.look[2], k1.look[2], k2.look[2], k3.look[2], u);

      const bob = shot.walkBob ? Math.sin(localT * 7.5) * shot.walkBob : 0;
      const sx = this.shakeAmp > 0 ? (Math.random() - 0.5) * this.shakeAmp : 0;
      const sy = this.shakeAmp > 0 ? (Math.random() - 0.5) * this.shakeAmp : 0;
      this.shakeAmp = Math.max(0, this.shakeAmp - dt * 1.4);

      this.player.rig.camera.position.set(px + sx, py + bob + sy, pz);
      this.player.rig.camera.setTarget(new Vector3(lx, ly, lz));

      const fovA = (k1.fov ?? 78) * DEG;
      const fovB = (k2.fov ?? 78) * DEG;
      this.player.rig.camera.fov = fovA + (fovB - fovA) * u;
    }

    // Fondus d'entrée et de sortie
    const fadeIn = sc.fadeIn ?? 0.9;
    const fadeOut = sc.fadeOut ?? 0.8;
    const fadeColor = sc.fadeColor ?? "#000000";
    let alpha = 0;
    if (this.t < fadeIn) alpha = 1 - this.t / Math.max(0.01, fadeIn);
    else if (this.t > this.total - fadeOut) alpha = (this.t - (this.total - fadeOut)) / Math.max(0.01, fadeOut);
    this.overlay.setFade(alpha, fadeColor);
  }

  finish(): void {
    if (!this.active) return;
    const sc = this.script;
    const done = this.onDone;
    this.active = false;
    this.script = null;
    this.onDone = null;
    this.player.rig.overridden = false;
    this.player.rig.camera.fov = this.baseFov;
    this.overlay.hide();
    sc?.finalize();
    done?.();
  }
}
