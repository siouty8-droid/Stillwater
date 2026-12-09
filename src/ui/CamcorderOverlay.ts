import type { ScannerState } from "../gameplay/AnomalyScanner";

/**
 * Viseur Caméscope VHS / Scanner EMF :
 * - Cadre discret, horodatage `REC ●`, batterie, charme cosmétique ;
 * - Oscilloscope EMF canvas temps réel : onde unique pour une vraie anomalie,
 *   DOUBLE-PIC irrégulier rouge-violet pour les Pièges de L'Écho (désactivé si modificateur Œil Nu).
 */
export class CamcorderOverlay {
  readonly el: HTMLDivElement;
  private recTimeEl: HTMLSpanElement;
  private diagEl: HTMLDivElement;
  private charmEl: HTMLSpanElement;
  private canvas: HTMLCanvasElement;
  private ctx2d: CanvasRenderingContext2D;
  private phase = 0;

  constructor(parent: HTMLElement) {
    this.el = document.createElement("div");
    this.el.className = "camcorder-overlay hidden";
    this.el.innerHTML = `
      <div class="vhs-corner tl"></div>
      <div class="vhs-corner tr"></div>
      <div class="vhs-corner bl"></div>
      <div class="vhs-corner br"></div>
      <div class="vhs-top-bar">
        <span class="vhs-rec"><span class="vhs-dot"></span>REC</span>
        <span class="vhs-mode">SCANNER EMF // VHS-94</span>
        <span class="vhs-time">00:00:00</span>
      </div>
      <div class="vhs-bottom-bar">
        <div class="vhs-scope-wrap">
          <canvas class="vhs-scope" width="210" height="54"></canvas>
          <div class="vhs-diag">SIGNAL NOMINAL</div>
        </div>
        <span class="vhs-charm"></span>
      </div>
    `;
    parent.appendChild(this.el);

    this.recTimeEl = this.el.querySelector(".vhs-time")!;
    this.diagEl = this.el.querySelector(".vhs-diag")!;
    this.charmEl = this.el.querySelector(".vhs-charm")!;
    this.canvas = this.el.querySelector(".vhs-scope")!;
    this.ctx2d = this.canvas.getContext("2d")!;
  }

  setStyle(hudColor: string, charm: string): void {
    this.el.style.setProperty("--vhs-accent", hudColor);
    this.charmEl.textContent = charm;
  }

  update(
    dt: number,
    active: boolean,
    runTimeSec: number,
    scanner: ScannerState,
    nakedEye: boolean,
    jammed: boolean,
  ): void {
    this.el.classList.toggle("hidden", !active);
    if (!active) return;

    this.phase += dt * 7.5;
    const mins = Math.floor(runTimeSec / 60);
    const secs = Math.floor(runTimeSec % 60);
    const fr = Math.floor((runTimeSec * 30) % 30);
    this.recTimeEl.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}:${String(fr).padStart(2, "0")}`;

    if (jammed) {
      this.diagEl.textContent = "/// INTERFÉRENCE VHS — SIGNAL BROUILLÉ ///";
      this.diagEl.className = "vhs-diag danger";
    } else {
      this.diagEl.textContent = scanner.diagnosticText;
      this.diagEl.className = scanner.doublePeak && !nakedEye
        ? "vhs-diag danger"
        : scanner.target
          ? "vhs-diag warn"
          : "vhs-diag";
    }

    // Dessin de l'oscilloscope EMF
    const w = this.canvas.width;
    const h = this.canvas.height;
    const c = this.ctx2d;
    c.clearRect(0, 0, w, h);

    c.strokeStyle = "rgba(255,255,255,0.12)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(0, h * 0.5);
    c.lineTo(w, h * 0.5);
    c.stroke();

    if (nakedEye) {
      c.fillStyle = "rgba(255,190,90,0.75)";
      c.font = "10px monospace";
      c.fillText("EMF DÉSACTIVÉ (ŒIL NU)", 34, 31);
      return;
    }

    const accent = getComputedStyle(this.el).getPropertyValue("--vhs-accent").trim() || "#4ff2e4";
    c.strokeStyle = jammed || scanner.doublePeak ? "#ff5277" : accent;
    c.lineWidth = 2;
    c.beginPath();
    for (let x = 0; x < w; x++) {
      const u = x / w;
      let amp = scanner.emfValue * 18;
      let y = Math.sin(u * 22 + this.phase) * amp * 0.35;
      if (jammed) {
        y = (Math.random() - 0.5) * 42;
      } else if (scanner.doublePeak) {
        // Double-pic caractéristique des pièges de L'Écho !
        const p1 = Math.exp(-Math.pow((u - 0.35) * 14, 2)) * 22;
        const p2 = Math.exp(-Math.pow((u - 0.64) * 16, 2)) * 21;
        y += (Math.sin(this.phase * 4.5 + x * 0.4) > 0 ? 1 : -1) * (p1 + p2) * 0.9;
      } else if (scanner.target) {
        const p = Math.exp(-Math.pow((u - 0.5) * 10, 2)) * 20;
        y += Math.sin(u * 38 + this.phase * 2) * p;
      }
      const py = h * 0.5 + y;
      if (x === 0) c.moveTo(x, py);
      else c.lineTo(x, py);
    }
    c.stroke();
  }
}
