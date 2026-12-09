import type { Gameplay } from "../gameplay/Gameplay";
import { escHtml } from "./dom";

/**
 * Carnet de Run (touche Tab) :
 * - Plan schématique en direct de la Strate avec position du joueur ;
 * - Suivi de stabilité, conditions des 5 fins, indices du Code du Noyau ;
 * - Transcriptions des 4 Bandes Magnétiques collectées.
 */
export class RunMap {
  readonly el: HTMLDivElement;
  visible = false;

  constructor(parent: HTMLElement) {
    this.el = document.createElement("div");
    this.el.className = "modal-backdrop hidden";
    parent.appendChild(this.el);
  }

  toggle(gameplay: Gameplay): void {
    this.visible = !this.visible;
    this.el.classList.toggle("hidden", !this.visible);
    if (this.visible) this.render(gameplay);
  }

  hide(): void {
    this.visible = false;
    this.el.classList.add("hidden");
  }

  render(gameplay: Gameplay): void {
    const snap = gameplay.journal.buildSnapshot(
      gameplay.anomalies,
      gameplay.scanner,
      gameplay.inventory,
      gameplay.valves,
      gameplay.exits,
    );
    const grid = gameplay.ctx.world.grid;
    const pCell = grid.worldToCell(gameplay.ctx.player.position.x, gameplay.ctx.player.position.z);

    // Plan SVG de la strate
    const cellPx = 14;
    const svgW = grid.width * cellPx;
    const svgH = grid.depth * cellPx;
    let rects = "";
    for (const r of grid.layout.rooms) {
      const fill = r.flooded ? "rgba(44, 178, 194, 0.35)" : "rgba(180, 210, 220, 0.16)";
      rects += `<rect x="${r.x * cellPx}" y="${r.z * cellPx}" width="${r.w * cellPx}" height="${r.h * cellPx}" fill="${fill}" stroke="rgba(79,242,228,0.55)" stroke-width="1"/>`;
    }
    if (pCell) {
      rects += `<circle cx="${(pCell.x + 0.5) * cellPx}" cy="${(pCell.z + 0.5) * cellPx}" r="4.5" fill="#ffd154"/>`;
    }

    const tapesHtml = snap.tapes
      .map(
        (t) => `
        <div class="tape-card ${t.collected ? "owned" : ""}">
          <div class="tape-title">${escHtml(t.title)}</div>
          <div class="tape-text">${escHtml(t.transcript)}</div>
        </div>`,
      )
      .join("");

    this.el.innerHTML = `
      <div class="panel-card journal-card">
        <div class="panel-header">
          <div>
            <h2>CARNET D'AUDIT — ${escHtml(gameplay.ctx.seed)}</h2>
            <p class="muted">Appuyez sur [Tab] pour refermer</p>
          </div>
          <span class="pill">Stabilité ${escHtml(snap.stability)}</span>
        </div>
        <div class="journal-grid">
          <div>
            <h3>Plan de la Strate</h3>
            <svg width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}" class="map-svg">${rects}</svg>
            <div class="journal-stats">
              <div>Faux positifs : <b>${snap.falsePositives}</b></div>
              <div>Piratages L'Écho : <b>${snap.echoHacks}</b></div>
              <div>Clé de Vanne : <b>${snap.hasValveKey ? "Oui" : "Non"}</b> · Vannes : <b>${snap.valvesOpened}/3</b></div>
              <div>Anomalie Hors-Liste #0 : <b>${snap.anomalyZeroPurged ? "Purgée" : "Active"}</b></div>
              <div>Code Noyau (Fin 5) : <b class="accent">${escHtml(snap.codeFormatted)}</b> ${snap.coreResetArmed ? "✓ ARMÉ" : ""}</div>
            </div>
          </div>
          <div>
            <h3>Bandes Magnétiques de l'Architecte</h3>
            <div class="tape-list">${tapesHtml}</div>
          </div>
        </div>
      </div>
    `;
  }
}
