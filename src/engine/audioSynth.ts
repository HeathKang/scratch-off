import { ScratchTool, WinTier } from '../types/game';

/**
 * Zero-asset Web Audio API synthesizer for ultra-responsive tactile scratching ASMR
 * and multi-tier jackpot celebration sound effects.
 */
class AudioSynth {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private scratchSource: AudioBufferSourceNode | null = null;
  private scratchFilter: BiquadFilterNode | null = null;
  private scratchHighShelf: BiquadFilterNode | null = null;
  private scratchGain: GainNode | null = null;
  private enabled = true;

  public setEnabled(val: boolean) {
    this.enabled = val;
    if (!val) this.stopScratch();
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // Create 2 seconds of textured pink-ish/white noise for realistic metallic foil scrape
      const sampleRate = this.ctx.sampleRate;
      const len = sampleRate * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, len, sampleRate);
      const out = this.noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        // Blend crisp white grit with warm paper body
        out[i] = (white * 0.55 + (b0 + b1 + b2) * 0.9) * 0.55;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /** Call on first user gesture to unlock iOS Safari audio */
  public unlock() {
    this.ensureContext();
  }

  public startScratch(tool: ScratchTool) {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || this.scratchSource) return;

    this.scratchSource = ctx.createBufferSource();
    this.scratchSource.buffer = this.noiseBuffer;
    this.scratchSource.loop = true;

    this.scratchFilter = ctx.createBiquadFilter();
    this.scratchFilter.type = 'bandpass';
    this.scratchFilter.frequency.value = tool.baseFreq;
    this.scratchFilter.Q.value = tool.id === 'nail' ? 2.4 : 1.5;

    this.scratchHighShelf = ctx.createBiquadFilter();
    this.scratchHighShelf.type = 'highshelf';
    this.scratchHighShelf.frequency.value = 4200;
    this.scratchHighShelf.gain.value = tool.id === 'coin' ? 6 : tool.id === 'nail' ? 9 : 2;

    this.scratchGain = ctx.createGain();
    this.scratchGain.gain.value = 0.0001;

    this.scratchSource.connect(this.scratchFilter);
    this.scratchFilter.connect(this.scratchHighShelf);
    this.scratchHighShelf.connect(this.scratchGain);
    this.scratchGain.connect(ctx.destination);
    this.scratchSource.start();
  }

  public modulateScratch(speed: number, tool: ScratchTool) {
    if (!this.ctx || !this.scratchGain || !this.scratchFilter) return;
    const now = this.ctx.currentTime;
    const norm = Math.min(1, speed / 24);
    const targetGain = speed < 0.8 ? 0.002 : 0.04 + norm * 0.28;
    const targetFreq = tool.baseFreq + norm * 1650;

    this.scratchGain.gain.setTargetAtTime(targetGain, now, 0.015);
    this.scratchFilter.frequency.setTargetAtTime(targetFreq, now, 0.02);
  }

  public stopScratch() {
    if (this.scratchGain && this.ctx) {
      this.scratchGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.025);
    }
    if (this.scratchSource) {
      const src = this.scratchSource;
      this.scratchSource = null;
      this.scratchFilter = null;
      this.scratchHighShelf = null;
      this.scratchGain = null;
      setTimeout(() => {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // ignore
        }
      }, 55);
    }
  }

  /** Crisp sparkle chime when a winning cell peeks out from under the foil! */
  public playCellSparkle(comboIndex = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const scale = [880, 1046.5, 1174.66, 1318.5, 1567.98, 1760];
    const freq = scale[Math.min(comboIndex, scale.length - 1)];
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.16);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.32);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.35);
  }

  /** Tense double-beat heartbeat ("lub-dub") for 2-in-a-row 听牌 anticipation! */
  public playHeartbeat() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const beats = [0, 0.16];
    beats.forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 92 : 76, now + offset);
      osc.frequency.exponentialRampToValueAtTime(38, now + offset + 0.14);

      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.34 : 0.24, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.15);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.17);
    });
  }

  /** Soft card deal swoosh */
  public playDealCard() {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(600, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.11);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.16);
  }

  /** Multi-tier win celebration fanfare + metallic coin rain */
  public playCelebration(tier: WinTier) {
    const ctx = this.ensureContext();
    if (!ctx || tier === 'none') return;

    const now = ctx.currentTime;

    if (tier === 'small') {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => this.playTone(ctx, f, now + i * 0.075, 0.28, 'sine', 0.15));
      return;
    }

    if (tier === 'big') {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
      notes.forEach((f, i) => this.playTone(ctx, f, now + i * 0.075, 0.42, 'triangle', 0.18));
      // Coin clinks
      for (let i = 0; i < 6; i++) {
        this.playCoinClink(ctx, now + 0.25 + i * 0.09);
      }
      return;
    }

    // MEGA JACKPOT: Triumphant brassy arpeggio + sustained major chord + coin shower!
    const fanfare = [
      { f: 523.25, t: 0.0, d: 0.22 },
      { f: 659.25, t: 0.09, d: 0.22 },
      { f: 783.99, t: 0.18, d: 0.25 },
      { f: 1046.5, t: 0.28, d: 0.55 },
      { f: 783.99, t: 0.46, d: 0.22 },
      { f: 1046.5, t: 0.56, d: 0.85 },
      { f: 1318.5, t: 0.58, d: 0.85 },
      { f: 1567.98, t: 0.60, d: 0.95 },
    ];
    fanfare.forEach((n) => this.playTone(ctx, n.f, now + n.t, n.d, 'triangle', 0.22));
    // Warm bass hit
    this.playTone(ctx, 130.81, now + 0.56, 0.9, 'sine', 0.26);

    // Metallic gold coin shower clinks
    for (let i = 0; i < 14; i++) {
      this.playCoinClink(ctx, now + 0.35 + i * 0.075 + Math.random() * 0.03);
    }
  }

  private playTone(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    volume: number
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.03);
  }

  private playCoinClink(ctx: AudioContext, startTime: number) {
    const base = 2400 + Math.random() * 1400;
    this.playTone(ctx, base, startTime, 0.12, 'sine', 0.07);
    this.playTone(ctx, base * 1.48, startTime + 0.015, 0.1, 'sine', 0.05);
  }
}

export const audioSynth = new AudioSynth();
