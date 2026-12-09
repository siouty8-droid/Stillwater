import type { StratumId } from "../config";
import type { AudioEngine } from "./AudioEngine";

/**
 * Couche ambiante procédurale continue :
 * - bourdonnement 50Hz / 100Hz des néons ;
 * - nappe aquatique filtrée (clapotis sourds des bassins) ;
 * - accord synthé éthéré pour la seed secrète LEVEL37 ou la pause Zen du Maître-Nageur.
 */
export class Ambience {
  private running = false;
  private humOsc: OscillatorNode | null = null;
  private humGain: GainNode | null = null;
  private waterSrc: AudioBufferSourceNode | null = null;
  private waterFilter: BiquadFilterNode | null = null;
  private dreamNodes: OscillatorNode[] = [];
  private dreamGain: GainNode | null = null;

  constructor(private readonly engine: AudioEngine) {}

  start(stratum: StratumId, dreamSeed = false): void {
    this.stop();
    const ctx = this.engine.unlock();
    if (!ctx || !this.engine.ambienceGain) return;

    // 1. Bourdonnement néon 50Hz/60Hz
    const humOsc = ctx.createOscillator();
    humOsc.type = stratum === "annexe" ? "sawtooth" : "triangle";
    humOsc.frequency.value = stratum === "annexe" ? 50 : stratum === "reservoir" ? 42 : 55;
    const humFilter = ctx.createBiquadFilter();
    humFilter.type = "lowpass";
    humFilter.frequency.value = stratum === "annexe" ? 210 : 140;
    const humGain = ctx.createGain();
    humGain.gain.value = stratum === "annexe" ? 0.055 : 0.025;
    humOsc.connect(humFilter);
    humFilter.connect(humGain);
    humGain.connect(this.engine.ambienceGain);
    humOsc.start();
    this.humOsc = humOsc;
    this.humGain = humGain;

    // 2. Nappe d'eau filtrée (bruit rose bouclé)
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.95 * b2 + w * 0.048;
      ch[i] = (b0 + b1 + b2) * 0.35;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const wf = ctx.createBiquadFilter();
    wf.type = "bandpass";
    wf.frequency.value = stratum === "reservoir" ? 240 : 380;
    wf.Q.value = 1.2;
    const wg = ctx.createGain();
    wg.gain.value = stratum === "poolrooms" ? 0.14 : 0.1;
    src.connect(wf);
    wf.connect(wg);
    wg.connect(this.engine.ambienceGain);
    src.start();
    this.waterSrc = src;
    this.waterFilter = wf;

    // 3. Accord onirique si seed LEVEL37
    if (dreamSeed) {
      this.playZenPad(0.065);
    }

    this.running = true;
  }

  /** Déclenche une mélodie/nappe apaisante (seed LEVEL37 ou Easter Egg Maître-Nageur). */
  playZenPad(gainLevel = 0.08): void {
    const ctx = this.engine.unlock();
    if (!ctx || !this.engine.ambienceGain) return;
    this.stopDream();
    const dg = ctx.createGain();
    dg.gain.setValueAtTime(0.001, ctx.currentTime);
    dg.gain.linearRampToValueAtTime(gainLevel, ctx.currentTime + 2.0);
    dg.connect(this.engine.ambienceGain);
    this.dreamGain = dg;

    const freqs = [220, 277.18, 329.63, 415.3]; // La Maj7
    for (const f of freqs) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = f;
      osc.connect(dg);
      osc.start();
      this.dreamNodes.push(osc);
    }
  }

  setTension(tension01: number): void {
    if (!this.running || !this.engine.ctx || !this.waterFilter || !this.humGain) return;
    const now = this.engine.ctx.currentTime;
    this.waterFilter.frequency.setTargetAtTime(340 + tension01 * 280, now, 0.25);
    this.humGain.gain.setTargetAtTime(0.025 + tension01 * 0.045, now, 0.25);
  }

  private stopDream(): void {
    for (const n of this.dreamNodes) {
      try {
        n.stop();
      } catch {
        // noop
      }
    }
    this.dreamNodes.length = 0;
    this.dreamGain?.disconnect();
    this.dreamGain = null;
  }

  stop(): void {
    this.running = false;
    try {
      this.humOsc?.stop();
    } catch {
      // noop
    }
    try {
      this.waterSrc?.stop();
    } catch {
      // noop
    }
    this.humOsc = null;
    this.humGain = null;
    this.waterSrc = null;
    this.waterFilter = null;
    this.stopDream();
  }
}
