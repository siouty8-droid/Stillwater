import type { GameplayContext } from "./Context";

/**
 * Micro-événements d'atmosphère subtils (clapotis lointains, grésillement néon) sans jamais
 * interrompre ni pénaliser injustement le joueur.
 */
export class ScareEvents {
  private cooldown = 26;

  constructor(private readonly ctx: GameplayContext) {}

  update(dt: number): void {
    this.cooldown -= dt;
    if (this.cooldown > 0) return;
    this.cooldown = this.ctx.rng.range(24, 48);

    const roll = this.ctx.rng.next();
    if (roll < 0.5) {
      this.ctx.sound.sfx.playSplash(0.45);
    } else if (roll < 0.85) {
      this.ctx.sound.sfx.playDoor(false);
    } else {
      this.ctx.postFx.distortion = Math.max(this.ctx.postFx.distortion, 0.25);
    }
  }
}
