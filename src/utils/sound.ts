import { musicPlayer } from "./music";

const MUTE_STORAGE_KEY = "santaseek_muted";

const SFX_PATHS = {
  HO_HO_HO: "/audio/sfx/ho-ho-ho.mp3",
  BLIZZARD_WIND: "/audio/sfx/blizzard-wind.mp3",
  SCENE_SWITCH: "/audio/sfx/scene-switch.mp3",
  SEEK_HIT: "/audio/sfx/seek-hit.mp3",
  LIFE_LOST: "/audio/sfx/life-lost.mp3",
  LIFE_GAIN: "/audio/sfx/life-gain.mp3",
  PODIUM_FANFARE: "/audio/easter-eggs/podium-fanfare.mp3",
} as const;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean;
  private failedSfxUrls = new Set<string>();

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

  private playSfxFileWithFallback(
    src: string,
    volume: number,
    fallback: () => void,
    options?: { maxDurationMs?: number; fadeOutMs?: number }
  ): void {
    if (this.muted) return;

    if (
      typeof window === "undefined" ||
      typeof Audio === "undefined" ||
      this.failedSfxUrls.has(src)
    ) {
      fallback();
      return;
    }

    const audio = new Audio();
    audio.preload = "none";
    audio.volume = Math.min(1, Math.max(0, volume));
    audio.src = src;

    let settled = false;
    let fadeTimer: number | null = null;
    let stopTimer: number | null = null;

    const cleanupTimers = () => {
      if (fadeTimer !== null) {
        window.clearInterval(fadeTimer);
        fadeTimer = null;
      }
      if (stopTimer !== null) {
        window.clearTimeout(stopTimer);
        stopTimer = null;
      }
    };

    const triggerFallback = () => {
      if (settled) return;
      settled = true;
      cleanupTimers();
      this.failedSfxUrls.add(src);
      fallback();
    };

    audio.addEventListener("error", triggerFallback, { once: true });

    void audio
      .play()
      .then(() => {
        if (settled) return;
        if (options?.maxDurationMs) {
          const maxMs = options.maxDurationMs;
          const fadeMs = Math.min(maxMs, options.fadeOutMs ?? 600);
          const fadeStartDelay = Math.max(0, maxMs - fadeMs);

          stopTimer = window.setTimeout(() => {
            const startVol = audio.volume;
            const steps = 12;
            let step = 0;
            fadeTimer = window.setInterval(() => {
              step += 1;
              const ratio = Math.max(0, 1 - step / steps);
              audio.volume = startVol * ratio;
              if (step >= steps) {
                cleanupTimers();
                audio.pause();
                audio.currentTime = 0;
              }
            }, Math.max(20, Math.round(fadeMs / steps)));
          }, fadeStartDelay);
        }
      })
      .catch((err) => {
        const name = err instanceof Error ? err.name : "";
        if (name === "NotAllowedError") {
          cleanupTimers();
          return;
        }
        triggerFallback();
      });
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
    this.playSfxFileWithFallback(SFX_PATHS.SEEK_HIT, 0.65, () => {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        this.playTone(freq, freq, 0.18, "triangle", 0.12, idx * 0.055);
      });
      this.playTone(1318.5, 1318.5, 0.22, "sine", 0.08, 0.16);
      this.playTone(1567.98, 1567.98, 0.24, "sine", 0.075, 0.21);
    });
  }

  playMiss(subtle = false): void {
    this.playTone(190, 115, 0.14, "triangle", subtle ? 0.045 : 0.11);
  }

  playLifeLost(subtle = false): void {
    this.playSfxFileWithFallback(
      SFX_PATHS.LIFE_LOST,
      subtle ? 0.32 : 0.65,
      () => {
        const gainScale = subtle ? 0.45 : 1;
        this.playTone(260, 92, 0.19, "sawtooth", 0.095 * gainScale, 0);
        this.playTone(125, 48, 0.21, "triangle", 0.14 * gainScale, 0.015);
      }
    );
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

  playSceneSwitch(): void {
    this.playSfxFileWithFallback(SFX_PATHS.SCENE_SWITCH, 0.6, () => {
      const ctx = this.ensureContext();
      if (!ctx) return;

      // Soft airy whoosh + sparkling crystal bell
      const dur = 0.36;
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
      filter.frequency.setValueAtTime(600, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + dur);
      filter.Q.setValueAtTime(2.6, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(ctx.currentTime);
      noise.stop(ctx.currentTime + dur + 0.02);

      this.playTone(1318.5, 1318.5, 0.22, "sine", 0.085, 0.06);
      this.playTone(1975.5, 1975.5, 0.26, "sine", 0.065, 0.13);
    });
  }

  playRoundEnd(): void {
    const fanfare = [392.0, 523.25, 659.25, 783.99];
    fanfare.forEach((freq, idx) => {
      this.playTone(freq, freq, 0.22, "triangle", 0.1, idx * 0.08);
    });
  }

  playLifeRecovered(): void {
    this.playSfxFileWithFallback(SFX_PATHS.LIFE_GAIN, 0.7, () => {
      const fanfare = [659.25, 783.99, 1318.5, 1046.5, 1174.66, 1567.98];
      fanfare.forEach((freq, idx) => {
        this.playTone(freq, freq, 0.11, "triangle", 0.1, idx * 0.055);
        this.playTone(freq, freq, 0.11, "sine", 0.055, idx * 0.055);
      });
    });
  }

  playBlackoutStart(): void {
    this.playTone(220, 92, 0.45, "sine", 0.1, 0);
    this.playTone(165, 74, 0.5, "triangle", 0.07, 0.06);
  }

  playDrumroll(durationSec = 1.2): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const totalHits = Math.max(8, Math.round(durationSec * 15));
    const noiseLen = Math.floor(ctx.sampleRate * 0.055);
    const buffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    let cursor = 0;
    for (let i = 0; i < totalHits; i++) {
      const progress = i / Math.max(1, totalHits - 1);
      const step = (durationSec / totalHits) * (1.2 - 0.42 * progress);
      const start = ctx.currentTime + cursor;
      cursor += step;

      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1100 + progress * 450, start);
      filter.Q.setValueAtTime(1.8, start);

      const hitVol = 0.028 + 0.075 * progress;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(hitVol, start + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.05);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(start);
      src.stop(start + 0.055);

      if (i % 2 === 0) {
        this.playTone(110, 82, 0.06, "triangle", 0.03 + 0.04 * progress, cursor);
      }
    }
  }

  playPodiumStep(rank: 2 | 3): void {
    const chord =
      rank === 3
        ? [261.63, 329.63, 392.0, 523.25]
        : [293.66, 369.99, 440.0, 587.33];
    chord.forEach((freq, idx) => {
      this.playTone(freq, freq, 0.24, "triangle", 0.1, idx * 0.045);
      this.playTone(freq * 2, freq * 2, 0.2, "sine", 0.045, idx * 0.045);
    });
  }

  playPodiumFanfare(): void {
    musicPlayer.duckMusic(4200);
    this.playSfxFileWithFallback(SFX_PATHS.PODIUM_FANFARE, 0.72, () => {
      const notes = [
        { freq: 392.0, delay: 0, dur: 0.14 },
        { freq: 523.25, delay: 0.12, dur: 0.14 },
        { freq: 659.25, delay: 0.24, dur: 0.16 },
        { freq: 783.99, delay: 0.38, dur: 0.24 },
        { freq: 659.25, delay: 0.6, dur: 0.14 },
        { freq: 783.99, delay: 0.72, dur: 0.14 },
        { freq: 1046.5, delay: 0.86, dur: 0.75 },
      ];
      for (const n of notes) {
        this.playTone(n.freq, n.freq, n.dur, "triangle", 0.13, n.delay);
        this.playTone(n.freq, n.freq, n.dur, "sine", 0.06, n.delay);
      }
      // Sparkling victory bells
      this.playTone(1318.5, 1318.5, 0.65, "sine", 0.065, 0.88);
      this.playTone(1567.98, 1567.98, 0.7, "sine", 0.06, 0.92);
      this.playTone(2093.0, 2093.0, 0.85, "sine", 0.05, 0.98);
    });
  }

  playSantaLaugh(): void {
    this.playSfxFileWithFallback(SFX_PATHS.HO_HO_HO, 0.65, () => {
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
    });
  }

  playBlizzard(): void {
    this.playSfxFileWithFallback(
      SFX_PATHS.BLIZZARD_WIND,
      0.55,
      () => {
        const ctx = this.ensureContext();
        if (!ctx) return;

        // 5s howling blizzard wind synthesis with dual sweeping bandpass filters
        const dur = 5.0;
        const now = ctx.currentTime;
        const bufferSize = Math.floor(ctx.sampleRate * dur);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        const noiseA = ctx.createBufferSource();
        noiseA.buffer = buffer;
        const noiseB = ctx.createBufferSource();
        noiseB.buffer = buffer;

        const lowWind = ctx.createBiquadFilter();
        lowWind.type = "bandpass";
        lowWind.Q.setValueAtTime(3.5, now);
        lowWind.frequency.setValueAtTime(280, now);
        lowWind.frequency.linearRampToValueAtTime(640, now + 1.1);
        lowWind.frequency.linearRampToValueAtTime(340, now + 2.4);
        lowWind.frequency.linearRampToValueAtTime(760, now + 3.6);
        lowWind.frequency.linearRampToValueAtTime(260, now + dur);

        const howlWind = ctx.createBiquadFilter();
        howlWind.type = "bandpass";
        howlWind.Q.setValueAtTime(7.5, now);
        howlWind.frequency.setValueAtTime(520, now);
        howlWind.frequency.exponentialRampToValueAtTime(1180, now + 1.35);
        howlWind.frequency.exponentialRampToValueAtTime(540, now + 2.75);
        howlWind.frequency.exponentialRampToValueAtTime(1060, now + 3.85);
        howlWind.frequency.exponentialRampToValueAtTime(410, now + dur);

        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(0.0001, now);
        masterGain.gain.linearRampToValueAtTime(0.14, now + 0.35);
        masterGain.gain.setValueAtTime(0.13, now + 3.9);
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        const howlGain = ctx.createGain();
        howlGain.gain.setValueAtTime(0.42, now);

        noiseA.connect(lowWind);
        lowWind.connect(masterGain);
        noiseB.connect(howlWind);
        howlWind.connect(howlGain);
        howlGain.connect(masterGain);
        masterGain.connect(ctx.destination);

        noiseA.start(now);
        noiseB.start(now);
        noiseA.stop(now + dur + 0.03);
        noiseB.stop(now + dur + 0.03);
      },
      { maxDurationMs: 5000, fadeOutMs: 900 }
    );
  }
}

export const soundEngine = new SoundEngine();
