export interface PauseCallbacks {
  onResume: () => void;
  onRestart: () => void;
  onOptions: () => void;
  onQuit: () => void;
}

export class PauseMenu {
  readonly el: HTMLDivElement;
  visible = false;

  constructor(parent: HTMLElement, cb: PauseCallbacks) {
    this.el = document.createElement("div");
    this.el.className = "modal-backdrop hidden";
    this.el.innerHTML = `
      <div class="panel-card pause-card">
        <h2>PAUSE — AUDIT INTERROMPU</h2>
        <div class="btn-col">
          <button class="btn primary" data-act="resume">REPRENDRE</button>
          <button class="btn" data-act="restart">RELANCER CETTE SEED</button>
          <button class="btn" data-act="options">OPTIONS & CONTRÔLES</button>
          <button class="btn danger" data-act="quit">RETOUR AU MENU PRINCIPAL</button>
        </div>
      </div>
    `;
    parent.appendChild(this.el);

    this.el.querySelector('[data-act="resume"]')?.addEventListener("click", cb.onResume);
    this.el.querySelector('[data-act="restart"]')?.addEventListener("click", cb.onRestart);
    this.el.querySelector('[data-act="options"]')?.addEventListener("click", cb.onOptions);
    this.el.querySelector('[data-act="quit"]')?.addEventListener("click", cb.onQuit);
  }

  show(): void {
    this.visible = true;
    this.el.classList.remove("hidden");
  }

  hide(): void {
    this.visible = false;
    this.el.classList.add("hidden");
  }
}
