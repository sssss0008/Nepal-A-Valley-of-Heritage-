import { DEFAULT_AUDIO_MIXER, type AudioMixerState } from './data';
import type { SurfaceType } from './terrain';

/**
 * Procedural Web Audio synthesizer inspired by Himalayan acoustic textures:
 * - Independent ambient mixer channels: Mountain Winds, Flowing River, Prayer Bells,
 *   Nepali Bansuri Festival Flute music, Monsoon Rain, and spoken Nepali voice via SpeechSynthesis.
 * - SFX: Madal folk drums (Dhin/Tang), kite swooshes, pottery wheel hum, paddle splashes,
 *   Bagh-Chal taps, camera shutter, temple gong, and surface-aware footsteps.
 */
export class HimalayanAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private riverGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private muted = false;
  private initialized = false;
  private pentatonicIndex = 0;
  private mixer: AudioMixerState = { ...DEFAULT_AUDIO_MIXER };
  private fluteTimer: number | null = null;
  private fluteStep = 0;
  private currentRainRaw = 0;
  private currentElevRaw = 0.15;
  private currentGliding = false;
  private currentRiverRaw = 0.2;

  private readonly bansuriScale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99];
  // Calm Nepali Jhyaure-inspired pentatonic folk melody (index into bansuriScale, -1 = rest)
  private readonly fluteMelody = [0, 2, 3, 4, 3, 2, 0, -1, 2, 4, 5, 4, 3, 2, 1, -1, 5, 6, 5, 4, 3, 2, 0, -1];

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.78;
      this.masterGain.connect(this.ctx.destination);

      this.setupWindAmbience();
      this.setupRiverAmbience();
      this.setupRainAmbience();
      this.setupSingingBowlDrone();
      this.startFluteLoop();
      this.initialized = true;
      this.applyMixerGains();
    } catch {
      // Ignore audio errors on locked browsers
    }
  }

  public getMixer(): AudioMixerState {
    return { ...this.mixer };
  }

  public setMixer(next: AudioMixerState): void {
    this.mixer = { ...next };
    this.applyMixerGains();
    if (!this.mixer.nepaliVoice) {
      this.stopSpeech();
    }
  }

  private applyMixerGains(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (this.windGain) {
      const target = this.mixer.wind
        ? (0.09 + this.currentElevRaw * 0.14 + (this.currentGliding ? 0.13 : 0)) * this.mixer.windVol
        : 0;
      this.windGain.gain.setTargetAtTime(target, t, 0.2);
    }
    if (this.riverGain) {
      const target = this.mixer.river
        ? (0.045 + this.currentRiverRaw * 0.18) * this.mixer.riverVol
        : 0;
      this.riverGain.gain.setTargetAtTime(target, t, 0.25);
    }
    if (this.rainGain) {
      const target = this.mixer.rain ? this.currentRainRaw * 0.21 * this.mixer.rainVol : 0;
      this.rainGain.gain.setTargetAtTime(target, t, 0.25);
    }
    if (this.droneGain) {
      const target = this.mixer.bells ? 0.028 * this.mixer.bellsVol : 0;
      this.droneGain.gain.setTargetAtTime(target, t, 0.25);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : 0.78, this.ctx.currentTime, 0.08);
    }
    if (m) this.stopSpeech();
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  /** Speaks authentic Nepali Devanagari greeting using Web Speech API (prefers ne-NP, falls back gracefully). */
  public speakNepali(text: string): void {
    if (this.muted || !this.mixer.nepaliVoice) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 0.92;
      utter.pitch = 1.02;
      utter.volume = 0.85;
      const voices = window.speechSynthesis.getVoices();
      const nepali = voices.find((v) => v.lang.toLowerCase().startsWith('ne'));
      const hindi = voices.find((v) => v.lang.toLowerCase().startsWith('hi'));
      const sa = voices.find((v) => v.lang.toLowerCase().includes('in') || v.lang.toLowerCase().includes('np'));
      if (nepali) {
        utter.voice = nepali;
        utter.lang = nepali.lang;
      } else if (hindi) {
        utter.voice = hindi;
        utter.lang = hindi.lang;
      } else if (sa) {
        utter.voice = sa;
        utter.lang = sa.lang;
      } else {
        utter.lang = 'ne-NP';
      }
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech synthesis errors on unsupported browsers
    }
  }

  public stopSpeech(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // noop
      }
    }
  }

  private setupWindAmbience(): void {
    if (!this.ctx || !this.masterGain) return;
    const len = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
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
    filter.Q.value = 0.85;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.09;
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.1;

    src.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    src.start();
  }

  private setupRiverAmbience(): void {
    if (!this.ctx || !this.masterGain) return;
    const len = this.ctx.sampleRate * 2.5;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.78 + white * 0.22;
      data[i] = last * 0.9;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 780;
    filter.Q.value = 0.55;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.22;
    lfoGain.gain.value = 260;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    this.riverGain = this.ctx.createGain();
    this.riverGain.gain.value = 0.04;

    src.connect(filter);
    filter.connect(this.riverGain);
    this.riverGain.connect(this.masterGain);
    src.start();
  }

  private setupRainAmbience(): void {
    if (!this.ctx || !this.masterGain) return;
    const len = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.35;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2400;
    filter.Q.value = 0.65;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0;

    src.connect(filter);
    filter.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    src.start();
  }

  private setupSingingBowlDrone(): void {
    if (!this.ctx || !this.masterGain) return;
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.022;
    const freqs = [146.83, 220.0];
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

  /** Soft procedural Nepali Bansuri flute folk motif playing gently in the background. */
  private startFluteLoop(): void {
    if (this.fluteTimer !== null) return;
    this.fluteTimer = window.setInterval(() => {
      if (!this.ctx || !this.masterGain || this.muted || !this.mixer.flute || this.mixer.fluteVol <= 0.02) {
        return;
      }
      if (this.ctx.state !== 'running') return;

      const noteIdx = this.fluteMelody[this.fluteStep % this.fluteMelody.length];
      this.fluteStep++;
      if (noteIdx < 0) return;

      const now = this.ctx.currentTime;
      const freq = this.bansuriScale[noteIdx];
      const osc = this.ctx.createOscillator();
      const vibrato = this.ctx.createOscillator();
      const vibGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      vibrato.frequency.value = 5.2;
      vibGain.gain.value = 2.8;
      vibrato.connect(vibGain);
      vibGain.connect(osc.frequency);

      filter.type = 'lowpass';
      filter.frequency.value = 1450;

      const vol = 0.048 * this.mixer.fluteVol;
      gain.gain.setValueAtTime(0.0005, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.85);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      vibrato.start(now);
      osc.stop(now + 0.9);
      vibrato.stop(now + 0.9);
    }, 950);
  }

  public setElevationWind(elevationRatio: number, gliding = false): void {
    this.currentElevRaw = Math.min(1, Math.max(0, elevationRatio));
    this.currentGliding = gliding;
    this.applyMixerGains();
  }

  public setRiverProximity(prox: number): void {
    this.currentRiverRaw = Math.min(1, Math.max(0, prox));
    this.applyMixerGains();
  }

  public setRainLevel(level: number): void {
    this.currentRainRaw = Math.min(1, Math.max(0, level));
    this.applyMixerGains();
  }

  public playFootstep(surface: SurfaceType, sprinting: boolean): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    let freq = 100;
    let dur = 0.06;
    let vol = sprinting ? 0.088 : 0.048;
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

  public playPaddleSplash(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.24);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.22);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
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

  public playKiteSwoosh(cut = false): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = cut ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(cut ? 620 : 320, now);
    osc.frequency.exponentialRampToValueAtTime(cut ? 1240 : 480, now + (cut ? 0.18 : 0.12));
    gain.gain.setValueAtTime(cut ? 0.18 : 0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (cut ? 0.24 : 0.15));
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playMadal(head: 'dhin' | 'tang'): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    if (head === 'dhin') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(155, now);
      osc.frequency.exponentialRampToValueAtTime(72, now + 0.24);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(490, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.11);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    }
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playBoardTap(capture = false): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = capture ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(capture ? 210 : 320, now);
    osc.frequency.exponentialRampToValueAtTime(capture ? 88 : 165, now + (capture ? 0.22 : 0.06));
    gain.gain.setValueAtTime(capture ? 0.16 : 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (capture ? 0.24 : 0.07));
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playShutter(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.07);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    src.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  public playTempleBell(deep = false): void {
    if (!this.ctx || !this.masterGain || this.muted || !this.mixer.bells) return;
    const now = this.ctx.currentTime;
    const volScale = this.mixer.bellsVol;
    const base = deep ? 196 : 293.66;
    const partials = [
      { ratio: 1, amp: 0.22 * volScale, dur: 2.8 },
      { ratio: 2.01, amp: 0.12 * volScale, dur: 2.1 },
      { ratio: 2.756, amp: 0.08 * volScale, dur: 1.6 },
      { ratio: 4.07, amp: 0.04 * volScale, dur: 1.1 },
    ];
    for (const p of partials) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * p.ratio, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.001, p.amp), now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + p.dur);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + p.dur + 0.05);
    }
  }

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

  public playPrayerWheelSpin(): void {
    if (!this.ctx || !this.masterGain || this.muted || !this.mixer.bells) return;
    const now = this.ctx.currentTime;
    const s = this.mixer.bellsVol;
    [587.33, 880.0, 1174.66].forEach((freq, i) => {
      const start = now + i * 0.06;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(Math.max(0.001, 0.09 * s), start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.85);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + 0.9);
    });
  }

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
    if (this.fluteTimer !== null) {
      window.clearInterval(this.fluteTimer);
      this.fluteTimer = null;
    }
    this.stopSpeech();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.initialized = false;
  }
}
