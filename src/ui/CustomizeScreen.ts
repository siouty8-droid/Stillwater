import type { AchievementsStore } from "../run/Achievements";
import { COSMETICS, type CosmeticsStore } from "../run/Cosmetics";
import type { ProgressionStore } from "../run/Progression";
import { escHtml } from "./dom";

export class CustomizeScreen {
  readonly el: HTMLDivElement;

  constructor(
    parent: HTMLElement,
    private readonly cosmetics: CosmeticsStore,
    private readonly progression: ProgressionStore,
    private readonly achievements: AchievementsStore,
  ) {
    this.el = document.createElement("div");
    this.el.className = "modal-backdrop hidden";
    parent.appendChild(this.el);
  }

  show(): void {
    this.el.classList.remove("hidden");
    const lvl = this.progression.level;

    const renderGroup = (slot: "filter" | "hudColor" | "charm", title: string) => {
      const items = COSMETICS.filter((c) => c.slot === slot);
      return `
        <div class="section-label">${title}</div>
        <div class="cos-grid">
          ${items
            .map((it) => {
              const ok = this.cosmetics.isUnlocked(it, lvl, this.achievements.unlocked);
              const eq = this.cosmetics.equipped[slot] === it.id;
              return `
                <button class="cos-card ${eq ? "equipped" : ""} ${ok ? "" : "locked"}" data-cos="${it.id}" ${ok ? "" : "disabled"}>
                  <div class="cos-name">${escHtml(it.name)}</div>
                  <div class="cos-desc">${escHtml(it.description)}</div>
                  <div class="cos-tag">${eq ? "ÉQUIPÉ" : ok ? "Équiper" : it.unlockBadge ? "Badge Secret requis" : `Niveau ${it.unlockLevel}`}</div>
                </button>
              `;
            })
            .join("")}
        </div>
      `;
    };

    this.el.innerHTML = `
      <div class="panel-card wide-card">
        <div class="panel-header">
          <div>
            <h2>PERSONNALISATION CAMÉSCOPE</h2>
            <p class="muted">Niveau ${lvl} — Débloquez filtres VHS, couleurs HUD et charmes.</p>
          </div>
          <button class="btn" data-act="close">FERMER</button>
        </div>
        ${renderGroup("filter", "FILTRES VIDÉO VHS")}
        ${renderGroup("hudColor", "COULEUR DE L'OSCILLOSCOPE & HUD")}
        ${renderGroup("charm", "CHARME DU VISEUR")}
      </div>
    `;

    this.el.querySelectorAll<HTMLButtonElement>("[data-cos]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const it = COSMETICS.find((c) => c.id === btn.dataset.cos);
        if (it) {
          this.cosmetics.equip(it);
          this.show();
        }
      });
    });
    this.el.querySelector('[data-act="close"]')?.addEventListener("click", () => this.hide());
  }

  hide(): void {
    this.el.classList.add("hidden");
  }
}
