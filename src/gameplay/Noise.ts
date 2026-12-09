import type { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { EventBus, NoiseEventPayload } from "../core/Events";

export interface RecordedNoise extends NoiseEventPayload {
  time: number;
}

/**
 * Registre des événements sonores pour l'IA (Le Sillage et L'Écho).
 */
export class NoiseSystem {
  readonly recent: RecordedNoise[] = [];
  private now = 0;
  private unsub: () => void;

  constructor(events: EventBus) {
    this.unsub = events.on("noise:emit", (payload) => {
      this.recent.push({ ...payload, time: this.now });
      if (this.recent.length > 32) this.recent.shift();
    });
  }

  dispose(): void {
    this.unsub();
    this.recent.length = 0;
  }

  update(dt: number): void {
    this.now += dt;
    while (this.recent.length > 0 && this.now - this.recent[0]!.time > 6.5) {
      this.recent.shift();
    }
  }

  loudestNear(pos: Vector3, hearingMul: number, maxAge = 3.5): RecordedNoise | null {
    let best: RecordedNoise | null = null;
    let bestScore = 0;
    for (const n of this.recent) {
      const age = this.now - n.time;
      if (age > maxAge) continue;
      const dist = pos.subtract(n.pos).length();
      const effRadius = n.radius * hearingMul;
      if (dist > effRadius) continue;
      const score = (1 - dist / Math.max(1, effRadius)) * (1 + n.priority * 0.45) * (1 - age / maxAge);
      if (score > bestScore) {
        bestScore = score;
        best = n;
      }
    }
    return best;
  }
}
