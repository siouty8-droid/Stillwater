import type { RunHistory } from "../run/History";
import type { RecordsStore } from "../run/Records";
import { RunTimer } from "../run/RunTimer";
import type { SeedBoard } from "../run/SeedBoard";
import { STRATA } from "../world/maps";
import { escHtml } from "./dom";

export class RecordsMenu {
  readonly el: HTMLDivElement;

  constructor(
    parent: HTMLElement,
    private readonly records: RecordsStore,
    private readonly seedBoard: SeedBoard,
    private readonly history: RunHistory,
  ) {
    this.el = document.createElement("div");
    this.el.className = "modal-backdrop hidden";
    parent.appendChild(this.el);
  }

  show(): void {
    this.el.classList.remove("hidden");
    const pbs = this.records.all();
    const pbHtml =
      pbs.length === 0
        ? `<p class="muted">Aucun record personnel enregistré pour le moment.</p>`
        : pbs
            .map(
              ({ key, pb }) => `
              <div class="rec-row">
                <span>${escHtml(key.toUpperCase())} · Seed ${escHtml(pb.seed)}</span>
                <b>${RunTimer.formatPrecise(pb.timeSec)} <span class="rank-mini">${pb.rank}</span></b>
              </div>
            `,
            )
            .join("");

    const seedHtml =
      this.seedBoard.entries.length === 0
        ? `<p class="muted">Aucun score Seed enregistré.</p>`
        : this.seedBoard.entries
            .slice(0, 12)
            .map(
              (s) => `
              <div class="rec-row">
                <span><b>${escHtml(s.seed)}</b> · ${escHtml(STRATA[s.stratum].roman)} · ${escHtml(s.difficulty)}</span>
                <b>${RunTimer.formatPrecise(s.timeSec)} <span class="rank-mini">${s.rank}</span></b>
              </div>
            `,
            )
            .join("");

    const histHtml =
      this.history.entries.length === 0
        ? `<p class="muted">Aucune tentative récente.</p>`
        : this.history.entries
            .slice(0, 10)
            .map(
              (h) => `
              <div class="rec-row">
                <span>${h.won ? "✓" : "✕"} ${escHtml(STRATA[h.stratum].roman)} (${escHtml(h.seed)})</span>
                <span>${RunTimer.formatPrecise(h.timeSec)} · <b>${h.rank}</b></span>
              </div>
            `,
            )
            .join("");

    this.el.innerHTML = `
      <div class="panel-card wide-card">
        <div class="panel-header">
          <h2>RECORDS SPEEDRUN & CLASSEMENT SEEDS</h2>
          <button class="btn" data-act="close">FERMER</button>
        </div>
        <div class="records-cols">
          <div><h3>Meilleurs Temps (PB)</h3>${pbHtml}</div>
          <div><h3>Classement par Seed</h3>${seedHtml}</div>
          <div><h3>Historique Récent</h3>${histHtml}</div>
        </div>
      </div>
    `;
    this.el.querySelector('[data-act="close"]')?.addEventListener("click", () => this.hide());
  }

  hide(): void {
    this.el.classList.add("hidden");
  }
}
