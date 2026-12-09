import type { RunSummary } from "../run/RunManager";
import { RunTimer } from "../run/RunTimer";
import { STRATA } from "../world/maps";
import { escHtml } from "./dom";
import { renderEpilogueHtml } from "./EpilogueView";

export interface ResultsCallbacks {
  onReplaySameSeed: () => void;
  onNewSeed: () => void;
  onMainMenu: () => void;
}

export class ResultsScreen {
  readonly el: HTMLDivElement;

  constructor(parent: HTMLElement, private readonly cb: ResultsCallbacks) {
    this.el = document.createElement("div");
    this.el.className = "modal-backdrop hidden";
    parent.appendChild(this.el);
  }

  show(summary: RunSummary): void {
    this.el.classList.remove("hidden");
    const stratumName = STRATA[summary.stratum].name;
    const epilogueHtml = summary.won && summary.ending ? renderEpilogueHtml(summary.ending) : "";
    const deathHtml = summary.deathRecap
      ? `
        <div class="death-recap">
          <div class="death-title">ÉCHEC DE L'AUDIT — ${escHtml(summary.deathRecap.killer.toUpperCase())}</div>
          <p>${escHtml(summary.deathRecap.reason)}</p>
          <div class="death-tip"><b>Contre-jeu :</b> ${escHtml(summary.deathRecap.tip)}</div>
        </div>
      `
      : "";

    const splitsHtml = summary.splits
      .map((s) => `<div class="res-split"><span>${escHtml(s.label)}</span><b>${RunTimer.formatPrecise(s.timeSec)}</b></div>`)
      .join("");

    this.el.innerHTML = `
      <div class="panel-card results-card">
        <div class="results-head">
          <div>
            <div class="eyebrow">${escHtml(stratumName)} · SEED ${escHtml(summary.seed)}</div>
            <h2>${summary.won ? "EXTRACTION RÉUSSIE" : "SIGNAL PERDU"}</h2>
          </div>
          <div class="rank-badge rank-${summary.rank}">${summary.rank}</div>
        </div>

        ${epilogueHtml}
        ${deathHtml}

        <div class="results-stats">
          <div class="stat-tile"><span>TEMPS FINAL</span><b>${RunTimer.formatPrecise(summary.timeSec)} ${summary.isNewPb ? '<em class="pb-tag">NEW PB</em>' : ""}</b></div>
          <div class="stat-tile"><span>ANOMALIES</span><b>${summary.purgedCount} / ${summary.totalRequired}</b></div>
          <div class="stat-tile"><span>FAUX POSITIFS</span><b>${summary.falsePositives}</b></div>
          <div class="stat-tile"><span>XP GAGNÉE</span><b class="accent">+${summary.xpEarned} XP</b></div>
        </div>

        ${splitsHtml ? `<div class="res-splits"><h3>Splits de la Run</h3>${splitsHtml}</div>` : ""}

        <div class="btn-row">
          <button class="btn primary" data-act="same">REJOUER CETTE SEED</button>
          <button class="btn" data-act="new">NOUVELLE SEED</button>
          <button class="btn" data-act="menu">MENU PRINCIPAL</button>
        </div>
      </div>
    `;

    this.el.querySelector('[data-act="same"]')?.addEventListener("click", () => {
      this.hide();
      this.cb.onReplaySameSeed();
    });
    this.el.querySelector('[data-act="new"]')?.addEventListener("click", () => {
      this.hide();
      this.cb.onNewSeed();
    });
    this.el.querySelector('[data-act="menu"]')?.addEventListener("click", () => {
      this.hide();
      this.cb.onMainMenu();
    });
  }

  hide(): void {
    this.el.classList.add("hidden");
  }
}
