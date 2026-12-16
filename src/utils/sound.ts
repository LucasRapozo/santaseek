const MUTE_STORAGE_KEY = "santaseek_muted";

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean;

  constructor() {
    this.muted = this.readStoredMute();
  }

  private readStoredMute(): boolean {
    try {
      return localStorage.getItem(MUTE_STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, freqEnd),
        now + durationSec
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, String(muted));
    } catch {
      // Ignore storage errors.
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  playPlace(): void {
    this.playTone(520, 660, 0.075, "sine", 0.08);
  }

  playConfirm(): void {
    this.playTone(523.25, 523.25, 0.1, "triangle", 0.1, 0);
    this.playTone(783.99, 783.99, 0.16, "triangle", 0.11, 0.08);
  }

  playHit(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playTone(freq, freq, 0.18, "triangle", 0.12, idx * 0.055);
    });
  }

  playMiss(subtle = false): void {
    this.playTone(190, 115, 0.14, "triangle", subtle ? 0.045 : 0.11);
  }

  playTick(): void {
    this.playTone(880, 880, 0.035, "sine", 0.05);
  }

  playPhaseStart(): void {
    const chord = [261.63, 329.63, 392.0, 493.88];
    chord.forEach((freq, idx) => {
      this.playTone(freq, freq, 0.24, "sine", 0.06, idx * 0.03);
    });
  }

  playRoundEnd(): void {
    const fanfare = [392.0, 523.25, 659.25, 783.99];
    fanfare.forEach((freq, idx) => {
      this.playTone(freq, freq, 0.22, "triangle", 0.1, idx * 0.08);
    });
  }

  playLifeRecovered(): void {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      this.playTone(freq, freq, 0.15, "sine", 0.1, idx * 0.05);
    });
  }

  playBlackoutStart(): void {
    this.playTone(220, 92, 0.45, "sine", 0.1, 0);
    this.playTone(165, 74, 0.5, "triangle", 0.07, 0.06);
  }

  playSantaLaugh(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const syllables = [
      { delay: 0, startFreq: 148, endFreq: 118, dur: 0.19 },
      { delay: 0.23, startFreq: 138, endFreq: 108, dur: 0.19 },
      { delay: 0.46, startFreq: 130, endFreq: 92, dur: 0.28 },
    ];

    for (const s of syllables) {
      const start = ctx.currentTime + s.delay;
      const osc = ctx.createOscillator();
      const subOsc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(s.startFreq, start);
      osc.frequency.exponentialRampToValueAtTime(s.endFreq, start + s.dur);

      subOsc.type = "triangle";
      subOsc.frequency.setValueAtTime(s.startFreq * 0.5, start);
      subOsc.frequency.exponentialRampToValueAtTime(
        s.endFreq * 0.5,
        start + s.dur
      );

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(620, start);
      filter.Q.setValueAtTime(3.2, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + s.dur);

      osc.connect(filter);
      subOsc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      subOsc.start(start);
      osc.stop(start + s.dur + 0.02);
      subOsc.stop(start + s.dur + 0.02);
    }
  }

  playBlizzard(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const dur = 0.55;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(420, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(
      1150,
      ctx.currentTime + dur * 0.45
    );
    filter.frequency.exponentialRampToValueAtTime(380, ctx.currentTime + dur);
    filter.Q.setValueAtTime(2.0, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.11, ctx.currentTime + 0.09);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(ctx.currentTime);
    noise.stop(ctx.currentTime + dur + 0.02);
  }
}

export const soundEngine = new SoundEngine();
