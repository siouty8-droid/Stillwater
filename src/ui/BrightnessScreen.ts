import type { Settings } from "../core/Settings";

export class BrightnessScreen {
  readonly el: HTMLDivElement;

  constructor(parent: HTMLElement, private readonly settings: Settings) {
    this.el = document.createElement("div");
    this.el.className = "modal-backdrop hidden";
    parent.appendChild(this.el);
  }

  show(onDone: () => void): void {
    this.el.classList.remove("hidden");
    this.el.innerHTML = `
      <div class="panel-card bright-card">
        <h2>CALIBRATION DE LUMINOSITÉ</h2>
        <p class="muted">Ajustez le curseur jusqu'à ce que le symbole central soit tout juste visible.</p>
        <div class="bright-preview">
          <div class="bright-swatch" style="opacity:${Math.min(1, Math.max(0.08, (this.settings.data.brightness - 0.5) * 0.7))}">STILLWATER</div>
        </div>
        <div class="slider-row">
          <span>Luminosité</span>
          <input type="range" min="0.7" max="1.5" step="0.05" value="${this.settings.data.brightness}" id="cal-bright"/>
          <b id="cal-val">${Math.round(this.settings.data.brightness * 100)}%</b>
        </div>
        <div class="btn-row">
          <button class="btn primary" id="cal-ok">CONFIRMER</button>
        </div>
      </div>
    `;
    const slider = this.el.querySelector<HTMLInputElement>("#cal-bright")!;
    const val = this.el.querySelector<HTMLElement>("#cal-val")!;
    const swatch = this.el.querySelector<HTMLElement>(".bright-swatch")!;
    slider.addEventListener("input", () => {
      const v = Number(slider.value);
      val.textContent = `${Math.round(v * 100)}%`;
      swatch.style.opacity = String(Math.min(1, Math.max(0.08, (v - 0.5) * 0.7)));
      this.settings.update({ brightness: v });
    });
    this.el.querySelector("#cal-ok")?.addEventListener("click", () => {
      this.settings.update({ brightnessCalibrated: true });
      this.el.classList.add("hidden");
      onDone();
    });
  }
}
