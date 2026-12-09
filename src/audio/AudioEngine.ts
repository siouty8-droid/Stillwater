/**
 * Moteur WebAudio 100% procédural avec :
 * - bus Master, SFX et Ambience ;
 * - réverbération à convolution synthétisée en mémoire (acoustique de piscine carrelée) ;
 * - filtre passe-bas dynamique pour l'immersion sous-marine ;
 * - atténuation « Silence Blanc » pour les anomalies audio.
 */
export class AudioEngine {
  ctx: AudioContext | null = null;
  masterGain: GainNode | null = null;
  sfxGain: GainNode | null = null;
  ambienceGain: GainNode | null = null;
  reverbSend: GainNode | null = null;
  reverbNode: ConvolverNode | null = null;
  underwaterFilter: BiquadFilterNode | null = null;
  private masterVol = 0.82;
  private sfxVol = 0.9;
  private ambVol = 0.8;
  private whiteSilence = 0;
  private submerged = false;

  unlock(): AudioContext | null {
    if (this.ctx) {
      if (this.ctx.state === "suspended") {
        void this.ctx.resume();
      }
      return this.ctx;
    }
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;

    const ctx = new Ctor();
    this.ctx = ctx;

    this.underwaterFilter = ctx.createBiquadFilter();
    this.underwaterFilter.type = "lowpass";
    this.underwaterFilter.frequency.value = 18000;
    this.underwaterFilter.Q.value = 0.8;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.masterVol;

    this.sfxGain = ctx.createGain();
    this.sfxGain.gain.value = this.sfxVol;

    this.ambienceGain = ctx.createGain();
    this.ambienceGain.gain.value = this.ambVol;

    // Réverbération à convolution synthétisée (salle carrelée aquatique de 2.4s)
    this.reverbNode = ctx.createConvolver();
    this.reverbNode.buffer = this.createPoolImpulse(ctx, 2.4, 2.9);
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.36;

    this.sfxGain.connect(this.underwaterFilter);
    this.sfxGain.connect(this.reverbSend);
    this.ambienceGain.connect(this.underwaterFilter);
    this.reverbSend.connect(this.reverbNode);
    this.reverbNode.connect(this.underwaterFilter);
    this.underwaterFilter.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    return ctx;
  }

  private createPoolImpulse(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * durationSec);
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, decay);
        // Premières réflexions marquées pour évoquer le carrelage
        const early = i === Math.floor(rate * 0.025) || i === Math.floor(rate * 0.055) ? 0.55 : 0;
        const white = Math.random() * 2 - 1;
        prev = prev * 0.52 + white * 0.48;
        data[i] = (prev * env + early) * 0.45;
      }
    }
    return buf;
  }

  setVolumes(master: number, sfx: number, ambience: number): void {
    this.masterVol = master;
    this.sfxVol = sfx;
    this.ambVol = ambience;
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(master, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(sfx, now, 0.05);
    this.ambienceGain.gain.setTargetAtTime(ambience * (1 - this.whiteSilence * 0.96), now, 0.08);
  }

  setUnderwater(submerged: boolean): void {
    if (this.submerged === submerged) return;
    this.submerged = submerged;
    if (!this.ctx || !this.underwaterFilter) return;
    const now = this.ctx.currentTime;
    this.underwaterFilter.frequency.setTargetAtTime(submerged ? 420 : 18000, now, 0.08);
    this.underwaterFilter.Q.setTargetAtTime(submerged ? 2.2 : 0.7, now, 0.08);
  }

  /** Coupe brutalement réverbération et ambiance dans une salle d'anomalie « Silence Blanc ». */
  setWhiteSilence(amount: number): void {
    this.whiteSilence = Math.max(0, Math.min(1, amount));
    if (!this.ctx || !this.ambienceGain || !this.reverbSend) return;
    const now = this.ctx.currentTime;
    this.ambienceGain.gain.setTargetAtTime(this.ambVol * (1 - this.whiteSilence * 0.97), now, 0.06);
    this.reverbSend.gain.setTargetAtTime(0.36 * (1 - this.whiteSilence * 0.95), now, 0.06);
  }

  dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
