export class LoadingScreen {
  readonly el: HTMLDivElement;
  private statusEl: HTMLDivElement;
  private fillEl: HTMLDivElement;
  private tipEl: HTMLDivElement;

  private readonly tips = [
    "Un double-pic irrégulier sur l'oscilloscope EMF signale un Piège de L'Écho : ne le purgez pas !",
    "Activer une pompe de vidange assèche le bassin et affaiblit fortement Le Sillage.",
    "La Colonne Nulle se fige dès que vous la fixez sous une source lumineuse active.",
    "Dans un bassin profond, accroupissez-vous pour plonger en apnée et briser la ligne de vue.",
    "Maintenez R pendant 0,5 seconde pour relancer instantanément votre tentative speedrun.",
  ];

  constructor(parent: HTMLElement) {
    this.el = document.createElement("div");
    this.el.className = "loading-screen hidden";
    this.el.innerHTML = `
      <div class="loading-box">
        <div class="loading-brand">STILLWATER</div>
        <div class="loading-status">Génération procédurale de la Strate...</div>
        <div class="loading-bar"><div class="loading-bar-fill"></div></div>
        <div class="loading-tip"></div>
      </div>
    `;
    parent.appendChild(this.el);
    this.statusEl = this.el.querySelector(".loading-status")!;
    this.fillEl = this.el.querySelector(".loading-bar-fill")!;
    this.tipEl = this.el.querySelector(".loading-tip")!;
  }

  show(status: string, pct: number): void {
    if (this.el.classList.contains("hidden")) {
      this.tipEl.textContent = `CONSEIL : ${this.tips[Math.floor(Math.random() * this.tips.length)]!}`;
    }
    this.el.classList.remove("hidden");
    this.statusEl.textContent = status;
    this.fillEl.style.width = `${Math.round(Math.max(0, Math.min(100, pct)))}%`;
  }

  hide(): void {
    this.el.classList.add("hidden");
  }
}
