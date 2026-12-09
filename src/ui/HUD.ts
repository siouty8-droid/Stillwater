import type { EventBus } from "../core/Events";
import type { Gameplay } from "../gameplay/Gameplay";
import { RunTimer } from "../run/RunTimer";
import { CamcorderOverlay } from "./CamcorderOverlay";
import { HoldRing } from "./HoldRing";
import { LiveSplits } from "./LiveSplits";

export class HUD {
  readonly el: HTMLDivElement;
  readonly camOverlay: CamcorderOverlay;
  readonly holdRing: HoldRing;
  readonly splits: LiveSplits;

  private timerEl: HTMLDivElement;
  private stabilityEl: HTMLDivElement;
  private roomEl: HTMLDivElement;
  private promptEl: HTMLDivElement;
  private alertEl: HTMLDivElement;
  private batteryFill: HTMLDivElement;
  private staminaFill: HTMLDivElement;
  private breathWrap: HTMLDivElement;
  private breathFill: HTMLDivElement;
  private flashEl: HTMLDivElement;
  private toastEl: HTMLDivElement;
  private controlsHintEl: HTMLDivElement;
  private toastTimer = 0;

  constructor(parent: HTMLElement, events: EventBus) {
    this.el = document.createElement("div");
    this.el.className = "hud-root hidden";
    this.el.innerHTML = `
      <div class="hud-top-left">
        <div class="hud-timer">0:00.0</div>
        <div class="hud-stability">STABILITÉ : 0 / 6</div>
        <div class="hud-room">SAS ASCENSEUR</div>
      </div>
      <div class="hud-alert hidden"></div>
      <div class="hud-crosshair"></div>
      <div class="hud-prompt hidden"></div>
      <div class="hud-toast hidden"></div>
      <div class="hud-bottom-left">
        <div class="hud-bar-row"><span>BATTERIE</span><div class="hud-bar"><div class="hud-bar-fill bat"></div></div></div>
        <div class="hud-bar-row"><span>ENDURANCE</span><div class="hud-bar"><div class="hud-bar-fill sta"></div></div></div>
        <div class="hud-bar-row breath-row hidden"><span>APNÉE</span><div class="hud-bar"><div class="hud-bar-fill bre"></div></div></div>
        <div class="hud-flash-chip">FLASH : PRÊT</div>
      </div>
      <div class="hud-controls-hint"></div>
    `;
    parent.appendChild(this.el);

    this.timerEl = this.el.querySelector(".hud-timer")!;
    this.stabilityEl = this.el.querySelector(".hud-stability")!;
    this.roomEl = this.el.querySelector(".hud-room")!;
    this.promptEl = this.el.querySelector(".hud-prompt")!;
    this.alertEl = this.el.querySelector(".hud-alert")!;
    this.batteryFill = this.el.querySelector(".hud-bar-fill.bat")!;
    this.staminaFill = this.el.querySelector(".hud-bar-fill.sta")!;
    this.breathWrap = this.el.querySelector(".breath-row")!;
    this.breathFill = this.el.querySelector(".hud-bar-fill.bre")!;
    this.flashEl = this.el.querySelector(".hud-flash-chip")!;
    this.toastEl = this.el.querySelector(".hud-toast")!;
    this.controlsHintEl = this.el.querySelector(".hud-controls-hint")!;

    this.camOverlay = new CamcorderOverlay(this.el);
    this.holdRing = new HoldRing(this.el);
    this.splits = new LiveSplits(this.el);

    events.on("hud:toast", ({ text, tone }) => {
      this.toastEl.textContent = text;
      this.toastEl.className = `hud-toast tone-${tone ?? "info"}`;
      this.toastTimer = 3.8;
    });
  }

  updateControlsHint(hintText: string): void {
    this.controlsHintEl.textContent = hintText;
  }

  setVisible(v: boolean): void {
    this.el.classList.toggle("hidden", !v);
  }

  update(
    dt: number,
    gameplay: Gameplay,
    runTimeSec: number,
    limitSec: number,
    undertowText: string | null,
    restartRatio: number,
    interactKeyLabel: string,
  ): void {
    const { player, world, modifiers } = gameplay.ctx;
    const critical = runTimeSec >= gameplay.ctx.difficulty.criticalAt;
    this.timerEl.textContent = `${RunTimer.formatHud(runTimeSec)} / ${RunTimer.formatHud(limitSec)}`;
    this.timerEl.classList.toggle("critical", critical);

    this.stabilityEl.textContent = `ANOMALIES : ${gameplay.anomalies.purgedCount} / ${gameplay.anomalies.totalRequired}${
      gameplay.scanner.state.falsePositives > 0 ? `  (⚠ ${gameplay.scanner.state.falsePositives} FP)` : ""
    }`;

    const room = world.grid.roomAtWorld(player.position.x, player.position.z);
    this.roomEl.textContent = room ? room.name.toUpperCase() : "SECTEUR NON RÉPERTORIÉ";

    // Alertes (Déferlante / Ascenseur / Confinement critique)
    let alertMsg = undertowText;
    if (!alertMsg && gameplay.elevator.state === "calling") {
      alertMsg = `🛗 ASCENSEUR EN APPROCHE — ${Math.ceil(gameplay.elevator.countdown)}s`;
    } else if (!alertMsg && critical) {
      alertMsg = `⚠ CONFINEMENT CRITIQUE — ÉVACUATION D'URGENCE OUVERTE`;
    }
    this.alertEl.classList.toggle("hidden", !alertMsg);
    if (alertMsg) this.alertEl.textContent = alertMsg;

    // Prompt interaction
    const prompt = gameplay.interactions.focusedPrompt;
    if (prompt) {
      this.promptEl.classList.remove("hidden");
      this.promptEl.textContent = `[${interactKeyLabel}] ${prompt}`;
    } else {
      this.promptEl.classList.add("hidden");
    }

    // Jauges
    this.batteryFill.style.width = `${Math.round(player.camcorder.battery)}%`;
    this.staminaFill.style.width = `${Math.round(player.stamina.ratio * 100)}%`;
    this.breathWrap.classList.toggle("hidden", !player.submerged && player.breath.ratio > 0.98);
    this.breathFill.style.width = `${Math.round(player.breath.ratio * 100)}%`;

    if (player.camcorder.flashCooldown > 0.1) {
      this.flashEl.textContent = `FLASH : ${Math.ceil(player.camcorder.flashCooldown)}s`;
      this.flashEl.classList.add("cooling");
    } else {
      this.flashEl.textContent = "FLASH : PRÊT";
      this.flashEl.classList.remove("cooling");
    }

    // HoldRing (Priorité au redémarrage R, sinon purge d'anomalie)
    if (restartRatio > 0.02) {
      this.holdRing.set(restartRatio, "RELANCE...", true);
    } else if (gameplay.scanner.state.purgeProgress > 0.02) {
      this.holdRing.set(
        gameplay.scanner.state.purgeProgress,
        gameplay.scanner.state.target ? "PURGE..." : "ANALYSE...",
        !gameplay.scanner.state.target || gameplay.scanner.state.doublePeak,
      );
    } else {
      this.holdRing.set(0);
    }

    // Overlay Caméscope VHS
    this.camOverlay.update(
      dt,
      player.camcorder.vhsActive,
      runTimeSec,
      gameplay.scanner.state,
      modifiers.nakedEye,
      player.camcorder.jamTimer > 0,
    );

    // Toast gameplay
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastEl.classList.add("hidden");
      }
    }
  }
}
