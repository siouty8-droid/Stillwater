import { BADGES, type AchievementsStore } from "../run/Achievements";
import { ENDING_ORDER, ENDINGS, type EndingsTracker } from "../run/Endings";
import type { ProgressionStore } from "../run/Progression";
import { renderBadgeIconSvg } from "./BadgeIcons";
import { escHtml } from "./dom";

export class ProgressionScreen {
  readonly el: HTMLDivElement;

  constructor(
    parent: HTMLElement,
    private readonly progression: ProgressionStore,
    private readonly achievements: AchievementsStore,
    private readonly endings: EndingsTracker,
  ) {
    this.el = document.createElement("div");
    this.el.className = "modal-backdrop hidden";
    parent.appendChild(this.el);
  }

  show(): void {
    this.el.classList.remove("hidden");
    const lvl = this.progression.level;
    const pct = Math.round(this.progression.levelProgress01 * 100);

    const endingsHtml = ENDING_ORDER.map((id) => {
      const m = ENDINGS[id];
      const ok = this.endings.has(id);
      return `
        <div class="ending-chip ${ok ? "unlocked" : ""}" style="border-color:${ok ? m.accentHex : "rgba(255,255,255,0.12)"}">
          <div class="ending-chip-title">${escHtml(m.title)}</div>
          <div class="ending-chip-sub">${ok ? escHtml(m.subtitle) : escHtml(m.conditionSummary)}</div>
        </div>
      `;
    }).join("");

    const badgesHtml = BADGES.map((b) => {
      const owned = this.achievements.has(b.id);
      const hiddenSecret = b.rarity === "secret" && !owned;
      return `
        <div class="badge-tile rarity-${b.rarity} ${owned ? "owned" : "locked"}">
          <div class="badge-tile-icon">${renderBadgeIconSvg(b.icon, b.rarity, owned)}</div>
          <div class="badge-tile-info">
            <div class="badge-tile-title">${hiddenSecret ? "???" : escHtml(b.title)}</div>
            <div class="badge-tile-desc">${hiddenSecret ? "Badge secret — Explorez les mystères de STILLWATER." : escHtml(b.description)}</div>
            <div class="badge-tile-meta">
              <span class="badge-rarity-pill rarity-${b.rarity}">${b.rarity.toUpperCase()}</span>
              <span>+${b.xp} XP</span>
            </div>
          </div>
        </div>
      `;
    }).join("");

    this.el.innerHTML = `
      <div class="panel-card wide-card">
        <div class="panel-header">
          <div>
            <h2>PROGRESSION & GALERIE DE BADGES</h2>
            <p class="muted">Niveau ${lvl} · ${this.progression.data.xp} XP · ${this.achievements.count} / ${this.achievements.total} Badges débloqués</p>
          </div>
          <button class="btn" data-act="close">FERMER</button>
        </div>

        <div class="xp-bar-wrap">
          <div class="xp-bar-fill" style="width:${pct}%"></div>
        </div>

        <div class="section-label">FINS DÉBLOQUÉES (${this.endings.count} / 5)</div>
        <div class="endings-row">${endingsHtml}</div>

        <div class="section-label" style="margin-top:14px;">BADGES (${this.achievements.count} / ${this.achievements.total})</div>
        <div class="badges-grid">${badgesHtml}</div>
      </div>
    `;
    this.el.querySelector('[data-act="close"]')?.addEventListener("click", () => this.hide());
  }

  hide(): void {
    this.el.classList.add("hidden");
  }
}
