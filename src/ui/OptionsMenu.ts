import { ACTION_LIST, formatKeyCode, type ActionId, type KeyBindings } from "../core/KeyBindings";
import type { Settings } from "../core/Settings";
import { escHtml } from "./dom";

export class OptionsMenu {
  readonly el: HTMLDivElement;
  private tab: "general" | "controls" = "general";
  private listening: { action: ActionId; slot: 0 | 1 } | null = null;
  private onCloseCb: (() => void) | null = null;

  constructor(
    parent: HTMLElement,
    private readonly settings: Settings,
    private readonly bindings: KeyBindings,
  ) {
    this.el = document.createElement("div");
    this.el.className = "modal-backdrop hidden";
    parent.appendChild(this.el);
    window.addEventListener("keydown", this.onCaptureKey, true);
    window.addEventListener("mousedown", this.onCaptureMouse, true);
  }

  show(onClose: () => void): void {
    this.onCloseCb = onClose;
    this.listening = null;
    this.el.classList.remove("hidden");
    this.render();
  }

  hide(): void {
    this.listening = null;
    this.el.classList.add("hidden");
    const cb = this.onCloseCb;
    this.onCloseCb = null;
    cb?.();
  }

  private render(): void {
    const s = this.settings.data;
    const body =
      this.tab === "general"
        ? `
          <div class="opt-grid">
            <label class="slider-row"><span>Volume Master</span><input type="range" min="0" max="1" step="0.05" value="${s.masterVolume}" data-k="masterVolume"/><b>${Math.round(s.masterVolume * 100)}%</b></label>
            <label class="slider-row"><span>Volume SFX</span><input type="range" min="0" max="1" step="0.05" value="${s.sfxVolume}" data-k="sfxVolume"/><b>${Math.round(s.sfxVolume * 100)}%</b></label>
            <label class="slider-row"><span>Volume Ambiance</span><input type="range" min="0" max="1" step="0.05" value="${s.ambienceVolume}" data-k="ambienceVolume"/><b>${Math.round(s.ambienceVolume * 100)}%</b></label>
            <label class="slider-row"><span>Sensibilité Souris</span><input type="range" min="0.3" max="2.5" step="0.05" value="${s.mouseSensitivity}" data-k="mouseSensitivity"/><b>${s.mouseSensitivity.toFixed(2)}</b></label>
            <label class="slider-row"><span>Champ de vision (FOV)</span><input type="range" min="65" max="105" step="1" value="${s.fovDeg}" data-k="fovDeg"/><b>${s.fovDeg}°</b></label>
            <label class="slider-row"><span>Luminosité</span><input type="range" min="0.7" max="1.5" step="0.05" value="${s.brightness}" data-k="brightness"/><b>${Math.round(s.brightness * 100)}%</b></label>
            <label class="slider-row"><span>Intensité VHS</span><input type="range" min="0" max="1" step="0.05" value="${s.vhsIntensity}" data-k="vhsIntensity"/><b>${Math.round(s.vhsIntensity * 100)}%</b></label>
            <div class="check-grid">
              <label><input type="checkbox" ${s.invertY ? "checked" : ""} data-b="invertY"/> Inverser l'axe Y</label>
              <label><input type="checkbox" ${s.camcorderToggle ? "checked" : ""} data-b="camcorderToggle"/> Viseur VHS en bascule (toggle)</label>
              <label><input type="checkbox" ${s.showFps ? "checked" : ""} data-b="showFps"/> Afficher compteur FPS</label>
              <label><input type="checkbox" ${s.showSplits ? "checked" : ""} data-b="showSplits"/> Afficher LiveSplits</label>
              <label><input type="checkbox" ${s.showGhost ? "checked" : ""} data-b="showGhost"/> Afficher Ghost PB 3D</label>
              <label><input type="checkbox" ${s.dynamicResolution ? "checked" : ""} data-b="dynamicResolution"/> Résolution dynamique 60 FPS</label>
              <label><input type="checkbox" ${s.subtitles ? "checked" : ""} data-b="subtitles"/> Sous-titres cinématiques</label>
            </div>
            <div class="btn-row">
              <button class="btn ${s.keyboardLayout === "azerty" ? "primary" : ""}" data-layout="azerty">Clavier AZERTY</button>
              <button class="btn ${s.keyboardLayout === "qwerty" ? "primary" : ""}" data-layout="qwerty">Clavier QWERTY</button>
            </div>
          </div>
        `
        : `
          <div class="bind-list">
            ${ACTION_LIST.map((a) => {
              const pair = this.bindings.get(a.id);
              const l0 = this.listening?.action === a.id && this.listening.slot === 0 ? "Appuyez..." : formatKeyCode(pair[0], s.keyboardLayout);
              const l1 = this.listening?.action === a.id && this.listening.slot === 1 ? "Appuyez..." : formatKeyCode(pair[1], s.keyboardLayout);
              return `
                <div class="bind-row">
                  <span>${escHtml(a.label)}</span>
                  <div class="bind-btns">
                    <button class="btn small ${this.listening?.action === a.id && this.listening.slot === 0 ? "primary" : ""}" data-bind="${a.id}:0">${escHtml(l0)}</button>
                    <button class="btn small ${this.listening?.action === a.id && this.listening.slot === 1 ? "primary" : ""}" data-bind="${a.id}:1">${escHtml(l1)}</button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
          <div class="btn-row" style="margin-top:12px;">
            <button class="btn small" data-act="reset-binds">Réinitialiser les touches</button>
          </div>
        `;

    this.el.innerHTML = `
      <div class="panel-card options-card">
        <div class="panel-header">
          <h2>OPTIONS & CONTRÔLES</h2>
          <div class="tab-bar">
            <button class="btn small ${this.tab === "general" ? "primary" : ""}" data-tab="general">Général</button>
            <button class="btn small ${this.tab === "controls" ? "primary" : ""}" data-tab="controls">Contrôles (2 touches)</button>
          </div>
        </div>
        ${body}
        <div class="btn-row" style="margin-top:16px;">
          <button class="btn primary" data-act="close">FERMER</button>
        </div>
      </div>
    `;

    this.el.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((b) => {
      b.addEventListener("click", () => {
        this.tab = b.dataset.tab as "general" | "controls";
        this.listening = null;
        this.render();
      });
    });

    this.el.querySelectorAll<HTMLInputElement>("input[data-k]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const k = inp.dataset.k as keyof Settings["data"];
        this.settings.update({ [k]: Number(inp.value) });
        const b = inp.nextElementSibling;
        if (b) {
          if (k === "fovDeg") b.textContent = `${inp.value}°`;
          else if (k === "mouseSensitivity") b.textContent = Number(inp.value).toFixed(2);
          else b.textContent = `${Math.round(Number(inp.value) * 100)}%`;
        }
      });
    });

    this.el.querySelectorAll<HTMLInputElement>("input[data-b]").forEach((inp) => {
      inp.addEventListener("change", () => {
        const k = inp.dataset.b as keyof Settings["data"];
        this.settings.update({ [k]: inp.checked });
      });
    });

    this.el.querySelectorAll<HTMLButtonElement>("[data-layout]").forEach((b) => {
      b.addEventListener("click", () => {
        this.settings.update({ keyboardLayout: b.dataset.layout as "azerty" | "qwerty" });
        this.render();
      });
    });

    this.el.querySelectorAll<HTMLButtonElement>("[data-bind]").forEach((b) => {
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        const [act, sl] = b.dataset.bind!.split(":");
        this.listening = { action: act as ActionId, slot: Number(sl) as 0 | 1 };
        this.render();
      });
    });

    this.el.querySelector('[data-act="reset-binds"]')?.addEventListener("click", () => {
      this.bindings.reset();
      this.render();
    });

    this.el.querySelector('[data-act="close"]')?.addEventListener("click", () => this.hide());
  }

  private onCaptureKey = (e: KeyboardEvent): void => {
    if (!this.listening) return;
    e.preventDefault();
    e.stopPropagation();
    const { action, slot } = this.listening;
    if (e.code === "Backspace") this.bindings.set(action, slot, "");
    else if (e.code !== "Escape") this.bindings.set(action, slot, e.code);
    this.listening = null;
    this.render();
  };

  private onCaptureMouse = (e: MouseEvent): void => {
    if (!this.listening) return;
    const target = e.target as HTMLElement;
    if (target.closest("[data-bind]")) return;
    e.preventDefault();
    e.stopPropagation();
    const { action, slot } = this.listening;
    this.bindings.set(action, slot, `Mouse${e.button}`);
    this.listening = null;
    this.render();
  };
}
