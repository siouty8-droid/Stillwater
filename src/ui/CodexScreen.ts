import { ANOMALY_TYPES } from "../gameplay/data/anomalies";
import type { CodexStore } from "../run/Codex";
import { escHtml } from "./dom";

export class CodexScreen {
  readonly el: HTMLDivElement;

  constructor(
    parent: HTMLElement,
    private readonly codex: CodexStore,
  ) {
    this.el = document.createElement("div");
    this.el.className = "modal-backdrop hidden";
    parent.appendChild(this.el);
  }

  show(): void {
    this.el.classList.remove("hidden");
    const cards = ANOMALY_TYPES.map((a) => {
      const seen = this.codex.isDiscovered(a.id);
      const purged = this.codex.isPurged(a.id);
      return `
        <div class="codex-card ${seen ? "seen" : "unknown"} ${a.isTrap ? "trap" : ""}">
          <div class="codex-head">
            <span class="codex-fam">${escHtml(a.familyLabel)}</span>
            <span class="codex-status">${purged ? "✓ PURGÉE" : seen ? "SCANNÉE" : "INCONNUE"}</span>
          </div>
          <div class="codex-title">${seen ? escHtml(a.name) : "Anomalie non répertoriée"}</div>
          <div class="codex-desc">${seen ? escHtml(a.codexDesc) : "Scannez cette anomalie au Caméscope VHS pour l'enregistrer."}</div>
        </div>
      `;
    }).join("");

    this.el.innerHTML = `
      <div class="panel-card wide-card">
        <div class="panel-header">
          <div>
            <h2>CODEX DES ANOMALIES</h2>
            <p class="muted">${this.codex.discoveredCount} / ${this.codex.totalCount} types répertoriés</p>
          </div>
          <button class="btn" data-act="close">FERMER</button>
        </div>
        <div class="codex-grid">${cards}</div>
      </div>
    `;
    this.el.querySelector('[data-act="close"]')?.addEventListener("click", () => this.hide());
  }

  hide(): void {
    this.el.classList.add("hidden");
  }
}
