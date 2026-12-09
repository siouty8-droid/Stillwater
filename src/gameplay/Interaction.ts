import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CONFIG } from "../config";
import { CollisionMask } from "../physics/Collider";
import type { CollisionWorld } from "../physics/CollisionWorld";

export interface Interactable {
  id: string;
  position: Vector3;
  radius: number;
  getPrompt: () => string | null;
  onInteract: () => void;
  /** Optionnel : interaction maintenue (ex: recharge borne). */
  onHold?: (dt: number) => void;
  /** ID de collider propre à ignorer lors du test d'occultation (ex: porte). */
  ignoreColliderId?: string;
  enabled: boolean;
}

/**
 * Sélectionne l'objet interactif le plus aligné dans le cône de visée du joueur,
 * sans jamais être auto-occulté par les colliders de portes ou murs d'appui.
 */
export class InteractionSystem {
  readonly items: Interactable[] = [];
  focused: Interactable | null = null;
  focusedPrompt: string | null = null;

  register(item: Interactable): Interactable {
    this.items.push(item);
    return item;
  }

  clear(): void {
    this.items.length = 0;
    this.focused = null;
    this.focusedPrompt = null;
  }

  update(eyePos: Vector3, lookDir: Vector3, collision: CollisionWorld): void {
    let best: Interactable | null = null;
    let bestPrompt: string | null = null;
    let bestScore = -1;

    for (const it of this.items) {
      if (!it.enabled) continue;
      const prompt = it.getPrompt();
      if (!prompt) continue;
      const to = it.position.subtract(eyePos);
      const dist = to.length();
      const maxD = Math.max(CONFIG.camcorder.interactRange, it.radius);
      if (dist > maxD || dist < 0.05) continue;
      const dot = Vector3.Dot(to.scale(1 / dist), lookDir);
      if (dot < 0.68) continue;
      // Tester l'occultation uniquement contre WORLD (les murs) avec tolérance 0.42m
      if (!collision.hasLineOfSight(eyePos, it.position, CollisionMask.WORLD, 0.42, it.ignoreColliderId)) continue;
      const score = dot * 2 - dist / maxD;
      if (score > bestScore) {
        bestScore = score;
        best = it;
        bestPrompt = prompt;
      }
    }

    this.focused = best;
    this.focusedPrompt = bestPrompt;
  }
}
