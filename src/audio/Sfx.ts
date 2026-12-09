import type { AudioEngine } from "./AudioEngine";

/**
 * Synthétiseur d'effets sonores 100% WebAudio pour STILLWATER :
 * pas secs / éclaboussures, caméscope VHS, purge réussie, résonance faux positif,
 * carillon cristallin de badge Roblox-style, POUIC du Canard #37, Morse Radio 104.7,
 * sirène Déferlante, alarme ascenseur, pompes, flash et signatures des 3 entités.
 */
export class Sfx {
  constructor(private readonly engine: AudioEngine) {}

  private tone(
    freq: number,
    endFreq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    delay = 0,
  ): void {
    const ctx = this.engine.unlock();
    if (!ctx || !this.engine.sfxGain) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.015, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.engine.sfxGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private noiseBurst(dur: number, filterFreq: number, vol: number, bandpass = true, delay = 0): void {
    const ctx = this.engine.unlock();
    if (!ctx || !this.engine.sfxGain) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(256, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = bandpass ? "bandpass" : "lowpass";
    flt.frequency.value = filterFreq;
    flt.Q.value = bandpass ? 1.5 : 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.engine.sfxGain);
    src.start(t0);
  }

  playFootstep(inWater: boolean, running: boolean): void {
    const v = running ? 0.22 : 0.12;
    if (inWater) {
      this.noiseBurst(running ? 0.22 : 0.16, running ? 760 : 540, v * 1.25, true);
      this.tone(240, 110, 0.11, "sine", v * 0.45);
    } else {
      this.noiseBurst(0.07, 1100 + Math.random() * 300, v * 0.7, true);
      this.tone(130 + Math.random() * 30, 58, 0.06, "triangle", v * 0.65);
    }
  }

  playSplash(intensity = 1): void {
    this.noiseBurst(0.38, 680, 0.3 * intensity, true);
    this.tone(320, 95, 0.22, "sine", 0.16 * intensity);
  }

  playUiClick(): void {
    this.tone(860, 620, 0.05, "sine", 0.09);
  }

  playCamcorderToggle(on: boolean): void {
    this.tone(on ? 520 : 420, on ? 880 : 280, 0.08, "square", 0.07);
    this.noiseBurst(0.06, 2200, 0.05, true);
  }

  playPurgeTick(progress01: number): void {
    const f = 320 + progress01 * 640;
    this.tone(f, f * 1.06, 0.08, "sine", 0.08);
  }

  playPurgeSuccess(): void {
    this.tone(523.25, 523.25, 0.18, "sine", 0.18, 0);
    this.tone(659.25, 659.25, 0.22, "sine", 0.18, 0.08);
    this.tone(1046.5, 1046.5, 0.35, "triangle", 0.2, 0.16);
  }

  playFalsePositive(): void {
    this.tone(145, 72, 0.55, "sawtooth", 0.3);
    this.tone(152, 68, 0.55, "square", 0.22, 0.03);
    this.noiseBurst(0.45, 920, 0.28, false);
  }

  playFlashBang(): void {
    this.noiseBurst(0.28, 2800, 0.34, false);
    this.tone(1850, 320, 0.42, "sine", 0.24);
  }

  /** Carillon cristallin aquatique dédié aux notifications Toast de Badge (style Roblox). */
  playBadgeChime(rarity: "common" | "rare" | "epic" | "secret"): void {
    const notes =
      rarity === "secret"
        ? [587.33, 739.99, 880, 1174.66, 1479.98]
        : rarity === "epic"
          ? [523.25, 659.25, 783.99, 1046.5]
          : rarity === "rare"
            ? [493.88, 659.25, 987.77]
            : [523.25, 783.99];
    notes.forEach((n, idx) => {
      this.tone(n, n * 1.005, 0.34, "sine", 0.14, idx * 0.075);
      this.tone(n * 2, n * 2, 0.22, "triangle", 0.045, idx * 0.075);
    });
  }

  /** Énorme POUIC réverbéré pour le Canard #37 ! */
  playDuckSqueak(): void {
    this.tone(920, 1680, 0.12, "triangle", 0.34, 0);
    this.tone(1680, 740, 0.18, "sawtooth", 0.24, 0.11);
  }

  /** Séquence Morse synthétisée pour la Radio 104.7. */
  playRadioMorse(digit: number): void {
    this.noiseBurst(0.25, 1600, 0.14, true, 0);
    const dots = digit === 0 ? 5 : digit <= 5 ? digit : 10 - digit;
    for (let i = 0; i < Math.max(1, dots); i++) {
      this.tone(1047, 1047, 0.09, "sine", 0.14, 0.22 + i * 0.16);
    }
  }

  playDoor(open: boolean): void {
    this.tone(open ? 190 : 140, open ? 120 : 75, 0.18, "triangle", 0.18);
    this.noiseBurst(0.14, 420, 0.12, true);
  }

  playPumpStart(): void {
    this.tone(68, 125, 1.4, "sawtooth", 0.22);
    this.noiseBurst(1.1, 320, 0.22, false);
  }

  playValveTurn(): void {
    this.tone(260, 180, 0.24, "sawtooth", 0.16);
    this.noiseBurst(0.28, 1200, 0.12, true, 0.08);
  }

  playAlarmPulse(): void {
    this.tone(720, 520, 0.35, "sawtooth", 0.22);
    this.tone(720, 520, 0.35, "sawtooth", 0.18, 0.48);
  }

  playUndertowSiren(): void {
    this.tone(280, 620, 1.1, "sawtooth", 0.24, 0);
    this.tone(620, 260, 1.1, "sawtooth", 0.24, 1.1);
  }

  playEntityTell(kind: "ripple" | "echo" | "column"): void {
    if (kind === "ripple") {
      this.noiseBurst(0.45, 420, 0.28, true);
      this.tone(92, 54, 0.5, "sine", 0.26);
    } else if (kind === "echo") {
      this.tone(1340, 480, 0.22, "square", 0.16, 0);
      this.tone(480, 1480, 0.22, "square", 0.14, 0.18);
    } else {
      this.tone(64, 48, 0.65, "triangle", 0.32);
    }
  }

  playVoiceBlip(pitch: number): void {
    this.tone(pitch, pitch * 0.94, 0.06, "triangle", 0.06);
  }
}
