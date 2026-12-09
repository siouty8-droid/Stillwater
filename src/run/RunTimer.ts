export class RunTimer {
  elapsed = 0;
  running = false;
  limitSec = 600;

  reset(limitSec = 600): void {
    this.elapsed = 0;
    this.running = false;
    this.limitSec = limitSec;
  }

  start(): void {
    this.running = true;
  }

  stop(): void {
    this.running = false;
  }

  update(dt: number): boolean {
    if (!this.running) return false;
    this.elapsed += dt;
    return this.elapsed >= this.limitSec;
  }

  get remaining(): number {
    return Math.max(0, this.limitSec - this.elapsed);
  }

  /** Format HUD `m:ss.t` */
  static formatHud(sec: number): string {
    const clamped = Math.max(0, sec);
    const m = Math.floor(clamped / 60);
    const s = Math.floor(clamped % 60);
    const tenths = Math.floor((clamped * 10) % 10);
    return `${m}:${String(s).padStart(2, "0")}.${tenths}`;
  }

  /** Format Résultats `m:ss.cc` */
  static formatPrecise(sec: number): string {
    const clamped = Math.max(0, sec);
    const m = Math.floor(clamped / 60);
    const s = Math.floor(clamped % 60);
    const centis = Math.floor((clamped * 100) % 100);
    return `${m}:${String(s).padStart(2, "0")}.${String(centis).padStart(2, "0")}`;
  }
}
