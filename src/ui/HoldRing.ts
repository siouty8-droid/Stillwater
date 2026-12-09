export class HoldRing {
  readonly el: HTMLDivElement;
  private circle: SVGCircleElement;
  private labelEl: HTMLDivElement;
  private readonly circumference = 2 * Math.PI * 24;

  constructor(parent: HTMLElement) {
    this.el = document.createElement("div");
    this.el.className = "hold-ring hidden";
    this.el.innerHTML = `
      <svg width="64" height="64" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="24" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="4.5"/>
        <circle class="hold-ring-arc" cx="32" cy="32" r="24" fill="none" stroke="#4ff2e4" stroke-width="4.5"
          stroke-linecap="round" transform="rotate(-90 32 32)"
          stroke-dasharray="${this.circumference}" stroke-dashoffset="${this.circumference}"/>
      </svg>
      <div class="hold-ring-label"></div>
    `;
    parent.appendChild(this.el);
    this.circle = this.el.querySelector(".hold-ring-arc")!;
    this.labelEl = this.el.querySelector(".hold-ring-label")!;
  }

  set(progress01: number, label = "", danger = false): void {
    const p = Math.max(0, Math.min(1, progress01));
    if (p <= 0.01) {
      this.el.classList.add("hidden");
      return;
    }
    this.el.classList.remove("hidden");
    this.circle.style.strokeDashoffset = String(this.circumference * (1 - p));
    this.circle.style.stroke = danger ? "#ff5268" : "#4ff2e4";
    this.labelEl.textContent = label;
  }
}
