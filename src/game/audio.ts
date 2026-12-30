import type { BoostTier, EngineAudioProfile } from './types';

interface ProfileSynthParams {
  baseMin: number;
  rpmSpan: number;
  harmRatio: number;
  subRatio: number;
  wave1: OscillatorType;
  wave2: OscillatorType;
  filterBase: number;
  filterSpan: number;
  filterQ: number;
  turboChirp?: boolean;
  liftOffPop?: boolean;
}

const AUDIO_PROFILES: Record<EngineAudioProfile, ProfileSynthParams> = {
  turbo4: { baseMin: 56, rpmSpan: 112, harmRatio: 2.0, subRatio: 0.5, wave1: 'triangle', wave2: 'sawtooth', filterBase: 280, filterSpan: 980, filterQ: 3.2, turboChirp: true },
  inline6: { baseMin: 68, rpmSpan: 142, harmRatio: 1.5, subRatio: 0.5, wave1: 'triangle', wave2: 'sawtooth', filterBase: 320, filterSpan: 1180, filterQ: 2.8 },
  turbo6: { baseMin: 64, rpmSpan: 136, harmRatio: 1.5, subRatio: 0.5, wave1: 'sawtooth', wave2: 'triangle', filterBase: 340, filterSpan: 1320, filterQ: 3.8, turboChirp: true, liftOffPop: true },
  flat6: { baseMin: 74, rpmSpan: 168, harmRatio: 1.498, subRatio: 0.75, wave1: 'sawtooth', wave2: 'square', filterBase: 380, filterSpan: 1500, filterQ: 4.1 },
  v8muscle: { baseMin: 44, rpmSpan: 96, harmRatio: 1.333, subRatio: 0.5, wave1: 'sawtooth', wave2: 'triangle', filterBase: 210, filterSpan: 860, filterQ: 2.6, liftOffPop: true },
  v12exotic: { baseMin: 92, rpmSpan: 225, harmRatio: 1.5, subRatio: 1.0, wave1: 'sawtooth', wave2: 'sawtooth', filterBase: 460, filterSpan: 1920, filterQ: 4.6, liftOffPop: true },
  flatplaneV8: { baseMin: 82, rpmSpan: 195, harmRatio: 2.005, subRatio: 1.0, wave1: 'sawtooth', wave2: 'triangle', filterBase: 420, filterSpan: 1750, filterQ: 4.2, liftOffPop: true },
  w16quad: { baseMin: 58, rpmSpan: 132, harmRatio: 1.25, subRatio: 0.5, wave1: 'sawtooth', wave2: 'sawtooth', filterBase: 290, filterSpan: 1450, filterQ: 3.4, turboChirp: true },
};

export class ProceduralAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private screechGain: GainNode | null = null;
  private screechFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private activeProfile: EngineAudioProfile = 'turbo4';
  private muted = false;
  private unlocked = false;
  private lastKerbTick = 0;
  private lastWallTick = 0;
  private lastSlickTick = 0;

  setEngineProfile(profile: EngineAudioProfile): void {
    this.activeProfile = profile;
    if (this.engineOsc1 && this.engineOsc2 && this.engineFilter) {
      const p = AUDIO_PROFILES[profile];
      this.engineOsc1.type = p.wave1;
      this.engineOsc2.type = p.wave2;
      this.engineFilter.Q.value = p.filterQ;
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : 0.38, this.ctx.currentTime, 0.04);
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  unlock(): void {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.38;
      master.connect(ctx.destination);
      this.masterGain = master;

      // Shared white noise buffer for screech, dust, whoosh, impact
      const bufferSize = ctx.sampleRate * 1.5;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;

      // Dual-oscillator engine synth (triangle + filtered sawtooth)
      const engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 320;
      engineFilter.Q.value = 3.2;

      const engineGain = ctx.createGain();
      engineGain.gain.value = 0;

      const osc1 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc1.frequency.value = 72;

      const osc2 = ctx.createOscillator();
      osc2.type = 'sawtooth';
      osc2.frequency.value = 144;
      const osc2Gain = ctx.createGain();
      osc2Gain.gain.value = 0.24;

      osc1.connect(engineFilter);
      osc2.connect(osc2Gain);
      osc2Gain.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(master);

      osc1.start();
      osc2.start();

      this.engineOsc1 = osc1;
      this.engineOsc2 = osc2;
      this.engineFilter = engineFilter;
      this.engineGain = engineGain;

      // Continuous filtered white noise tire screech
      const screechSrc = ctx.createBufferSource();
      screechSrc.buffer = buffer;
      screechSrc.loop = true;

      const screechFilter = ctx.createBiquadFilter();
      screechFilter.type = 'bandpass';
      screechFilter.frequency.value = 1420;
      screechFilter.Q.value = 5.5;

      const screechGain = ctx.createGain();
      screechGain.gain.value = 0;

      screechSrc.connect(screechFilter);
      screechFilter.connect(screechGain);
      screechGain.connect(master);
      screechSrc.start();

      this.screechFilter = screechFilter;
      this.screechGain = screechGain;
      this.unlocked = true;
    } catch {
      // Gracefully disable audio if unsupported
    }
  }

  suspend(): void {
    this.silenceLoops();
    try {
      if (this.ctx && this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => {});
      }
    } catch {
      // Ignore
    }
  }

  silenceLoops(): void {
    try {
      if (!this.ctx || !this.engineGain || !this.screechGain) return;
      const t = this.ctx.currentTime;
      this.engineGain.gain.setTargetAtTime(0, t, 0.05);
      this.screechGain.gain.setTargetAtTime(0, t, 0.04);
    } catch {
      // Ignore
    }
  }

  updateContinuous(
    active: boolean,
    speed: number,
    gear: number,
    lateralSlip: number,
    drifting: boolean,
    boosting: boolean,
    offroad: boolean,
    onKerb: boolean
  ): void {
    try {
      if (!this.unlocked || !this.ctx || !this.engineGain || !this.engineOsc1 || !this.engineOsc2 || !this.engineFilter || !this.screechGain || !this.screechFilter) {
        return;
      }
      if (this.ctx.state === 'suspended') return;
      const t = this.ctx.currentTime;
      if (!active || this.muted) {
        this.engineGain.gain.setTargetAtTime(0, t, 0.06);
        this.screechGain.gain.setTargetAtTime(0, t, 0.05);
        return;
      }

    // Simulated gear RPM curve tailored to active engine audio profile
    const prof = AUDIO_PROFILES[this.activeProfile];
    const kmh = speed * 0.36;
    const gearMin = [0, 0, 38, 76, 118, 160][gear] ?? 0;
    const gearMax = [45, 45, 86, 130, 174, 260][gear] ?? 220;
    const rpmNorm = Math.max(0.12, Math.min(1.15, (kmh - gearMin) / Math.max(25, gearMax - gearMin)));
    const baseFreq = prof.baseMin + rpmNorm * prof.rpmSpan + (boosting ? 38 : 0);

    this.engineOsc1.frequency.setTargetAtTime(baseFreq, t, 0.04);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * prof.harmRatio, t, 0.04);
    this.engineFilter.frequency.setTargetAtTime(
      prof.filterBase + rpmNorm * prof.filterSpan + (boosting ? 800 : 0),
      t,
      0.05
    );
    this.engineGain.gain.setTargetAtTime(0.08 + Math.min(0.11, speed / 4200), t, 0.06);

    // Tire screech mapped to lateral slip velocity
    const absLat = Math.abs(lateralSlip);
    const screechAmt =
      speed > 130 && !offroad && (drifting || absLat > 75)
        ? Math.min(0.16, Math.max(0, (absLat - 45) / 480) + (drifting ? 0.045 : 0))
        : 0;
    this.screechGain.gain.setTargetAtTime(screechAmt, t, 0.03);
    this.screechFilter.frequency.setTargetAtTime(1280 + Math.min(480, absLat * 1.4), t, 0.04);

      // Kerb rumble ticks
      if (onKerb && speed > 90 && t - this.lastKerbTick > 0.055) {
        this.lastKerbTick = t;
        this.playKerbTick(Math.min(1, speed / 500));
      }
    } catch {
      // Ignore AudioContext scheduling errors on restricted browsers
    }
  }

  private playKerbTick(intensity: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.045);
    gain.gain.setValueAtTime(0.11 * intensity, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.048);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.052);
  }

  playCountdown(step: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const isGo = step === 0;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isGo ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(isGo ? 880 : 440, t);
    if (isGo) {
      osc.frequency.exponentialRampToValueAtTime(1046.5, t + 0.16);
    }
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = isGo ? 2600 : 1200;
    gain.gain.setValueAtTime(isGo ? 0.22 : 0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + (isGo ? 0.42 : 0.19));
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + (isGo ? 0.45 : 0.22));
  }

  playBoost(tier: BoostTier): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;
    const dur = 0.28 + tier * 0.12;

    // Noise whoosh
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, t);
    filter.frequency.exponentialRampToValueAtTime(1850 + tier * 420, t + 0.12);
    filter.frequency.exponentialRampToValueAtTime(320, t + dur);
    filter.Q.value = 1.8;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.24 + tier * 0.05, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(t);
    src.stop(t + dur + 0.03);

    // Rising ignition tone
    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = 'triangle';
    const base = 220 + tier * 95;
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 2.1, t + dur * 0.8);
    oGain.gain.setValueAtTime(0.14, t);
    oGain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(oGain);
    oGain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  playWallHit(intensity: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;
    if (t - this.lastWallTick < 0.09) return;
    this.lastWallTick = t;

    const clamped = Math.max(0.18, Math.min(1, intensity));
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.14);
    gain.gain.setValueAtTime(0.28 * clamped, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.18);

    // Metallic scrape noise
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.12 * clamped, t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    src.start(t);
    src.stop(t + 0.1);
  }

  playCarBump(intensity: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const clamped = Math.max(0.2, Math.min(1, intensity));
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.exponentialRampToValueAtTime(62, t + 0.11);
    gain.gain.setValueAtTime(0.24 * clamped, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  playCheckpoint(ahead: boolean): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(ahead ? 660 : 520, t);
    osc.frequency.setValueAtTime(ahead ? 880 : 493.88, t + 0.07);
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  playBestLap(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const start = t + idx * 0.065;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.14, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  playFinishFanfare(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;
      const start = t + idx * 0.09;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.13, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.65);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.68);
    });
  }

  playCoinPickup(opts: { isApex: boolean; isDrift: boolean; streak: number }): void {
    try {
      if (!this.ctx || !this.masterGain || this.muted || this.ctx.state === 'suspended') return;
      const t = this.ctx.currentTime;
      // C major pentatonic ascending scale (C5 -> E6), capped cleanly so chimes stay warm & musical
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
      const idx = Math.min(scale.length - 1, Math.max(0, opts.streak - 1));
      const baseFreq = scale[idx];

      // Fundamental crisp arcade coin tone
      const osc1 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      osc1.type = opts.isApex ? 'triangle' : 'sine';
      osc1.frequency.setValueAtTime(baseFreq, t);
      osc1.frequency.setValueAtTime(baseFreq * 1.25, t + 0.055);
      gain1.gain.setValueAtTime(opts.isApex ? 0.17 : 0.14, t);
      gain1.gain.exponentialRampToValueAtTime(0.001, t + (opts.isApex ? 0.24 : 0.19));
      osc1.connect(gain1);
      gain1.connect(this.masterGain);
      osc1.start(t);
      osc1.stop(t + 0.25);

      // Delicate bell harmonic overtone (~1 octave + fifth shimmer)
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'sine';
      const overtone = opts.isDrift ? baseFreq * 3.0 : baseFreq * 2.5;
      osc2.frequency.setValueAtTime(overtone, t + 0.02);
      gain2.gain.setValueAtTime(opts.isDrift ? 0.085 : 0.055, t + 0.02);
      gain2.gain.exponentialRampToValueAtTime(0.001, t + (opts.isApex || opts.isDrift ? 0.23 : 0.18));
      osc2.connect(gain2);
      gain2.connect(this.masterGain);
      osc2.start(t + 0.02);
      osc2.stop(t + 0.24);

      // Extra warm chordal shimmer for Apex Bonus (value: 3) or Drift x2 pickups
      if (opts.isApex || opts.isDrift) {
        const osc3 = this.ctx.createOscillator();
        const gain3 = this.ctx.createGain();
        osc3.type = 'triangle';
        const shimmerFreq = opts.isApex ? baseFreq * 1.5 : baseFreq * 2.0;
        osc3.frequency.setValueAtTime(shimmerFreq, t + 0.065);
        gain3.gain.setValueAtTime(0.08, t + 0.065);
        gain3.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        osc3.connect(gain3);
        gain3.connect(this.masterGain);
        osc3.start(t + 0.065);
        osc3.stop(t + 0.25);
      }
    } catch {
      // Ignore AudioContext scheduling errors
    }
  }

  playFinishPurse(totalPurse: number): void {
    try {
      if (!this.ctx || !this.masterGain || this.muted || this.ctx.state === 'suspended' || totalPurse <= 0) return;
      const t = this.ctx.currentTime + 0.28;
      const ticks = Math.min(5, Math.max(3, Math.ceil(totalPurse / 8)));
      const freqs = [783.99, 880.0, 1046.5, 1174.66, 1318.51];
      for (let i = 0; i < ticks; i++) {
        const start = t + i * 0.075;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freqs[i % freqs.length], start);
        gain.gain.setValueAtTime(0.085, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.17);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(start);
        osc.stop(start + 0.19);
      }
    } catch {
      // Ignore
    }
  }

  playConeKnock(): void {
    try {
      if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted || this.ctx.state === 'suspended') return;
      const t = this.ctx.currentTime;
      // Hollow plastic knock body
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, t);
      osc.frequency.exponentialRampToValueAtTime(145, t + 0.085);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.1);

      // Brief plastic clatter bounce
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(420, t + 0.075);
      osc2.frequency.exponentialRampToValueAtTime(210, t + 0.13);
      gain2.gain.setValueAtTime(0.075, t + 0.075);
      gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.135);
      osc2.connect(gain2);
      gain2.connect(this.masterGain);
      osc2.start(t + 0.075);
      osc2.stop(t + 0.14);
    } catch {
      // Ignore
    }
  }

  playSlickHiss(kind: 'wet' | 'dust', intensity = 0.6): void {
    try {
      if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted || this.ctx.state === 'suspended') return;
      const t = this.ctx.currentTime;
      if (t - this.lastSlickTick < 0.08) return;
      this.lastSlickTick = t;

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = kind === 'wet' ? 2450 : 920;
      filter.Q.value = kind === 'wet' ? 0.9 : 1.4;
      const gain = this.ctx.createGain();
      const vol = Math.min(0.11, 0.055 * Math.max(0.2, Math.min(1, intensity)));
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(t);
      src.stop(t + 0.09);
    } catch {
      // Ignore
    }
  }

  playStarSealChimes(stars: number): void {
    try {
      if (!this.ctx || !this.masterGain || this.muted || this.ctx.state === 'suspended' || stars <= 0) return;
      const t = this.ctx.currentTime + 0.22;
      const notes = [659.25, 880.0, 1174.66];
      const count = Math.min(3, Math.max(1, stars));
      for (let i = 0; i < count; i++) {
        const start = t + i * 0.14;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(notes[i], start);
        gain.gain.setValueAtTime(0.14, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(start);
        osc.stop(start + 0.36);
      }
    } catch {
      // Ignore
    }
  }

  playLevelUnlockFanfare(): void {
    try {
      if (!this.ctx || !this.masterGain || this.muted || this.ctx.state === 'suspended') return;
      const t = this.ctx.currentTime + 0.56;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const start = t + idx * 0.075;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.12, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(start);
        osc.stop(start + 0.45);
      });
    } catch {
      // Ignore
    }
  }

  playEliminationDrop(): void {
    try {
      if (!this.ctx || !this.masterGain || this.muted || this.ctx.state === 'suspended') return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.exponentialRampToValueAtTime(72, t + 0.36);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(980, t);
      filter.frequency.exponentialRampToValueAtTime(220, t + 0.36);

      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.44);

      const thud = this.ctx.createOscillator();
      const thudGain = this.ctx.createGain();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(140, t + 0.04);
      thud.frequency.exponentialRampToValueAtTime(52, t + 0.24);
      thudGain.gain.setValueAtTime(0.18, t + 0.04);
      thudGain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      thud.connect(thudGain);
      thudGain.connect(this.masterGain);
      thud.start(t + 0.04);
      thud.stop(t + 0.3);
    } catch {
      // Ignore
    }
  }

  playBossIntroPing(): void {
    try {
      if (!this.ctx || !this.masterGain || this.muted || this.ctx.state === 'suspended') return;
      const t = this.ctx.currentTime;
      const notes = [440, 554.37, 880];
      notes.forEach((freq, i) => {
        if (!this.ctx || !this.masterGain) return;
        const start = t + i * 0.095;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.14, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(start);
        osc.stop(start + 0.31);
      });
    } catch {
      // Ignore
    }
  }

  playTierCrownFanfare(): void {
    try {
      if (!this.ctx || !this.masterGain || this.muted || this.ctx.state === 'suspended') return;
      const t = this.ctx.currentTime + 0.65;
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
      notes.forEach((freq, i) => {
        if (!this.ctx || !this.masterGain) return;
        const start = t + i * 0.07;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = i % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.13, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.52);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(start);
        osc.stop(start + 0.56);
      });
    } catch {
      // Ignore
    }
  }

  playRevPreview(profile: EngineAudioProfile): void {
    try {
      this.unlock();
      if (!this.ctx || !this.masterGain || this.muted) return;
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      const p = AUDIO_PROFILES[profile];
      const t = this.ctx.currentTime;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const osc2Gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc1.type = p.wave1;
      osc2.type = p.wave2;
      osc2Gain.gain.value = 0.34;
      filter.type = 'lowpass';
      filter.Q.value = p.filterQ;

      const idleF = p.baseMin * 1.1;
      const peakF = p.baseMin + p.rpmSpan * 1.05;
      osc1.frequency.setValueAtTime(idleF, t);
      osc1.frequency.exponentialRampToValueAtTime(peakF, t + 0.36);
      osc1.frequency.exponentialRampToValueAtTime(idleF * 1.45, t + 0.62);
      osc1.frequency.exponentialRampToValueAtTime(peakF * 0.92, t + 0.92);
      osc1.frequency.exponentialRampToValueAtTime(idleF, t + 1.38);

      osc2.frequency.setValueAtTime(idleF * p.harmRatio, t);
      osc2.frequency.exponentialRampToValueAtTime(peakF * p.harmRatio, t + 0.36);
      osc2.frequency.exponentialRampToValueAtTime(idleF * 1.45 * p.harmRatio, t + 0.62);
      osc2.frequency.exponentialRampToValueAtTime(peakF * 0.92 * p.harmRatio, t + 0.92);
      osc2.frequency.exponentialRampToValueAtTime(idleF * p.harmRatio, t + 1.38);

      filter.frequency.setValueAtTime(p.filterBase, t);
      filter.frequency.exponentialRampToValueAtTime(p.filterBase + p.filterSpan * 1.25, t + 0.36);
      filter.frequency.exponentialRampToValueAtTime(p.filterBase * 1.4, t + 0.62);
      filter.frequency.exponentialRampToValueAtTime(p.filterBase + p.filterSpan * 1.05, t + 0.92);
      filter.frequency.exponentialRampToValueAtTime(p.filterBase, t + 1.38);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.06);
      gain.gain.setValueAtTime(0.20, t + 0.92);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 1.42);

      osc1.connect(filter);
      osc2.connect(osc2Gain);
      osc2Gain.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + 1.46);
      osc2.stop(t + 1.46);

      // Turbo blow-off chirp on lift-off
      if (p.turboChirp && this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 4.2;
        bp.frequency.setValueAtTime(2800, t + 0.96);
        bp.frequency.exponentialRampToValueAtTime(1400, t + 1.22);
        const cg = this.ctx.createGain();
        cg.gain.setValueAtTime(0.001, t + 0.94);
        cg.gain.linearRampToValueAtTime(0.09, t + 0.98);
        cg.gain.exponentialRampToValueAtTime(0.001, t + 1.24);
        src.connect(bp);
        bp.connect(cg);
        cg.connect(this.masterGain);
        src.start(t + 0.94);
        src.stop(t + 1.26);
      }

      // Exotic exhaust crackle / lift-off pops
      if (p.liftOffPop && this.noiseBuffer) {
        [0.98, 1.07, 1.18].forEach((offset) => {
          if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
          const pSrc = this.ctx.createBufferSource();
          pSrc.buffer = this.noiseBuffer;
          const lp = this.ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 620;
          const pg = this.ctx.createGain();
          pg.gain.setValueAtTime(0.14, t + offset);
          pg.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.055);
          pSrc.connect(lp);
          lp.connect(pg);
          pg.connect(this.masterGain);
          pSrc.start(t + offset);
          pSrc.stop(t + offset + 0.06);
        });
      }
    } catch {
      // Ignore audio errors
    }
  }

  playPurchaseConfirm(): void {
    try {
      this.unlock();
      if (!this.ctx || !this.masterGain || this.muted) return;
      const t = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((freq, i) => {
        if (!this.ctx || !this.masterGain) return;
        const start = t + i * 0.065;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = i % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.14, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(start);
        osc.stop(start + 0.45);
      });
    } catch {
      // Ignore
    }
  }

  playEquipCar(): void {
    try {
      this.unlock();
      if (!this.ctx || !this.masterGain || this.muted) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, t);
      osc.frequency.setValueAtTime(640, t + 0.055);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.18);
    } catch {
      // Ignore
    }
  }

  dispose(): void {
    try {
      this.ctx?.close();
    } catch {
      // Ignore
    }
    this.ctx = null;
    this.unlocked = false;
  }
}
