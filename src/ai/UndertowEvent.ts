import { CONFIG } from "../config";
import type { Gameplay } from "../gameplay/Gameplay";

/**
 * LA DÉFERLANTE (The Undertow) — Événement Hydraulique périodique (Strate III ou Modificateur Crue) :
 * Toutes les ~90s, sirène de 6s de préavis puis montée brutale des eaux (+1.4m) pendant 25s.
 */
export class UndertowEvent {
  private enabled: boolean;
  private phase: "calm" | "warning" | "surge" = "calm";
  private timer: number = CONFIG.gameplay.undertowInterval * 0.65;

  constructor(private readonly gameplay: Gameplay) {
    this.enabled = gameplay.ctx.stratum === "reservoir" || gameplay.ctx.modifiers.flood;
  }

  get statusText(): string | null {
    if (!this.enabled) return null;
    if (this.phase === "warning") return `⚠ DÉFERLANTE DANS ${Math.ceil(this.timer)}s — MONTEZ EN HAUTEUR !`;
    if (this.phase === "surge") return `🌊 CRUE EN COURS (${Math.ceil(this.timer)}s)`;
    return null;
  }

  update(dt: number): void {
    if (!this.enabled) return;
    this.timer -= dt;

    if (this.phase === "calm" && this.timer <= 0) {
      this.phase = "warning";
      this.timer = CONFIG.gameplay.undertowWarning;
      this.gameplay.ctx.events.emit("undertow:warning", { remaining: this.timer });
      this.gameplay.ctx.events.emit("hud:toast", {
        text: "SIRÈNE HYDRAULIQUE — LA DÉFERLANTE ARRIVE DANS 6 SECONDES !",
        tone: "danger",
      });
    } else if (this.phase === "warning" && this.timer <= 0) {
      this.phase = "surge";
      this.timer = CONFIG.gameplay.undertowDuration;
      this.gameplay.water.setSurgeOffset(CONFIG.gameplay.undertowRise);
      this.gameplay.ctx.events.emit("undertow:surge", { active: true });
      this.gameplay.ctx.sound.sfx.playSplash(1.4);
    } else if (this.phase === "surge" && this.timer <= 0) {
      this.phase = "calm";
      this.timer = CONFIG.gameplay.undertowInterval;
      this.gameplay.water.setSurgeOffset(0);
      this.gameplay.ctx.events.emit("undertow:surge", { active: false });
      this.gameplay.ctx.events.emit("hud:toast", { text: "Décrue en cours — niveau d'eau stabilisé.", tone: "info" });
    }
  }
}
