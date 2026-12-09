import { DIFFICULTIES, type DifficultyId, type StratumId } from "../config";
import type { MapChoice } from "../core/MapChoice";
import { isDreamSeed, randomSeedCode } from "../core/Rng";
import type { AchievementsStore } from "../run/Achievements";
import type { EndingsTracker } from "../run/Endings";
import { isStratumUnlocked, stratumUnlockHint } from "../run/MapUnlock";
import { MODIFIERS } from "../run/Modifiers";
import type { ProgressionStore } from "../run/Progression";
import { STRATA, STRATUM_ORDER } from "../world/maps";
import { escHtml } from "./dom";

export interface MainMenuCallbacks {
  onStartRun: () => void;
  onOpenProgression: () => void;
  onOpenCodex: () => void;
  onOpenRecords: () => void;
  onOpenCustomize: () => void;
  onOpenOptions: () => void;
}

export class MainMenu {
  readonly el: HTMLDivElement;

  constructor(
    parent: HTMLElement,
    private readonly choice: MapChoice,
    private readonly progression: ProgressionStore,
    private readonly achievements: AchievementsStore,
    private readonly endings: EndingsTracker,
    private readonly cb: MainMenuCallbacks,
  ) {
    this.el = document.createElement("div");
    this.el.className = "main-menu hidden";
    parent.appendChild(this.el);
  }

  show(): void {
    this.el.classList.remove("hidden");
    this.render();
  }

  hide(): void {
    this.el.classList.add("hidden");
  }

  render(): void {
    const setup = this.choice.setup;
    const lvl = this.progression.level;

    const strataCards = STRATUM_ORDER.map((id) => {
      const m = STRATA[id];
      const unlocked = isStratumUnlocked(id, lvl, this.endings.count);
      const active = setup.stratum === id;
      return `
        <button class="stratum-card ${active ? "active" : ""} ${unlocked ? "" : "locked"}" data-stratum="${id}" ${unlocked ? "" : "disabled"}>
          <div class="stratum-top">
            <span class="stratum-roman" style="color:${m.accentHex}">STRATE ${m.roman}</span>
            <span class="stratum-lock">${unlocked ? "PRÊT" : "VERROUILLÉ"}</span>
          </div>
          <div class="stratum-name">${escHtml(m.name.split("—")[1]?.trim() ?? m.name)}</div>
          <div class="stratum-desc">${unlocked ? escHtml(m.description) : escHtml(stratumUnlockHint(id))}</div>
          <div class="stratum-ents">Entités : ${escHtml(m.entities.join(" · "))}</div>
        </button>
      `;
    }).join("");

    const diffBtns = (Object.keys(DIFFICULTIES) as DifficultyId[])
      .map((id) => {
        const d = DIFFICULTIES[id];
        return `<button class="btn small ${setup.difficulty === id ? "primary" : ""}" data-diff="${id}">${escHtml(d.label)} (${d.anomalies})</button>`;
      })
      .join("");

    const modBtns = MODIFIERS.map((m) => {
      const on = setup.modifiers.includes(m.id);
      return `
        <button class="mod-pill ${on ? "on" : ""}" data-mod="${m.id}" title="${escHtml(m.description)}">
          ${escHtml(m.name)} <span>+${Math.round(m.xpBonus * 100)}%</span>
        </button>
      `;
    }).join("");

    const dreamNote = isDreamSeed(setup.seed) ? `<span class="dream-tag">✨ VARIANTE ONIRIQUE LEVEL37</span>` : "";

    this.el.innerHTML = `
      <div class="menu-shell">
        <header class="menu-header">
          <div>
            <div class="menu-logo">STILLWATER</div>
            <div class="menu-tagline">Horreur Liminale · Audit d'Anomalies · Speedrun Procédural</div>
          </div>
          <div class="menu-profile">
            <span class="pill">NIV. ${lvl}</span>
            <span class="pill">BADGES ${this.achievements.count}/${this.achievements.total}</span>
            <span class="pill">FINS ${this.endings.count}/5</span>
          </div>
        </header>

        <div class="menu-body">
          <div class="menu-panel">
            <div class="section-label">1. CHOISIR LA STRATE</div>
            <div class="strata-grid">${strataCards}</div>

            <div class="section-label" style="margin-top:14px;">2. DIFFICULTÉ & SEED</div>
            <div class="menu-row">
              <div class="btn-row">${diffBtns}</div>
              <div class="seed-box">
                <button class="btn small ${!setup.setSeedMode ? "primary" : ""}" data-seedmode="random">Random Seed</button>
                <button class="btn small ${setup.setSeedMode ? "primary" : ""}" data-seedmode="set">Set Seed</button>
                <input type="text" class="seed-input" value="${escHtml(setup.seed)}" maxlength="16" placeholder="SW-XXXXXX ou LEVEL37"/>
                <button class="btn small" data-act="reroll" title="Nouvelle Seed">🎲</button>
              </div>
            </div>
            ${dreamNote}

            <div class="section-label" style="margin-top:14px;">3. MODIFICATEURS DE RUN</div>
            <div class="mods-row">${modBtns}</div>

            <div class="menu-launch-row">
              <button class="btn primary big" data-act="start">DESCENDRE DANS LA STRATE</button>
            </div>
          </div>

          <nav class="menu-side">
            <button class="btn side-btn" data-nav="progression">🏆 Badges & Progression (${this.achievements.count}/${this.achievements.total})</button>
            <button class="btn side-btn" data-nav="codex">📖 Codex des Anomalies</button>
            <button class="btn side-btn" data-nav="records">⏱ Records & Classement Seeds</button>
            <button class="btn side-btn" data-nav="customize">🎥 Caméscope & Cosmétiques</button>
            <button class="btn side-btn" data-nav="options">⚙ Options & Contrôles</button>
          </nav>
        </div>
      </div>
    `;

    this.el.querySelectorAll<HTMLButtonElement>("[data-stratum]").forEach((b) => {
      b.addEventListener("click", () => {
        this.choice.update({ stratum: b.dataset.stratum as StratumId });
        this.render();
      });
    });

    this.el.querySelectorAll<HTMLButtonElement>("[data-diff]").forEach((b) => {
      b.addEventListener("click", () => {
        this.choice.update({ difficulty: b.dataset.diff as DifficultyId });
        this.render();
      });
    });

    this.el.querySelectorAll<HTMLButtonElement>("[data-seedmode]").forEach((b) => {
      b.addEventListener("click", () => {
        this.choice.update({ setSeedMode: b.dataset.seedmode === "set" });
        this.render();
      });
    });

    const seedInp = this.el.querySelector<HTMLInputElement>(".seed-input");
    seedInp?.addEventListener("change", () => {
      this.choice.update({ seed: seedInp.value.trim().toUpperCase() || randomSeedCode(), setSeedMode: true });
      this.render();
    });

    this.el.querySelector('[data-act="reroll"]')?.addEventListener("click", () => {
      this.choice.update({ seed: randomSeedCode() });
      this.render();
    });

    this.el.querySelectorAll<HTMLButtonElement>("[data-mod]").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.dataset.mod!;
        const cur = new Set(this.choice.setup.modifiers);
        if (cur.has(id)) cur.delete(id);
        else cur.add(id);
        this.choice.update({ modifiers: Array.from(cur) });
        this.render();
      });
    });

    this.el.querySelector('[data-act="start"]')?.addEventListener("click", this.cb.onStartRun);
    this.el.querySelector('[data-nav="progression"]')?.addEventListener("click", this.cb.onOpenProgression);
    this.el.querySelector('[data-nav="codex"]')?.addEventListener("click", this.cb.onOpenCodex);
    this.el.querySelector('[data-nav="records"]')?.addEventListener("click", this.cb.onOpenRecords);
    this.el.querySelector('[data-nav="customize"]')?.addEventListener("click", this.cb.onOpenCustomize);
    this.el.querySelector('[data-nav="options"]')?.addEventListener("click", this.cb.onOpenOptions);
  }
}
