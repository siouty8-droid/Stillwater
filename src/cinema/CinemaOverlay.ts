import type { SoundDirector } from "../audio/SoundDirector";

export type VoiceId = "system" | "inspector" | "architect" | "radio";

const VOICE_STYLE: Record<VoiceId, { label: string; color: string; pitch: number }> = {
  system: { label: "SYSTÈME STILLWATER", color: "#4ff2e4", pitch: 520 },
  inspector: { label: "INSPECTEUR", color: "#e8f6ff", pitch: 310 },
  architect: { label: "L'ARCHITECTE", color: "#c294ff", pitch: 240 },
  radio: { label: "RADIO 104.7", color: "#ffbe55", pitch: 680 },
};

export class CinemaOverlay {
  readonly el: HTMLDivElement;
  private fadeEl: HTMLDivElement;
  private subEl: HTMLDivElement;
  private speakerEl: HTMLDivElement;
  private lineEl: HTMLDivElement;
  private stampEl: HTMLDivElement;
  private skipFillEl: HTMLDivElement;
  private skipLabelEl: HTMLSpanElement;
  private lineTimer = 0;

  constructor(parent: HTMLElement, private readonly sound: SoundDirector) {
    this.el = document.createElement("div");
    this.el.className = "cinema-overlay hidden";
    this.el.innerHTML = `
      <div class="cinema-bar top"></div>
      <div class="cinema-bar bottom"></div>
      <div class="cinema-fade"></div>
      <div class="cinema-stamp"></div>
      <div class="cinema-sub hidden">
        <div class="cinema-speaker"></div>
        <div class="cinema-line"></div>
      </div>
      <div class="cinema-skip">
        <span class="cinema-skip-label">Maintenir ESPACE pour passer</span>
        <div class="cinema-skip-bar"><div class="cinema-skip-fill"></div></div>
      </div>
    `;
    parent.appendChild(this.el);

    this.fadeEl = this.el.querySelector(".cinema-fade")!;
    this.subEl = this.el.querySelector(".cinema-sub")!;
    this.speakerEl = this.el.querySelector(".cinema-speaker")!;
    this.lineEl = this.el.querySelector(".cinema-line")!;
    this.stampEl = this.el.querySelector(".cinema-stamp")!;
    this.skipFillEl = this.el.querySelector(".cinema-skip-fill")!;
    this.skipLabelEl = this.el.querySelector(".cinema-skip-label")!;
  }

  reset(skipKeyLabel: string): void {
    this.el.classList.remove("hidden");
    this.subEl.classList.add("hidden");
    this.stampEl.textContent = "";
    this.skipLabelEl.textContent = `Maintenir ${skipKeyLabel} pour passer`;
    this.setSkipProgress(0);
    this.setFade(1, "#000000");
    this.lineTimer = 0;
  }

  hide(): void {
    this.el.classList.add("hidden");
    this.subEl.classList.add("hidden");
  }

  setFade(alpha: number, color = "#000000"): void {
    this.fadeEl.style.background = color;
    this.fadeEl.style.opacity = String(Math.max(0, Math.min(1, alpha)));
  }

  setStamp(text: string): void {
    this.stampEl.textContent = text;
  }

  setSkipProgress(p01: number): void {
    this.skipFillEl.style.width = `${Math.round(Math.max(0, Math.min(1, p01)) * 100)}%`;
  }

  showLine(voice: VoiceId, text: string, holdSec = 3.2, showSubtitles = true): void {
    const st = VOICE_STYLE[voice];
    this.sound.sfx.playVoiceBlip(st.pitch);
    if (!showSubtitles) return;
    this.speakerEl.textContent = st.label;
    this.speakerEl.style.color = st.color;
    this.lineEl.textContent = text;
    this.subEl.classList.remove("hidden");
    this.lineTimer = holdSec;
  }

  update(dt: number): void {
    if (this.lineTimer > 0) {
      this.lineTimer -= dt;
      if (this.lineTimer <= 0) {
        this.subEl.classList.add("hidden");
      }
    }
  }
}
