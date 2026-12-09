import type { StratumId } from "../config";
import type { EventBus } from "../core/Events";
import type { SettingsData } from "../core/Settings";
import { Ambience } from "./Ambience";
import { AudioEngine } from "./AudioEngine";
import { Sfx } from "./Sfx";

export class SoundDirector {
  readonly engine = new AudioEngine();
  readonly ambience: Ambience;
  readonly sfx: Sfx;

  constructor(private readonly events: EventBus) {
    this.ambience = new Ambience(this.engine);
    this.sfx = new Sfx(this.engine);
    this.bindEvents();
  }

  applySettings(s: SettingsData): void {
    this.engine.setVolumes(s.masterVolume, s.sfxVolume, s.ambienceVolume);
  }

  startRunAudio(stratum: StratumId, dreamSeed: boolean): void {
    this.engine.unlock();
    this.engine.setUnderwater(false);
    this.engine.setWhiteSilence(0);
    this.ambience.start(stratum, dreamSeed);
  }

  stopRunAudio(): void {
    this.ambience.stop();
    this.engine.setUnderwater(false);
    this.engine.setWhiteSilence(0);
  }

  private bindEvents(): void {
    this.events.on("badge:unlocked", (b) => {
      this.sfx.playBadgeChime(b.rarity);
    });
    this.events.on("player:submerged", ({ submerged }) => {
      this.engine.setUnderwater(submerged);
    });
    this.events.on("anomaly:purged", () => {
      this.sfx.playPurgeSuccess();
    });
    this.events.on("anomaly:falsePositive", () => {
      this.sfx.playFalsePositive();
    });
    this.events.on("player:flash", () => {
      this.sfx.playFlashBang();
    });
    this.events.on("pump:activated", () => {
      this.sfx.playPumpStart();
    });
    this.events.on("valve:opened", () => {
      this.sfx.playValveTurn();
    });
    this.events.on("undertow:warning", () => {
      this.sfx.playUndertowSiren();
    });
  }

  dispose(): void {
    this.ambience.stop();
    this.engine.dispose();
  }
}
