import type { SurfaceType } from './terrain';

/**
 * Procedural Web Audio synthesizer inspired by Himalayan acoustic textures:
 * soft mountain wind, singing bowls, bronze temple bells, pentatonic bansuri notes,
 * prayer-wheel clatter, brazier ignition, and surface-aware footsteps.
 */
export class HimalayanAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private muted = false;
  private initialized = false;
  private pentatonicIndex = 0;

  // D major / Himalayan pentatonic frequencies (D4, E4, F#4, A4, B4, D5, E5, F#5)
  private readonly bansuriScale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99];

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.7;
      this.masterGain.connect(this.ctx.destination);

      this.setupWindAmbience();
      this.setupSingingBowlDrone();
      this.initialized = true;
    } catch {
      // Ignore audio errors on locked browsers
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : 0.7, this.ctx.currentTime, 0.08);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private setupWindAmbience(): void {
    if (!this.ctx || !this.masterGain) return;
    const len = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Soft pink-ish filtered noise
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.015) * 0.45;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.8;

    // Gentle LFO breathing on wind frequency
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.09;
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.14;

    src.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    src.start();
  }

  private setupSingingBowlDrone(): void {
    if (!this.ctx || !this.masterGain) return;
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.026;

    const freqs = [146.83, 220.0]; // D3 + A3 warm fifth drone
    freqs.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const g = this.ctx!.createGain();
      g.gain.value = idx === 0 ? 0.65 : 0.35;
      osc.connect(g);
      g.connect(this.droneGain!);
      osc.start();
    });
    this.droneGain.connect(this.masterGain);
  }

  public setElevationWind(elevationRatio: number): void {
    if (!this.windGain || !this.ctx) return;
    const target = 0.11 + Math.min(1, Math.max(0, elevationRatio)) * 0.14;
    this.windGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
  }

  public playFootstep(surface: SurfaceType, sprinting: boolean): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    let freq = 100;
    let dur = 0.06;
    let vol = sprinting ? 0.09 : 0.05;
    switch (surface) {
      case 'stone':
        freq = 175 + Math.random() * 45;
        osc.type = 'triangle';
        dur = 0.045;
        break;
      case 'wood':
        freq = 132 + Math.random() * 25;
        osc.type = 'triangle';
        dur = 0.065;
        vol *= 1.25;
        break;
      case 'snow':
      case 'dirt':
        freq = 86 + Math.random() * 18;
        osc.type = 'sine';
        dur = 0.075;
        break;
      case 'water':
        freq = 280 + Math.random() * 90;
        osc.type = 'sine';
        dur = 0.09;
        break;
      default:
        freq = 78 + Math.random() * 16;
        osc.type = 'sine';
        dur = 0.055;
    }

    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + dur);

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  public playJump(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.14);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  /** Resonant Tibetan singing bowl / temple bell chord for landmark discoveries & victories. */
  public playTempleBell(deep = false): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const base = deep ? 196 : 293.66;
    const partials = [
      { ratio: 1, amp: 0.22, dur: 2.8 },
      { ratio: 2.01, amp: 0.12, dur: 2.1 },
      { ratio: 2.756, amp: 0.08, dur: 1.6 },
      { ratio: 4.07, amp: 0.04, dur: 1.1 },
    ];
    for (const p of partials) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * p.ratio, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(p.amp, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + p.dur);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + p.dur + 0.05);
    }
  }

  /** Soft bamboo bansuri chime when picking up sacred diyo relics. */
  public playRelicChime(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const f1 = this.bansuriScale[this.pentatonicIndex % this.bansuriScale.length];
    const f2 = this.bansuriScale[(this.pentatonicIndex + 2) % this.bansuriScale.length];
    this.pentatonicIndex++;

    [f1, f2].forEach((freq, i) => {
      const start = now + i * 0.08;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.9);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + 0.95);
    });
  }

  /** Metallic brass spin ping for Mani prayer wheels. */
  public playPrayerWheelSpin(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [587.33, 880.0, 1174.66].forEach((freq, i) => {
      const start = now + i * 0.06;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.85);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + 0.9);
    });
  }

  /** Warm ignition whoosh for courtyard fire braziers. */
  public playBrazierIgnite(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.55);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.exponentialRampToValueAtTime(1100, now + 0.16);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.52);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    this.playTempleBell(false);
  }

  public playVictoryChord(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [293.66, 369.99, 440.0, 587.33, 739.99].forEach((freq, i) => {
      const start = now + i * 0.12;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 3.2);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + 3.3);
    });
  }

  public dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.initialized = false;
  }
}
